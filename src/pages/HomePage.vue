<template>
  <div id="homePage" class="home-page">
    <ArchiveHero
      :items="heroItems"
      :loading="heroLoading"
      v-model:search-text="searchParams.searchText"
      @search="doSearch"
    />

    <div class="home-content ds-page">
      <div class="filters-panel ds-filter-panel">
        <a-tabs v-model:activeKey="selectedCategory" class="category-tabs" @change="doSearch">
          <a-tab-pane key="all" tab="全部" />
          <a-tab-pane v-for="category in categoryList" :key="category" :tab="category" />
        </a-tabs>
        <div class="tag-bar">
          <div
            ref="tagListRef"
            class="tag-list"
            :class="{ 'is-expanded': tagsExpanded }"
          >
            <button
              v-for="(tag, index) in tagList"
              :key="tag"
              type="button"
              class="filter-tag"
              :class="{ 'is-active': selectedTagList[index] }"
              :aria-pressed="!!selectedTagList[index]"
              @click="toggleTag(index)"
            >
              {{ tag }}
            </button>
          </div>
          <button
            v-if="canExpandTags"
            type="button"
            class="tag-toggle"
            :aria-expanded="tagsExpanded"
            @click="tagsExpanded = !tagsExpanded"
          >
            <span>{{ tagsExpanded ? '收起' : '展开' }}</span>
            <DownOutlined class="tag-toggle__icon" :class="{ 'is-flipped': tagsExpanded }" />
          </button>
        </div>
      </div>

      <div class="home-list-stage">
        <PictureList layout="waterfall" :dataList="dataList" :loading="loading" />
      </div>

      <div class="pagination-wrap ds-pagination-bar">
        <a-pagination
          v-model:current="searchParams.current"
          v-model:pageSize="searchParams.pageSize"
          :total="total"
          :show-size-changer="true"
          @change="onPageChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { DownOutlined } from '@ant-design/icons-vue'
import {
  listPictureTagCategoryUsingGet,
  listPictureVoByPageUsingPost,
} from '@/api/pictureController.ts'
import { message } from 'ant-design-vue'
import PictureList from '@/components/PictureList.vue'
import ArchiveHero from '@/components/home/ArchiveHero.vue'
import { useUiChromeStore } from '@/stores/useUiChromeStore.ts'

const route = useRoute()
const uiChromeStore = useUiChromeStore()

// 定义数据
const dataList = ref<API.PictureVO[]>([])
const total = ref(0)
const loading = ref(true)

// 首页档案带：首次加载后冻结一份快照，搜索/筛选/翻页不再改变
const heroItems = ref<API.PictureVO[]>([])
const heroLoading = ref(true)
let heroSettled = false

function settleHero() {
  if (heroSettled) {
    return
  }
  heroSettled = true
  heroLoading.value = false
  if (dataList.value.length) {
    heroItems.value = dataList.value.slice(0, 12)
  }
}

// searchText 通过顶栏全局搜索带入
// Hero 大搜索框仍在顶栏下方时，顶栏不出搜索；它滚出后才显示顶栏搜索，
// 保证首页任何滚动位置都不会同时出现两个搜索入口。
let barObserver: IntersectionObserver | null = null

function bindHeaderSearchObserver() {
  barObserver?.disconnect()
  const bar = document.querySelector<HTMLElement>('.archive-bar')
  if (!bar || typeof IntersectionObserver === 'undefined') {
    uiChromeStore.setHomeHeaderSearchVisible(true)
    return
  }
  barObserver = new IntersectionObserver(
    ([entry]) => {
      uiChromeStore.setHomeHeaderSearchVisible(!entry.isIntersecting)
    },
    { rootMargin: '-64px 0px 0px 0px', threshold: 0 },
  )
  barObserver.observe(bar)
}

uiChromeStore.resetHomeHeaderSearchVisible()

// 搜索条件（顶栏全局搜索通过 ?searchText= 带入）
const initialSearchText = typeof route.query.searchText === 'string' ? route.query.searchText : ''
const searchParams = reactive<API.PictureQueryRequest>({
  current: 1,
  pageSize: 10,
  sortField: 'createTime',
  sortOrder: 'descend',
  searchText: initialSearchText,
})

const categoryList = ref<string[]>([])
const selectedCategory = ref<string>('all')
const tagList = ref<string[]>([])
const selectedTagList = ref<boolean[]>([])

// 标签区：默认只展示一行，右侧「展开 / 收起」
const tagsExpanded = ref(false)
const canExpandTags = ref(false)
const tagListRef = ref<HTMLElement | null>(null)

// 折叠态行高，与 .tag-list 的 max-height 保持一致
const TAG_COLLAPSED_HEIGHT = 20

function toggleTag(index: number) {
  selectedTagList.value[index] = !selectedTagList.value[index]
  doSearch()
}

function measureTagOverflow() {
  const el = tagListRef.value
  if (!el) return
  // 与折叠行高比较而非 clientHeight：收起动画进行中 clientHeight 仍是展开高度
  canExpandTags.value = el.scrollHeight > TAG_COLLAPSED_HEIGHT + 2
}

function onViewportResize() {
  measureTagOverflow()
}

watch(
  tagList,
  () => {
    nextTick(measureTagOverflow)
  },
  { flush: 'post' },
)

onMounted(() => {
  window.addEventListener('resize', onViewportResize)
  nextTick(measureTagOverflow)
  nextTick(bindHeaderSearchObserver)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onViewportResize)
  barObserver?.disconnect()
  barObserver = null
  uiChromeStore.resetHomeHeaderSearchVisible()
})

// 分页参数
const onPageChange = (page: number, pageSize: number) => {
  searchParams.current = page
  searchParams.pageSize = pageSize
  fetchData()
}

// 获取数据
const fetchData = async () => {
  loading.value = true
  try {
    // 转换搜索参数
    const params = {
      ...searchParams,
      tags: [] as string[],
    }
    if (selectedCategory.value !== 'all') {
      params.category = selectedCategory.value
    }
    selectedTagList.value.forEach((useTag, index) => {
      if (useTag) {
        //params.tags.push(tagList.value[index])
        params.tags.push(tagList.value[index])
      }
    })
    const res = await listPictureVoByPageUsingPost(params)
    if (res.data.data) {
      dataList.value = res.data.data.records ?? []
      total.value = Number(res.data.data.total ?? 0)
    } else {
      message.error('获取数据失败，' + res.data.message)
    }
  } catch {
    message.error('获取数据失败')
  } finally {
    loading.value = false
    settleHero()
  }
}

//搜索
const doSearch = () => {
  // 重置搜索条件
  searchParams.current = 1
  fetchData()
}

// 顶栏搜索提交到 /?searchText= 时（当前已停留在首页），同步刷新列表
watch(
  () => route.query.searchText,
  (value) => {
    const text = typeof value === 'string' ? value : ''
    if (text === searchParams.searchText) return
    searchParams.searchText = text
    doSearch()
  },
)

// 获取标签和分类选项
const getTagCategoryOptions = async () => {
  const res = await listPictureTagCategoryUsingGet()
  if (res.data.code === 0 && res.data.data) {
    categoryList.value = res.data.data.categoryList ?? []
    tagList.value = res.data.data.tagList ?? []
    selectedTagList.value = tagList.value.map(() => false)
  } else {
    message.error('获取标签分类列表失败，' + res.data.message)
  }
}

onMounted(() => {
  getTagCategoryOptions()
})

// 页面加载时请求一次
onMounted(() => {
  fetchData()
})
</script>

<style scoped>
#homePage {
  margin-bottom: 8px;
  min-height: auto;
}

/* 首页档案带通栏，向上抵消 BasicLayout 的 24px 内容上边距 */
.home-page {
  margin-top: -24px;
}

/* 筛选区与全站同底色：只保留一条细分隔线，不再叠一张半透明白卡 */
.filters-panel {
  padding: 6px 4px 4px;
  margin-bottom: 22px;
  background: transparent !important;
  background-image: none !important;
  border: none;
  border-bottom: 1px solid var(--ds-border-subtle);
  border-radius: 0;
  box-shadow: none;
}

:deep(.category-tabs .ant-tabs-nav) {
  margin-bottom: 0;
}

/* 分类：更大字号、更重字重，作为一级导航 */
:deep(.category-tabs .ant-tabs-tab) {
  padding: 10px 0 12px;
  font-size: 16px;
  font-weight: 600;
  color: #8c8880;
  transition: color 0.2s ease-in-out;
}

:deep(.category-tabs .ant-tabs-tab:hover) {
  color: #333;
}

:deep(.category-tabs .ant-tabs-tab + .ant-tabs-tab) {
  margin-left: 28px;
}

:deep(.category-tabs .ant-tabs-tab-active .ant-tabs-tab-btn) {
  color: var(--ds-ink, #17130f) !important;
  font-weight: 700;
}

:deep(.category-tabs .ant-tabs-ink-bar) {
  height: 2px !important;
  background: var(--ds-ink, #17130f) !important;
}

/* 标签：二级信息，与分类拉开 16px，左侧与分类 Tab 对齐 */
.tag-bar {
  display: flex;
  align-items: center;
  gap: 8px 14px;
  margin-top: 16px;
  padding: 0 0 4px;
}

.tag-list {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  column-gap: 20px;
  row-gap: 8px;
  max-height: 20px;
  overflow: hidden;
  transition: max-height 0.28s ease-in-out;
}

.tag-list.is-expanded {
  max-height: 640px;
}

.filter-tag {
  appearance: none;
  margin: 0;
  padding: 0;
  border: none;
  border-radius: 0;
  background: transparent;
  font-family: inherit;
  font-size: 12px;
  font-weight: 400;
  line-height: 20px;
  color: #888;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.2s ease-in-out;
}

.filter-tag:hover {
  color: #333;
  text-decoration: underline;
}

.filter-tag.is-active {
  color: var(--ds-accent-deep);
  font-weight: 600;
}

.tag-toggle {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 12px;
  line-height: 20px;
  color: #888;
  cursor: pointer;
  transition: color 0.2s ease-in-out;
}

.tag-toggle:hover {
  color: #333;
  text-decoration: underline;
}

.tag-toggle__icon {
  font-size: 10px;
  transition: transform 0.2s ease-in-out;
}

.tag-toggle__icon.is-flipped {
  transform: rotate(180deg);
}

.home-list-stage {
  min-height: 120px;
  scroll-margin-top: calc(var(--ds-header-height) + 16px);
}

/* 翻页：底部留出 80px 躲避悬浮按钮，右侧再留一段安全距离 */
.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 28px;
  margin-bottom: 80px;
  padding-top: 8px;
  padding-right: clamp(0px, 5vw, 88px);
}

:deep(.pagination-wrap .ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
  align-items: center;
}

/* 极简翻页：去掉方框，只留数字；当前页加粗并反色 */
:deep(.pagination-wrap .ant-pagination-item),
:deep(.pagination-wrap .ant-pagination-prev),
:deep(.pagination-wrap .ant-pagination-next),
:deep(.pagination-wrap .ant-pagination-jump-prev),
:deep(.pagination-wrap .ant-pagination-jump-next) {
  border: none !important;
  background: transparent !important;
  box-shadow: none;
  border-radius: 6px;
  transition:
    background-color 0.18s ease-in-out,
    color 0.18s ease-in-out;
}

:deep(.pagination-wrap .ant-pagination-item) {
  min-width: 30px;
  height: 30px;
  line-height: 30px;
}

:deep(.pagination-wrap .ant-pagination-item a) {
  color: #8c8880;
  font-weight: 500;
}

:deep(.pagination-wrap .ant-pagination-item:hover) {
  background: rgba(23, 19, 15, 0.05) !important;
}

:deep(.pagination-wrap .ant-pagination-item:hover a) {
  color: var(--ds-ink, #17130f);
}

:deep(.pagination-wrap .ant-pagination-item-active) {
  background: transparent !important;
}

:deep(.pagination-wrap .ant-pagination-item-active a) {
  color: var(--ds-ink, #17130f) !important;
  font-weight: 700;
}

:deep(.pagination-wrap .ant-pagination-prev .ant-pagination-item-link),
:deep(.pagination-wrap .ant-pagination-next .ant-pagination-item-link) {
  border: none;
  background: transparent;
  color: #8c8880;
}

:deep(.pagination-wrap .ant-pagination-prev:hover .ant-pagination-item-link),
:deep(.pagination-wrap .ant-pagination-next:hover .ant-pagination-item-link) {
  background: rgba(23, 19, 15, 0.05);
  color: var(--ds-ink, #17130f);
}

:deep(.pagination-wrap .ant-pagination-disabled .ant-pagination-item-link) {
  color: #c9c4bc;
}
</style>
