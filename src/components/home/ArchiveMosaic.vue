<template>
  <div
    ref="root"
    class="mosaic"
    :class="{ 'is-running': running, 'is-loading': loading }"
    aria-hidden="true"
    @mousemove="onPointerMove"
    @mouseleave="clearSpotlight"
  >
    <div
      v-for="col in columns"
      :key="col.key"
      class="mosaic__col"
      :class="`mosaic__col--${col.key}`"
    >
      <div class="mosaic__track">
        <div v-for="setIndex in 2" :key="setIndex" class="mosaic__set">
          <div
            v-for="tile in col.tiles"
            :key="`${setIndex}-${tile.key}`"
            class="mosaic__tile"
            :class="[
              tile.blockClass,
              { 'mosaic__tile--photo': tile.kind === 'photo' && tile.src },
            ]"
            :style="{ aspectRatio: String(tile.ratio) }"
          >
            <template v-if="tile.kind === 'photo' && tile.src">
              <img
                class="mosaic__img mosaic__img--mono"
                :src="tile.src"
                alt=""
                :loading="setIndex === 1 ? 'eager' : 'lazy'"
                decoding="async"
                :fetchpriority="setIndex === 1 ? 'high' : 'low'"
                draggable="false"
              />
              <img
                class="mosaic__img mosaic__img--color"
                :src="tile.src"
                alt=""
                loading="lazy"
                decoding="async"
                draggable="false"
              />
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

type TileKind = 'photo' | 'block-red' | 'block-yellow' | 'block-blue' | 'block-cream' | 'block-dark'

interface MosaicTile {
  key: string
  kind: TileKind | 'empty'
  src?: string
  ratio: number
  blockClass?: string
}

const props = withDefaults(
  defineProps<{
    items?: API.PictureVO[]
    loading?: boolean
    paused?: boolean
  }>(),
  {
    items: () => [],
    loading: false,
    paused: false,
  },
)

/**
 * Atrium MTL 的 6 列结构：c1/c2/c3 + x1/x2/x3（超宽屏才显示）。
 * 每列 5 个瓦片，照片与纯色块混排；复制一组用于无缝循环。
 */
const COLUMN_PATTERN: TileKind[][] = [
  ['photo', 'block-red', 'photo', 'photo', 'block-cream'],
  ['photo', 'photo', 'block-yellow', 'photo', 'block-dark'],
  ['block-blue', 'photo', 'photo', 'block-cream', 'photo'],
  ['photo', 'block-cream', 'photo', 'block-red', 'photo'],
  ['block-yellow', 'photo', 'photo', 'block-dark', 'photo'],
  ['photo', 'photo', 'block-blue', 'photo', 'block-cream'],
]

const FALLBACK_RATIOS = [0.8, 1.25, 0.72, 1, 0.9]

function photoRatio(picture: API.PictureVO, fallback: number): number {
  const w = Number(picture.picWidth)
  const h = Number(picture.picHeight)
  if (w > 0 && h > 0) {
    return Math.min(1.6, Math.max(0.6, w / h))
  }
  return fallback
}

const columns = computed(() => {
  const list = props.items ?? []
  return COLUMN_PATTERN.map((pattern, colIndex) => {
    const tiles: MosaicTile[] = pattern.map((kind, slot) => {
      const fallbackRatio = FALLBACK_RATIOS[slot]
      if (kind === 'photo') {
        const picture = list.length ? list[(colIndex * 5 + slot) % list.length] : undefined
        if (!picture?.url && !picture?.thumbnailUrl) {
          return {
            key: `empty-${colIndex}-${slot}`,
            kind: 'empty',
            ratio: fallbackRatio,
            blockClass: 'mosaic__tile--empty',
          }
        }
        return {
          key: `photo-${colIndex}-${slot}-${picture.id ?? picture.thumbnailUrl ?? picture.url}`,
          kind: 'photo',
          src: picture.thumbnailUrl ?? picture.url,
          ratio: photoRatio(picture, fallbackRatio),
        }
      }

      return {
        key: `${kind}-${colIndex}-${slot}`,
        kind,
        ratio: FALLBACK_RATIOS[slot],
        blockClass: `mosaic__tile--${kind.replace('block-', '')}`,
      }
    })

    return { key: colIndex, tiles }
  })
})

const root = ref<HTMLElement | null>(null)
const visible = ref(false)
const reducedMotion = ref(false)
const started = ref(false)

// 鼠标跟随显色：彩色层用径向渐变遮罩，只有指针附近的圆形区域透出原色
let spotlightFrame = 0
let pointerX = 0
let pointerY = 0

function applySpotlight() {
  spotlightFrame = 0
  const el = root.value
  if (!el) return
  el.querySelectorAll<HTMLElement>('.mosaic__tile--photo').forEach((tile) => {
    const rect = tile.getBoundingClientRect()
    tile.style.setProperty('--spot-x', `${pointerX - rect.left}px`)
    tile.style.setProperty('--spot-y', `${pointerY - rect.top}px`)
  })
}

function onPointerMove(event: MouseEvent) {
  pointerX = event.clientX
  pointerY = event.clientY
  if (!spotlightFrame) {
    spotlightFrame = requestAnimationFrame(applySpotlight)
  }
}

function clearSpotlight() {
  if (spotlightFrame) {
    cancelAnimationFrame(spotlightFrame)
    spotlightFrame = 0
  }
  root.value?.querySelectorAll<HTMLElement>('.mosaic__tile--photo').forEach((tile) => {
    tile.style.setProperty('--spot-x', '-9999px')
    tile.style.setProperty('--spot-y', '-9999px')
  })
}

let observer: IntersectionObserver | null = null
let motionQuery: MediaQueryList | null = null
let startTimer: ReturnType<typeof setTimeout> | null = null

function onMotionChange(event: MediaQueryListEvent) {
  reducedMotion.value = event.matches
}

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.value = motionQuery.matches
  motionQuery.addEventListener?.('change', onMotionChange)

  // Atrium 的 2.1s 交接：先让标题/白卡/拼贴入场，再启动列循环
  startTimer = setTimeout(() => {
    started.value = true
  }, 2100)

  if (typeof IntersectionObserver === 'undefined' || !root.value) {
    visible.value = true
    return
  }

  observer = new IntersectionObserver(
    (entries) => {
      visible.value = entries[0]?.isIntersecting ?? false
    },
    { threshold: 0.05 },
  )
  observer.observe(root.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  motionQuery?.removeEventListener?.('change', onMotionChange)
  if (startTimer) {
    clearTimeout(startTimer)
  }
  if (spotlightFrame) {
    cancelAnimationFrame(spotlightFrame)
    spotlightFrame = 0
  }
})

const running = computed(
  () => visible.value && started.value && !props.paused && !reducedMotion.value,
)
</script>

<style scoped>
.mosaic {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--ds-mosaic-gap);
  height: 100%;
  min-height: 0;
  overflow: hidden;
  border-radius: 18px;
  animation: dsMosaicIn 1.2s var(--ds-ease-out-expo) 200ms both;
  -webkit-mask-image: linear-gradient(180deg, transparent 0, #000 4%, #000 95%, transparent 100%);
  mask-image: linear-gradient(180deg, transparent 0, #000 4%, #000 95%, transparent 100%);
}

@media (min-width: 768px) {
  .mosaic {
    /* 桌面通栏：整体不裁圆角，圆角只留在每张瓦片上 */
    border-radius: 0;
  }
}

.mosaic__col {
  min-width: 0;
  height: 100%;
  overflow: hidden;
}

.mosaic__col--3,
.mosaic__col--4,
.mosaic__col--5 {
  display: none;
}

.mosaic__track {
  display: flex;
  flex-direction: column;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  animation-play-state: paused;
}

/* Atrium: 偶数列向下，奇数列向上 */
.mosaic__col--0 .mosaic__track,
.mosaic__col--2 .mosaic__track,
.mosaic__col--4 .mosaic__track {
  animation-name: dsMosaicDown;
  animation-duration: var(--ds-drift-a);
}

.mosaic__col--1 .mosaic__track,
.mosaic__col--3 .mosaic__track,
.mosaic__col--5 .mosaic__track {
  animation-name: dsMosaicUp;
  animation-duration: var(--ds-drift-a);
}

.mosaic.is-running .mosaic__track {
  animation-play-state: running;
  will-change: transform;
}

.mosaic__set {
  display: flex;
  flex-direction: column;
  gap: var(--ds-mosaic-gap);
  /* 让每组高度包含尾部间距，translateY(-50%) 才能无缝 */
  padding-bottom: var(--ds-mosaic-gap);
}

.mosaic__tile {
  position: relative;
  width: 100%;
  overflow: hidden;
  border-radius: 16px;
  background: var(--ds-bg-subtle);
}

.mosaic__img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
  user-select: none;
}

/* 底层恒为黑白低饱和 */
.mosaic__img--mono {
  filter: grayscale(1) contrast(1.06) brightness(0.98);
}

/* 上层原色，默认完全遮住；指针附近的圆形遮罩才透出彩色 */
.mosaic__img--color {
  -webkit-mask-image: radial-gradient(
    circle 140px at var(--spot-x, -9999px) var(--spot-y, -9999px),
    #000 0%,
    rgba(0, 0, 0, 0.85) 45%,
    transparent 100%
  );
  mask-image: radial-gradient(
    circle 140px at var(--spot-x, -9999px) var(--spot-y, -9999px),
    #000 0%,
    rgba(0, 0, 0, 0.85) 45%,
    transparent 100%
  );
}

/* 纯色块 + Atrium 式 grain */
.mosaic__tile--red,
.mosaic__tile--yellow,
.mosaic__tile--blue,
.mosaic__tile--cream,
.mosaic__tile--dark {
  position: relative;
}

.mosaic__tile--red::after,
.mosaic__tile--yellow::after,
.mosaic__tile--blue::after,
.mosaic__tile--cream::after,
.mosaic__tile--dark::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: var(--ds-grain);
  background-size: 180px 180px;
  opacity: 0.14;
  mix-blend-mode: multiply;
  pointer-events: none;
}

.mosaic__tile--red {
  background-color: var(--ds-red);
}

.mosaic__tile--yellow {
  background-color: var(--ds-yellow);
}

.mosaic__tile--blue {
  background-color: var(--ds-blue);
}

.mosaic__tile--cream {
  background-color: var(--ds-cream);
  box-shadow: inset 0 0 0 1px rgba(23, 19, 15, 0.08);
}

.mosaic__tile--dark {
  background-color: var(--ds-ink);
}

.mosaic__tile--dark::after {
  opacity: 0.04;
  mix-blend-mode: screen;
}

.mosaic__tile--empty {
  background: linear-gradient(160deg, #e7ddcf 0%, #d3c4af 100%);
}

@keyframes dsMosaicDown {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(0, -50%, 0);
  }
}

@keyframes dsMosaicUp {
  from {
    transform: translate3d(0, -50%, 0);
  }
  to {
    transform: translate3d(0, 0, 0);
  }
}

@keyframes dsMosaicIn {
  from {
    opacity: 0;
    transform: translate3d(0, 24px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@media (min-width: 1280px) {
  .mosaic {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .mosaic__col--3,
  .mosaic__col--4,
  .mosaic__col--5 {
    display: block;
  }
}

@media (max-width: 1099px) {
  .mosaic {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .mosaic__col--2 {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mosaic {
    animation: none;
    opacity: 1;
    transform: none;
  }

  .mosaic__track {
    animation: none !important;
    transform: none !important;
  }
}
</style>
