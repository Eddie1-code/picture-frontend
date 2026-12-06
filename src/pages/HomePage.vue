<template>
  <div id="homePage" class="ds-page">
    <!-- 唯一参与滑出的元素：单条搜索框 -->
    <div class="search-dock" :class="{ 'search-dock--hidden': barHidden }">
      <div ref="searchBarRef" class="search-bar" role="search">
        <SearchOutlined class="search-bar-icon" />
        <div class="search-field" @click="toggleFilters">
          <a-input
            v-model:value="searchParams.searchText"
            class="search-bar-input"
            placeholder="搜索图片、标签或关键词…"
            :bordered="false"
            allow-clear
            @pressEnter="doSearch"
            @change="onSearchTextChange"
          />
        </div>
        <a-button type="primary" class="search-bar-btn" @click="doSearch">搜索</a-button>
      </div>
    </div>

    <!-- 分类常驻；热搜整块默认收起，不占任何视觉空间 -->
    <div ref="filterAreaRef" class="filter-area">
      <div class="filter-head">
        <a-tabs v-model:activeKey="selectedCategory" class="category-tabs" @change="doSearch">
          <a-tab-pane key="all" tab="全部" />
          <a-tab-pane v-for="category in categoryList" :key="category" :tab="category" />
        </a-tabs>
        <button
          v-if="tagList.length"
          type="button"
          class="filter-toggle"
          :aria-expanded="filtersOpen"
          @click="toggleFilters"
        >
          {{ filtersOpen ? '收起筛选' : '展开筛选' }}
        </button>
      </div>

      <div v-if="tagList.length" class="hot-tags" :class="{ 'hot-tags--open': filtersOpen }">
        <div class="hot-tags-inner">
          <span class="hot-tags-label">热搜</span>
          <div class="hot-tags-body">
            <button
              v-for="tag in tagList"
              :key="tag"
              type="button"
              class="hot-tag"
              @click="pickTag(tag)"
            >
              {{ tag }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="home-list-stage">
      <PictureList layout="waterfall" :dataList="dataList" :loading="loading" />
    </div>

    <div ref="sentinelRef" class="load-sentinel" aria-hidden="true" />
    <div v-if="loadingMore" class="load-hint">加载中…</div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  listPictureTagCategoryUsingGet,
  listPictureVoByPageUsingPost,
} from '@/api/pictureController.ts'
import { message } from 'ant-design-vue'
import { SearchOutlined } from '@ant-design/icons-vue'
import PictureList from '@/components/PictureList.vue'

// 每批张数（内部固定，不暴露给用户）
// 注意：后端 listPictureVOByPageWithCache 限制 pageSize ≤ 20（PictureServiceImpl.java:696），超过会报参数错误
const PAGE_SIZE = 20
// 距底部该距离时预取下一批
const PREFETCH_PX = 600
// 回到该位置以内时搜索框必定展开。
// 刻意取小：分类与热搜紧跟在搜索框下方，阈值一大就会在「强制展开」区间里
// 正好和搜索框处在同一高度，从搜索框两侧露出来。
const REVEAL_TOP = 8
// 滚动方向判定阈值，滤掉触控板抖动
const DIRECTION_EPSILON = 4

// 定义数据
const dataList = ref<API.PictureVO[]>([])
const total = ref(0)
const loading = ref(true)
const loadingMore = ref(false)
const finished = ref(false)

// 搜索条件
const searchParams = reactive<API.PictureQueryRequest>({
  current: 1,
  pageSize: PAGE_SIZE,
  sortField: 'createTime',
  sortOrder: 'descend',
})

const categoryList = ref<string[]>([])
const selectedCategory = ref<string>('all')
const tagList = ref<string[]>([])

// 转换搜索参数
const buildParams = () => {
  const params = { ...searchParams }
  if (selectedCategory.value !== 'all') {
    params.category = selectedCategory.value
  }
  return params
}

// 条件变更 / 首屏：重置列表
const fetchData = async () => {
  loading.value = true
  finished.value = false
  searchParams.current = 1
  const res = await listPictureVoByPageUsingPost(buildParams())
  if (res.data.data) {
    dataList.value = res.data.data.records ?? []
    total.value = res.data.data.total ?? 0
    finished.value = dataList.value.length >= total.value
  } else {
    message.error('获取数据失败，' + res.data.message)
  }
  loading.value = false
  ensureFilled()
}

// 追加下一批
const loadMore = async () => {
  if (loading.value || loadingMore.value || finished.value) {
    return
  }
  loadingMore.value = true
  searchParams.current = (searchParams.current ?? 1) + 1
  const res = await listPictureVoByPageUsingPost(buildParams())
  if (res.data.data) {
    const records = res.data.data.records ?? []
    dataList.value.push(...records)
    total.value = res.data.data.total ?? total.value
    finished.value = records.length === 0 || dataList.value.length >= total.value
  } else {
    message.error('获取数据失败，' + res.data.message)
  }
  loadingMore.value = false
  ensureFilled()
}

// 内容不足一屏时哨兵会一直留在视口内、不再触发 observer 回调，这里主动补一次
const ensureFilled = async () => {
  await nextTick()
  const el = sentinelRef.value
  if (!el || finished.value) {
    return
  }
  if (el.getBoundingClientRect().top < window.innerHeight + PREFETCH_PX) {
    loadMore()
  }
}

//搜索
const doSearch = () => {
  fetchData()
}

// 清空输入即回到全部结果
const onSearchTextChange = (e: Event) => {
  if (!(e.target as HTMLInputElement).value) {
    doSearch()
  }
}

// 获取分类与热搜词条
const getTagCategoryOptions = async () => {
  const res = await listPictureTagCategoryUsingGet()
  if (res.data.code === 0 && res.data.data) {
    categoryList.value = res.data.data.categoryList ?? []
    tagList.value = res.data.data.tagList ?? []
  } else {
    message.error('获取标签分类列表失败，' + res.data.message)
  }
}

// —— 筛选面板：默认只留分类，热搜整块收起 ——
const filtersOpen = ref(false)
const filterAreaRef = ref<HTMLElement | null>(null)
const searchBarRef = ref<HTMLElement | null>(null)

const toggleFilters = () => {
  filtersOpen.value = !filtersOpen.value
}

// 点空白处收起；筛选区与搜索框内部的点击各自处理，不算「点空白」
function onDocClick(e: MouseEvent) {
  if (!filtersOpen.value) {
    return
  }
  const target = e.target as Node
  if (filterAreaRef.value?.contains(target) || searchBarRef.value?.contains(target)) {
    return
  }
  filtersOpen.value = false
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    filtersOpen.value = false
  }
}

// 点词条即用该词搜索，选完就收起
const pickTag = (tag: string) => {
  searchParams.searchText = tag
  filtersOpen.value = false
  doSearch()
}

// —— 单条搜索框：下滑隐藏、上滑显示 ——
const barHidden = ref(false)
let lastScrollY = 0
let scrollTicking = false

const handleScroll = () => {
  if (scrollTicking) {
    return
  }
  scrollTicking = true
  requestAnimationFrame(() => {
    const y = window.scrollY
    const delta = y - lastScrollY
    if (y <= REVEAL_TOP) {
      barHidden.value = false
    } else if (Math.abs(delta) >= DIRECTION_EPSILON) {
      barHidden.value = delta > 0
      // 搜索框滑走了，留在原地展开的筛选面板会很突兀，一起收起
      if (barHidden.value) {
        filtersOpen.value = false
      }
    }
    lastScrollY = y
    scrollTicking = false
  })
}

const sentinelRef = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

onMounted(async () => {
  getTagCategoryOptions()
  fetchData()
  lastScrollY = window.scrollY
  window.addEventListener('scroll', handleScroll, { passive: true })
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKeydown)
  await nextTick()
  if (!sentinelRef.value) {
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) {
        loadMore()
      }
    },
    { rootMargin: `${PREFETCH_PX}px 0px` },
  )
  observer.observe(sentinelRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  window.removeEventListener('scroll', handleScroll)
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped>
#homePage {
  margin-bottom: 8px;
  min-height: auto;
}

/*
 * 吸顶壳。只负责定位与滑出，本身没有任何底色 —— 滑出时画面里只该出现那一条搜索框，
 * 不能变成一整条横贯的「板」。抵消 .content 上内边距以贴住导航栏下沿。
 */
.search-dock {
  position: sticky;
  top: var(--ds-header-height);
  z-index: 30;
  margin-top: -24px;
  padding: 12px 0 0;
  transition: transform 300ms var(--ds-ease-out-expo);
}

/* 连吸顶偏移一起移出，否则 -100% 只会退到半透明导航栏背后露出残影 */
.search-dock--hidden {
  transform: translateY(calc(-100% - var(--ds-header-height)));
}

/* 无描边成形：靠更亮的米白面 + 极浅投影浮起来，比一圈深色边框轻 */
.search-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  max-width: 720px;
  height: 40px;
  margin: 0 auto;
  padding: 0 5px 0 16px;
  border: none;
  border-radius: 999px;
  background: var(--ds-surface-field);
  box-shadow: var(--ds-shadow-float);
  transition: box-shadow 0.2s ease;
}

.search-bar:focus-within {
  box-shadow:
    var(--ds-shadow-float),
    var(--ds-shadow-focus);
}

.search-bar-icon {
  flex-shrink: 0;
  font-size: 16px;
  color: var(--ds-text-muted);
  transition: color 0.2s ease;
}

.search-bar:focus-within .search-bar-icon {
  color: var(--ds-accent);
}

/* 点输入框即开合筛选面板，所以点击挂在包一层的外壳上，避免和「搜索」按钮的点击打架 */
.search-field {
  flex: 1;
  min-width: 0;
}

.search-bar-input {
  width: 100%;
}

.search-bar-input :deep(.ant-input) {
  font-size: 14px;
  background: transparent !important;
  color: var(--ds-text-primary);
}

.search-bar-input :deep(.ant-input::placeholder) {
  color: var(--ds-text-muted);
}

.search-bar-input :deep(.ant-input-affix-wrapper) {
  padding: 0;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}

.search-bar-btn {
  flex-shrink: 0;
  height: 30px;
  padding: 0 18px;
  font-weight: 600;
  border-radius: 999px;
}

/* —— 留在页面里的分类与热搜：层级全靠留白拉开，不用任何分割线 —— */
.filter-area {
  margin-top: 20px;
  /* 收起态下分类与瀑布流之间只留 16px */
  margin-bottom: 16px;
}

/* 分类占满剩余宽度，开关固定在右侧，两者互不挤压 */
.filter-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.filter-head :deep(.category-tabs) {
  flex: 1 1 auto;
  min-width: 0;
}

/* 极简显隐开关：不抢视线，只是给热搜留一个入口 */
.filter-toggle {
  flex-shrink: 0;
  padding: 2px 0;
  border: none;
  background: transparent;
  color: var(--ds-text-muted);
  font: inherit;
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.18s ease;
}

.filter-toggle:hover {
  color: var(--ds-text-primary);
}

:deep(.category-tabs .ant-tabs-nav) {
  margin: 0;
}

:deep(.category-tabs .ant-tabs-nav::before) {
  border-bottom: none !important;
}

:deep(.category-tabs .ant-tabs-tab) {
  padding: 6px 0 !important;
  font-size: 13px;
  font-weight: 500;
}

:deep(.category-tabs .ant-tabs-tab + .ant-tabs-tab) {
  margin: 0 0 0 24px;
}

:deep(.category-tabs .ant-tabs-ink-bar) {
  height: 2px;
}

/*
 * 0fr ↔ 1fr 而不是 max-height：max-height 猜不出标签要占几行，取小了裁字、
 * 取大了动画会提前跑完、剩下一段空转。grid 行高过渡是精确的。
 */
.hot-tags {
  display: grid;
  grid-template-rows: 0fr;
  margin-top: 0;
  transition:
    grid-template-rows 0.3s ease-out,
    margin-top 0.3s ease-out;
}

.hot-tags--open {
  grid-template-rows: 1fr;
  margin-top: 20px;
}

/*
 * 收起时 visibility: hidden，把里面的标签一并移出 Tab 键顺序；
 * 延迟 0.3s 再隐藏，收起动画期间才不会突然消失。
 */
.hot-tags-inner {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-height: 0;
  overflow: hidden;
  visibility: hidden;
  transition: visibility 0s linear 0.3s;
}

.hot-tags--open .hot-tags-inner {
  visibility: visible;
  transition: visibility 0s linear 0s;
}

/* 标签降到 12px 后，标签名同步收一档，否则两者等大、标签名不再像标签名 */
.hot-tags-label {
  flex-shrink: 0;
  padding-top: 4px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.06em;
  color: var(--ds-text-muted);
}

/* 展开即全量铺出，标签本身就是一行行流式排列 */
.hot-tags-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 6px;
}

.hot-tag {
  padding: 3px 9px;
  border: none;
  border-radius: var(--ds-radius-sm);
  background: transparent;
  color: var(--ds-text-muted);
  font: inherit;
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.18s ease;
}

.hot-tag:hover {
  color: var(--ds-text-primary);
}

.home-list-stage {
  min-height: 120px;
}

.load-sentinel {
  height: 1px;
}

.load-hint {
  padding: 24px 0 8px;
  text-align: center;
  font-size: 12px;
  color: var(--ds-text-muted);
}

@media (prefers-reduced-motion: reduce) {
  .search-dock,
  .hot-tags {
    transition: none;
  }
}
</style>
