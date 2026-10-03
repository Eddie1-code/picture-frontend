<template>
  <a-card
    class="picture-tile"
    :class="{ 'picture-tile--bare': !showMeta }"
    hoverable
    @click="onCardClick"
  >
    <template #cover>
      <div class="cover-wrap">
        <div class="cover-texture" aria-hidden="true" />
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
    <a-card-meta v-if="showMeta" class="card-meta" :title="picture.name" />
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

const props = withDefaults(
  defineProps<{
    picture: API.PictureVO
    showOp?: boolean
    canEdit?: boolean
    canDelete?: boolean
    /** 瀑布流：按图片比例自适应高度 */
    naturalHeight?: boolean
    /** 是否渲染标题信息区；纯图卡片（首页瀑布流）传 false */
    showMeta?: boolean
  }>(),
  {
    showOp: false,
    canEdit: false,
    canDelete: false,
    naturalHeight: false,
    showMeta: false,
  },
)

const emit = defineEmits<{
  'card-click': [API.PictureVO]
  search: [API.PictureVO, Event]
  share: [API.PictureVO, Event]
  edit: [API.PictureVO, Event]
  delete: [API.PictureVO, Event]
}>()

const onCardClick = () => {
  emit('card-click', props.picture)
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
  border-radius: var(--ds-radius-sm) !important;
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  transition: transform 0.3s var(--ds-ease-out-expo);
}

.picture-tile:hover {
  transform: translateY(-2px);
  box-shadow: none !important;
}

.cover-wrap {
  position: relative;
  overflow: hidden;
  border-radius: var(--ds-radius-sm);
  background: linear-gradient(165deg, #ebe4dc 0%, #ddd4c8 100%);
  transition: box-shadow 0.3s var(--ds-ease-out-expo);
}

.picture-tile:hover .cover-wrap {
  box-shadow: var(--ds-shadow-md);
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
  transition: transform 0.3s var(--ds-ease-out-expo);
}

.cover-img--natural {
  height: auto;
  max-width: 100%;
}

.picture-tile:hover .cover-img {
  transform: scale(1.03);
}

:deep(.card-meta .ant-card-meta-title) {
  font-family: var(--ds-font-display);
  font-weight: 600;
  font-size: 15px;
  letter-spacing: -0.01em;
  color: var(--ds-text-primary) !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.picture-tile--bare :deep(.ant-card-body) {
  display: none;
}

:deep(.picture-tile .ant-card-actions) {
  background: transparent;
  border-top: 1px solid var(--ds-border-subtle) !important;
  border-radius: 0 0 var(--ds-radius-sm) var(--ds-radius-sm);
}

:deep(.picture-tile .ant-card-actions > li) {
  margin: 8px 0 !important;
}

:deep(.picture-tile .ant-card-body) {
  padding: 10px 14px 12px !important;
}
</style>
