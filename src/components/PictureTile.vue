<template>
  <a-card
    class="picture-tile"
    :class="{ 'picture-tile--minimal': isMinimal }"
    :body-style="minimalBodyStyle"
    hoverable
    @click="onCardClick"
  >
    <template #cover>
      <div class="cover-wrap">
        <div v-if="!isMinimal" class="cover-texture" aria-hidden="true" />
        <img
          class="cover-img"
          :class="{ 'cover-img--natural': naturalHeight }"
          :style="coverStyle"
          :alt="picture.name"
          :src="picture.thumbnailUrl ?? picture.url"
          loading="lazy"
          @load="onImgLoad"
        />
      </div>
    </template>
    <a-card-meta
      class="card-meta"
      :class="{ 'card-meta--minimal': isMinimal }"
      :title="picture.name"
    >
      <template #description>
        <a-flex v-if="!isMinimal" wrap="wrap" gap="small">
          <a-tag class="meta-tag meta-tag--category" color="default">
            {{ picture.category ?? '默认' }}
          </a-tag>
          <a-tag v-for="tag in picture.tags" :key="tag" class="meta-tag">
            {{ tag }}
          </a-tag>
        </a-flex>
        <div
          v-if="!isMinimal && picture.user?.id"
          class="tile-author"
          role="link"
          tabindex="0"
          :title="'查看 ' + (picture.user?.userName || '作者') + ' 的主页'"
          @click.stop="onAuthorClick"
          @keydown.enter.stop="onAuthorClick"
        >
          <a-avatar :size="20" :src="picture.user?.userAvatar" />
          <span class="tile-author-name">{{ picture.user?.userName || '匿名作者' }}</span>
        </div>
        <div v-else-if="isMinimal && displayTags.length" class="minimal-tags">
          <template v-for="(tag, index) in displayTags" :key="tag">
            <span v-if="index > 0" class="minimal-tag-sep" aria-hidden="true">|</span>
            <span class="meta-tag meta-tag--minimal">{{ tag }}</span>
          </template>
        </div>
      </template>
    </a-card-meta>
    <template v-if="showOp" #actions>
      <a-tooltip title="搜索相似图片">
        <search-outlined @click="(e) => emit('search', picture, e)" />
      </a-tooltip>
      <a-tooltip title="分享图片">
        <share-alt-outlined @click="(e) => emit('share', picture, e)" />
      </a-tooltip>
      <a-tooltip title="编辑图片">
        <edit-outlined v-if="canEdit" @click="(e) => emit('edit', picture, e)" />
      </a-tooltip>
      <a-tooltip title="删除图片">
        <delete-outlined v-if="canDelete" @click="(e) => emit('delete', picture, e)" />
      </a-tooltip>
    </template>
  </a-card>
</template>

<script setup lang="ts">
import {
  DeleteOutlined,
  EditOutlined,
  SearchOutlined,
  ShareAltOutlined,
} from '@ant-design/icons-vue'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

const props = withDefaults(
  defineProps<{
    picture: API.PictureVO
    showOp?: boolean
    canEdit?: boolean
    canDelete?: boolean
    /** 瀑布流：按图片比例自适应高度 */
    naturalHeight?: boolean
    /** minimal：首页瀑布流极简卡片，只保留标题与最多两个核心标签 */
    variant?: 'default' | 'minimal'
  }>(),
  {
    showOp: false,
    canEdit: false,
    canDelete: false,
    naturalHeight: false,
    variant: 'default',
  },
)

const emit = defineEmits<{
  'card-click': [API.PictureVO]
  search: [API.PictureVO, Event]
  share: [API.PictureVO, Event]
  edit: [API.PictureVO, Event]
  delete: [API.PictureVO, Event]
}>()

const router = useRouter()

const isMinimal = computed(() => props.variant === 'minimal')

const minimalBodyStyle = computed(() =>
  isMinimal.value ? { padding: '12px 2px 2px', background: 'transparent' } : undefined,
)

/** 去掉“栖图官方”这类重复冗余标签，最多展示两个核心标签 */
const REDUNDANT_TAGS = new Set(['栖图官方', '官方'])
const displayTags = computed(() =>
  (props.picture.tags ?? []).filter((tag) => tag && !REDUNDANT_TAGS.has(tag)).slice(0, 2),
)

const onCardClick = () => {
  emit('card-click', props.picture)
}

const onAuthorClick = () => {
  const uid = props.picture.user?.id
  if (!uid) return
  router.push(`/user/profile/${uid}`)
}

const naturalW = ref(0)
const naturalH = ref(0)

const onImgLoad = (e: Event) => {
  const el = e.target as HTMLImageElement
  naturalW.value = el.naturalWidth
  naturalH.value = el.naturalHeight
}

const coverStyle = computed(() => {
  if (!props.naturalHeight) {
    return {}
  }
  const pw = props.picture.picWidth
  const ph = props.picture.picHeight
  if (pw && ph && pw > 0 && ph > 0) {
    return { aspectRatio: `${pw} / ${ph}` }
  }
  if (naturalW.value > 0 && naturalH.value > 0) {
    return { aspectRatio: `${naturalW.value} / ${naturalH.value}` }
  }
  return { minHeight: '180px' }
})
</script>

<style scoped>
.picture-tile {
  position: relative;
  overflow: hidden;
  border-radius: var(--ds-radius-lg) !important;
  border: 1px solid var(--ds-border-subtle) !important;
  /* 图片下方文字区与页面同底色，不再出现卡片自身的色差 */
  background: transparent !important;
  /* 静态不抢焦点，悬浮时才出现轻微阴影 */
  box-shadow: none;
  transition:
    transform 0.2s ease-in-out,
    box-shadow 0.2s ease-in-out;
}

.picture-tile:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.cover-wrap {
  position: relative;
  overflow: hidden;
  background: linear-gradient(165deg, #ebe4dc 0%, #ddd4c8 100%);
}

.cover-texture {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  opacity: 0.35;
  mix-blend-mode: multiply;
  background-image: var(--ds-noise-layer);
}

.cover-img {
  position: relative;
  z-index: 0;
  display: block;
  width: 100%;
  height: 200px;
  object-fit: cover;
  /* 默认略降饱和，悬停恢复原色，让图库更安静 */
  filter: saturate(0.85);
  transition:
    transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.45s ease;
}

.cover-img--natural {
  height: auto;
  max-width: 100%;
}

.picture-tile:hover .cover-img {
  transform: scale(1.04);
  filter: saturate(1);
}

/* Ant 默认 -4px 的负外边距会吃掉图与标题的间距，归零后正文 12px 就是真实间距 */
:deep(.card-meta.ant-card-meta) {
  margin: 0 !important;
}

:deep(.card-meta .ant-card-meta-title) {
  font-weight: 500;
  font-size: 16px;
  letter-spacing: 0;
  color: #333 !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

:deep(.card-meta .ant-card-meta-description) {
  margin-top: 5px !important;
  color: #999 !important;
}

.tile-author {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  padding: 4px 8px 4px 4px;
  border-radius: 999px;
  background: rgba(139, 115, 85, 0.06);
  cursor: pointer;
  max-width: 100%;
  transition:
    background 0.18s ease,
    color 0.18s ease;
}

.tile-author:hover,
.tile-author:focus-visible {
  outline: none;
  background: rgba(139, 115, 85, 0.14);
}

.tile-author-name {
  font-size: 12px;
  font-weight: 500;
  color: var(--ds-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 140px;
}

.tile-author:hover .tile-author-name {
  color: var(--ds-accent-deep);
}

/* 去胶囊化：标签回归纯文本，降低视觉噪音 */
.meta-tag {
  margin: 0 !important;
  padding: 0 !important;
  border: none !important;
  border-radius: 0 !important;
  background: transparent !important;
  font-size: 12px !important;
  line-height: 1.6 !important;
  color: #999 !important;
}

.meta-tag--category {
  color: #999 !important;
  font-weight: 400 !important;
}

/* 卡片副标签之间用细竖线分隔（仅默认卡片） */
.picture-tile:not(.picture-tile--minimal) .meta-tag + .meta-tag::before {
  content: '|';
  margin-right: 6px;
  color: #ccc;
  font-weight: 400;
}

:deep(.picture-tile .ant-card-actions) {
  background: var(--ds-bg-subtle);
  border-top: 1px solid var(--ds-border-subtle) !important;
}

:deep(.picture-tile .ant-card-actions > li) {
  margin: 10px 0 !important;
}

:deep(.picture-tile .ant-card-body) {
  padding: 12px 16px 12px !important;
}

/* ---------- 首页瀑布流：极简卡片（去底板 / 16px 圆角 / 信息降噪） ---------- */
.picture-tile--minimal {
  border-radius: var(--ds-radius-lg) !important;
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  transition: none;
}

.picture-tile--minimal:hover {
  transform: none;
  box-shadow: none !important;
}

.picture-tile--minimal .cover-wrap {
  border-radius: var(--ds-radius-lg);
  background: rgba(44, 40, 37, 0.045);
  transition: box-shadow 0.2s ease-in-out;
}

/* 图片与标题固定 12px 间距，文字与图片左边缘对齐 */
:deep(.picture-tile--minimal .ant-card-body) {
  padding: 12px 2px 2px !important;
}

.picture-tile--minimal:hover .cover-wrap {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

:deep(.card-meta--minimal .ant-card-meta-title) {
  font-family: var(--ds-font-display);
  font-size: 16px;
  font-weight: 500;
  line-height: 1.4;
  letter-spacing: 0;
  color: #333 !important;
}

:deep(.card-meta--minimal .ant-card-meta-description) {
  margin-top: 4px !important;
}

.minimal-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  row-gap: 2px;
}

.minimal-tag-sep {
  font-size: 11px;
  line-height: 1;
  color: #cfcac2;
  user-select: none;
}

:deep(.card-meta--minimal .meta-tag--minimal) {
  margin: 0 !important;
  padding: 0 !important;
  border: none !important;
  border-radius: 0 !important;
  background: transparent !important;
  font-size: 12px !important;
  line-height: 1.5 !important;
  color: #999 !important;
}
</style>
