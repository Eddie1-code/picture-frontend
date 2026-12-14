<template>
  <div id="forumPage" class="ds-page ds-page--narrow">
    <header class="ds-page-hero">
      <p class="ds-hero-eyebrow">栖图 · 社区</p>
      <h1 class="ds-page-title">发现更多日常与灵感</h1>
      <p class="ds-page-lead">分享你的作品、见闻与思考，关注感兴趣的创作者。</p>
    </header>

    <div class="forum-bar">
      <div class="forum-switch" role="group" aria-label="动态排序">
        <button
          type="button"
          class="forum-switch__item"
          :class="{ 'is-active': orderBy === 'latest' }"
          :aria-pressed="orderBy === 'latest'"
          @click="setOrder('latest')"
        >
          最新
        </button>
        <button
          type="button"
          class="forum-switch__item"
          :class="{ 'is-active': orderBy === 'hot' }"
          :aria-pressed="orderBy === 'hot'"
          @click="setOrder('hot')"
        >
          热门
        </button>
      </div>

      <a-input
        v-model:value="searchText"
        placeholder="搜索动态"
        allow-clear
        class="forum-search"
        @pressEnter="refresh"
      >
        <template #prefix>
          <SearchOutlined class="forum-search__icon" />
        </template>
      </a-input>

      <a-button type="primary" class="forum-post-btn" :icon="h(PlusOutlined)" @click="goCreate">
        发帖
      </a-button>
    </div>

    <a-spin :spinning="loading && list.length === 0">
      <div v-if="list.length" class="forum-stream">
        <PostCard
          v-for="p in list"
          :key="p.id"
          :post="p"
          @deleted="onDeleted"
        />
      </div>
      <a-empty v-else-if="!loading" description="暂无动态，快来发布第一条吧" />
    </a-spin>

    <div v-if="total > 0" class="forum-pager">
      <a-pagination
        v-model:current="current"
        :page-size="pageSize"
        :total="total"
        show-less-items
        @change="onPageChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { h, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { PlusOutlined, SearchOutlined } from '@ant-design/icons-vue'
import PostCard from '@/components/PostCard.vue'
import { listPostVoByPageUsingPost, type PostItem } from '@/api/post.ts'

const router = useRouter()

const list = ref<PostItem[]>([])
const loading = ref(false)
const orderBy = ref<'latest' | 'hot'>('latest')
const searchText = ref('')
const current = ref(1)
const pageSize = 15
const total = ref(0)

async function fetchList() {
  loading.value = true
  try {
    const res = await listPostVoByPageUsingPost({
      current: current.value,
      pageSize,
      orderBy: orderBy.value,
      searchText: searchText.value?.trim() || undefined,
    })
    if (res.data?.code === 0 && res.data.data) {
      list.value = res.data.data.records || []
      total.value = Number(res.data.data.total || 0)
    } else {
      message.error(res.data?.message || '加载失败')
    }
  } catch (e: any) {
    message.error('加载失败：' + (e?.message ?? '未知错误'))
  } finally {
    loading.value = false
  }
}

function refresh() {
  current.value = 1
  fetchList()
}

function setOrder(value: 'latest' | 'hot') {
  if (orderBy.value === value) return
  orderBy.value = value
  refresh()
}

function onPageChange(p: number) {
  current.value = p
  fetchList()
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

function onDeleted(id: number) {
  list.value = list.value.filter((p) => p.id !== id)
  total.value = Math.max(0, total.value - 1)
}

function goCreate() {
  router.push('/post/add')
}

onMounted(fetchList)
</script>

<style scoped>
.forum-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

/* 排序切换：纯文字 + 墨色下划线，去掉实心按钮块 */
.forum-switch {
  display: inline-flex;
  align-items: center;
  gap: 20px;
  flex-shrink: 0;
}

.forum-switch__item {
  position: relative;
  padding: 6px 0;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 15px;
  font-weight: 500;
  line-height: 1.4;
  color: #8c8880;
  cursor: pointer;
  transition: color 0.2s ease-in-out;
}

.forum-switch__item:hover {
  color: #333;
}

.forum-switch__item.is-active {
  color: var(--ds-ink);
  font-weight: 600;
}

.forum-switch__item.is-active::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -2px;
  height: 2px;
  border-radius: 2px;
  background: var(--ds-ink);
}

.forum-search {
  flex: 1 1 auto;
  max-width: 420px;
  min-width: 180px;
}

/* 搜索框毛玻璃：与全站材质一致 */
.forum-search.ant-input-affix-wrapper {
  padding: 6px 16px;
  background: var(--ds-glass-bg);
  border: 1px solid var(--ds-glass-border);
  border-radius: 999px;
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  box-shadow: none;
}

.forum-search.ant-input-affix-wrapper:hover {
  border-color: rgba(139, 115, 85, 0.35);
}

.forum-search.ant-input-affix-wrapper:focus-within {
  border-color: var(--ds-accent);
  box-shadow: 0 0 0 3px var(--ds-accent-soft);
}

.forum-search__icon {
  color: var(--ds-text-muted);
}

.forum-search :deep(.ant-input) {
  background: transparent;
  font-size: 14px;
}

.forum-post-btn {
  margin-left: auto;
  flex-shrink: 0;
}

@media (max-width: 720px) {
  .forum-bar {
    gap: 10px 12px;
  }

  .forum-search {
    order: 3;
    flex-basis: 100%;
    max-width: none;
  }
}

.forum-stream {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.forum-pager {
  margin-top: 24px;
  display: flex;
  justify-content: center;
}
</style>
