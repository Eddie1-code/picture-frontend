<template>
  <section
    class="archive-hero"
    aria-labelledby="archive-hero-title"
    @mouseenter="hoverPaused = true"
    @mouseleave="hoverPaused = false"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
  >
    <ArchiveMosaic
      class="archive-hero__mosaic"
      :items="items"
      :loading="loading"
      :paused="paused"
    />
    <div class="archive-hero__scrim" aria-hidden="true" />

    <ArchiveBar
      class="archive-hero__bar"
      :search-text="searchText"
      @update:search-text="emit('update:searchText', $event)"
      @search="emit('search')"
    />

    <div class="archive-hero__copy">
      <p class="archive-hero__eyebrow">PUBLIC ARCHIVE · NESTPIC</p>
      <h1 id="archive-hero-title" class="archive-hero__title">
        <span class="archive-hero__line">
          <span class="archive-hero__line-inner archive-hero__line-inner--latin">AN ARCHIVE</span>
        </span>
        <span class="archive-hero__line">
          <span class="archive-hero__line-inner archive-hero__line-inner--latin">OF LIGHT</span>
        </span>
        <span class="archive-hero__line">
          <span class="archive-hero__line-inner">光与影</span>
        </span>
        <span class="archive-hero__line">
          <span class="archive-hero__line-inner"
            >都有<em class="archive-hero__block">归处</em></span
          >
        </span>
      </h1>
      <p class="archive-hero__lead">把每一次相遇的光，收进可以反复翻看的档案。</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import ArchiveBar from '@/components/home/ArchiveBar.vue'
import ArchiveMosaic from '@/components/home/ArchiveMosaic.vue'

withDefaults(
  defineProps<{
    items?: API.PictureVO[]
    loading?: boolean
    searchText?: string
  }>(),
  {
    items: () => [],
    loading: false,
    searchText: '',
  },
)

const emit = defineEmits<{
  'update:searchText': [value: string]
  search: []
}>()

const hoverPaused = ref(false)
const focusPaused = ref(false)
const paused = computed(() => hoverPaused.value || focusPaused.value)

function onFocusIn() {
  focusPaused.value = true
}

function onFocusOut(event: FocusEvent) {
  const root = event.currentTarget as HTMLElement | null
  const next = event.relatedTarget as Node | null
  if (!root || !next || !root.contains(next)) {
    focusPaused.value = false
  }
}
</script>

<style scoped>
.archive-hero {
  position: relative;
  width: 100%;
  height: var(--ds-hero-height);
  margin: 0 0 32px;
  overflow: visible;
  background: var(--ds-cream);
}

.archive-hero__mosaic {
  position: absolute;
  inset: 0;
  z-index: 0;
  height: 100%;
}

.archive-hero__scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    rgba(244, 237, 224, 0.97) 0%,
    rgba(244, 237, 224, 0.92) 33%,
    rgba(244, 237, 224, 0.68) 46%,
    rgba(244, 237, 224, 0.22) 58%,
    rgba(244, 237, 224, 0) 70%
  );
}

.archive-hero__bar {
  position: absolute;
  top: 16px;
  /* 左缘与左侧大标题对齐，宽度封顶 720，不再横贯整行 */
  left: clamp(24px, 5vw, 76px);
  right: auto;
  width: min(720px, calc(100% - 2 * clamp(24px, 5vw, 76px)));
  z-index: 4;
  max-width: none;
  margin-inline: 0;
}

.archive-hero__copy {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: min(58%, 840px);
  height: 100%;
  padding: calc(var(--ds-archive-bar-h) + 64px) clamp(24px, 5vw, 76px) 56px;
  min-width: 0;
}

.archive-hero__eyebrow {
  margin: 0 0 20px;
  font-family: var(--ds-font-latin);
  font-size: 11px;
  font-weight: 400;
  line-height: 1.2;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--ds-text-secondary);
  opacity: 0;
  animation: dsArchiveCopyIn 0.7s var(--ds-ease-out-expo) 120ms both;
}

.archive-hero__title {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.04em;
  margin: 0;
  font-family: var(--ds-font-heavy);
  font-size: clamp(2.6rem, 5.8vw, 6rem);
  font-weight: 400;
  line-height: 0.9;
  letter-spacing: -0.055em;
  color: var(--ds-ink);
}

.archive-hero__line {
  display: block;
  overflow: hidden;
  padding-bottom: 0.06em;
  white-space: nowrap;
}

.archive-hero__line-inner {
  display: inline-block;
  transform: translate3d(0, 110%, 0);
  animation: dsArchiveLineRise 0.95s var(--ds-ease-out-expo) both;
  will-change: transform;
}

.archive-hero__line-inner--latin {
  font-family: var(--ds-font-latin);
  letter-spacing: -0.045em;
  text-transform: uppercase;
}

.archive-hero__line:nth-child(1) .archive-hero__line-inner {
  animation-delay: 180ms;
}

.archive-hero__line:nth-child(2) .archive-hero__line-inner {
  animation-delay: 290ms;
}

.archive-hero__line:nth-child(3) .archive-hero__line-inner {
  animation-delay: 400ms;
}

.archive-hero__line:nth-child(4) .archive-hero__line-inner {
  animation-delay: 510ms;
}

.archive-hero__block {
  display: inline-block;
  margin-left: 0.06em;
  padding: 0.02em 0.14em 0.08em;
  font-style: normal;
  line-height: 0.95;
  background: var(--ds-red);
  color: var(--ds-cream);
}

.archive-hero__lead {
  margin: 24px 0 0;
  max-width: 34ch;
  font-size: 15px;
  line-height: 1.7;
  color: var(--ds-text-secondary);
  opacity: 0;
  animation: dsArchiveCopyIn 0.7s var(--ds-ease-out-expo) 700ms both;
}

@keyframes dsArchiveLineRise {
  from {
    transform: translate3d(0, 110%, 0);
  }
  to {
    transform: translate3d(0, 0, 0);
  }
}

@keyframes dsArchiveCopyIn {
  from {
    opacity: 0;
    transform: translate3d(0, 10px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@media (max-width: 1099px) {
  .archive-hero__copy {
    width: min(62%, 680px);
  }

  .archive-hero__title {
    font-size: clamp(2.4rem, 5.6vw, 4.4rem);
  }
}

@media (max-width: 767px) {
  .archive-hero {
    display: flex;
    flex-direction: column;
    height: auto;
  }

  .archive-hero__scrim {
    display: none;
  }

  .archive-hero__bar {
    position: static;
    order: 1;
    width: auto;
    max-width: none;
    margin: 12px 12px 0;
  }

  .archive-hero__copy {
    order: 2;
    width: auto;
    height: auto;
    padding: 24px 18px 18px;
  }

  .archive-hero__title {
    font-size: clamp(2.2rem, 9vw, 3.2rem);
  }

  .archive-hero__lead {
    margin-top: 16px;
    max-width: none;
    font-size: 14px;
  }

  .archive-hero__mosaic {
    position: relative;
    inset: auto;
    order: 3;
    height: clamp(240px, 34vh, 320px);
    margin: 0 12px 12px;
    border-radius: 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .archive-hero__eyebrow,
  .archive-hero__lead,
  .archive-hero__line-inner {
    animation: none;
    opacity: 1;
    transform: none;
  }
}
</style>
