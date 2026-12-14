<template>
  <form class="archive-bar" role="search" @submit.prevent="onSubmit">
    <label class="ds-sr-only" for="archive-search">搜索图片</label>
    <a-input
      id="archive-search"
      v-model:value="searchValue"
      class="archive-bar__input"
      size="large"
      :bordered="false"
      allow-clear
      placeholder="搜索图片名称、标签或关键词…"
      @change="onInputChange"
    >
      <template #prefix>
        <SearchOutlined class="archive-bar__search-icon" />
      </template>
    </a-input>

    <button type="submit" class="archive-bar__submit">搜索</button>
  </form>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { SearchOutlined } from '@ant-design/icons-vue'

const props = withDefaults(
  defineProps<{
    searchText?: string
  }>(),
  {
    searchText: '',
  },
)

const emit = defineEmits<{
  'update:searchText': [value: string]
  search: []
}>()

const searchValue = computed({
  get: () => props.searchText,
  set: (value: string) => emit('update:searchText', value),
})

function onSubmit() {
  emit('search')
}

// 清空输入（X 或退格到空）时立即恢复未筛选列表
function onInputChange(event: Event) {
  if ((event.target as HTMLInputElement).value === '') {
    emit('search')
  }
}
</script>

<style scoped>
.archive-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 64px;
  padding: 8px 10px 8px 22px;
  border-radius: 999px;
  border: none;
  background: rgba(255, 255, 255, 0.8);
  /* 极弱内高光 + 柔和外扩散，让大胶囊悬浮在档案带之上 */
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.75),
    0 14px 36px rgba(23, 19, 15, 0.08);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  animation: dsArchiveBarIn 0.7s var(--ds-ease-out-expo) 0.5s both;
}

.archive-bar__input {
  flex: 1 1 auto;
  min-width: 0;
}

.archive-bar__input :deep(.ant-input-affix-wrapper) {
  padding: 4px 0;
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
}

.archive-bar__input :deep(.ant-input) {
  font-size: 16px;
  line-height: 1.45;
  color: var(--ds-ink);
  background: transparent !important;
}

.archive-bar__input :deep(.ant-input::placeholder) {
  color: var(--ds-text-muted);
}

.archive-bar__search-icon {
  margin-right: 8px;
  font-size: 16px;
  color: var(--ds-accent-deep);
}

.archive-bar__submit {
  flex-shrink: 0;
  height: 42px;
  padding: 0 22px;
  margin-right: 6px;
  border: none;
  border-radius: 999px;
  background: var(--ds-ink);
  color: var(--ds-cream);
  font-family: var(--ds-font-sans);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    transform 0.18s ease;
}

.archive-bar__submit:hover {
  background: #2c2825;
}

.archive-bar__submit:active {
  transform: scale(0.98);
}

.archive-bar__submit:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: 2px;
}

@keyframes dsArchiveBarIn {
  from {
    opacity: 0;
    transform: translate3d(0, -10px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@media (max-width: 480px) {
  .archive-bar {
    padding-left: 12px;
  }

  .archive-bar__submit {
    padding: 0 14px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .archive-bar {
    animation: none;
  }
}
</style>
