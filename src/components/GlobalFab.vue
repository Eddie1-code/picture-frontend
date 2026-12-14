<template>
  <div v-if="visible" class="global-fab" :class="{ 'is-open': open, 'is-guest': !loggedIn }">
    <transition-group v-if="open" name="fab-item" tag="div" class="fab-items">
      <button
        v-for="item in visibleItems"
        :key="item.key"
        type="button"
        class="fab-item"
        :title="item.label"
        @click="onItemClick(item)"
      >
        <component :is="item.icon" />
        <span class="fab-item-label">{{ item.label }}</span>
      </button>
    </transition-group>
    <button
      type="button"
      class="fab-top"
      :class="{ 'is-shown': showTop }"
      :aria-hidden="!showTop"
      :tabindex="showTop ? 0 : -1"
      aria-label="回到顶部"
      title="回到顶部"
      @click="scrollToTop"
    >
      <ArrowUpOutlined />
    </button>
    <button
      v-if="loggedIn"
      type="button"
      class="fab-main"
      :class="{ 'is-rotate': open }"
      :aria-label="open ? '收起' : '发布'"
      @click="toggle"
    >
      <PlusOutlined />
    </button>
  </div>
</template>

<script setup lang="ts">
import { type VNode, computed, h, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  PlusOutlined,
  FileTextOutlined,
  PictureOutlined,
  AppstoreAddOutlined,
  ArrowUpOutlined,
} from '@ant-design/icons-vue'
import { useLoginUserStore } from '@/stores/useLoginUserStore.ts'

interface FabItem {
  key: string
  label: string
  icon: VNode
  to?: string
}

const router = useRouter()
const route = useRoute()
const loginUserStore = useLoginUserStore()

const open = ref(false)

// 滚动超过一屏才露出「回到顶部」
const TOP_THRESHOLD = 500
const showTop = ref(false)

const loggedIn = computed(() => !!loginUserStore.loginUser?.id)

// 登录用户在任意页面均可见；登录页/注册页隐藏避免干扰。
// 未登录时整组只剩「回到顶部」，新用户也有路可退。
const visible = computed(() => {
  const path = route.path || ''
  if (path.startsWith('/user/login') || path.startsWith('/user/register')) return false
  return loggedIn.value || showTop.value
})

const baseItems: FabItem[] = [
  { key: 'post', label: '发动态', icon: h(FileTextOutlined), to: '/post/add' },
  { key: 'work', label: '发作品', icon: h(PictureOutlined), to: '/add_picture' },
]

const visibleItems = computed<FabItem[]>(() => {
  if (!loggedIn.value) return []
  const list = [...baseItems]
  if (loginUserStore.loginUser?.userRole === 'admin') {
    list.push({
      key: 'batch',
      label: '批量上传',
      icon: h(AppstoreAddOutlined),
      to: '/add_picture/batch',
    })
  }
  return list
})

let scrollTicking = false
function handleScroll() {
  if (scrollTicking) return
  scrollTicking = true
  requestAnimationFrame(() => {
    showTop.value = window.scrollY > TOP_THRESHOLD
    scrollTicking = false
  })
}

function scrollToTop() {
  open.value = false
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function toggle() {
  open.value = !open.value
}

function onItemClick(item: FabItem) {
  open.value = false
  if (item.to) router.push(item.to)
}

function onClickOutside(e: MouseEvent) {
  if (!open.value) return
  const root = document.querySelector('.global-fab')
  if (root && !root.contains(e.target as Node)) open.value = false
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
}

onMounted(() => {
  document.addEventListener('click', onClickOutside)
  document.addEventListener('keydown', onKeydown)
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onClickOutside)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
.global-fab {
  position: fixed;
  right: clamp(16px, 3vw, 32px);
  /* 略微上提，避免压住翻页等底部交互元素 */
  bottom: calc(var(--ds-footer-height, 48px) + 32px);
  z-index: 80;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}
.fab-items {
  display: flex;
  flex-direction: column;
  gap: 10px;
  pointer-events: auto;
}
.fab-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px 8px 12px;
  border-radius: 999px;
  background: var(--ds-glass-bg-strong);
  color: var(--ds-text-primary);
  border: 1px solid var(--ds-glass-border);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.08);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transform-origin: right bottom;
  transition: transform 0.18s ease, background 0.18s ease;
}
.fab-item:hover {
  transform: translateX(-4px);
  background: rgba(23, 19, 15, 0.05);
}
.fab-item-label {
  white-space: nowrap;
}
.fab-main {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: rgba(23, 19, 15, 0.6);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.16);
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(23, 19, 15, 0.22);
  font-size: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition:
    transform 0.2s ease-in-out,
    box-shadow 0.2s ease-in-out,
    background-color 0.2s ease-in-out;
}
.fab-main:hover {
  background: rgba(23, 19, 15, 0.72);
  box-shadow: 0 10px 28px rgba(23, 19, 15, 0.28);
}
.fab-main.is-rotate {
  transform: rotate(45deg);
}

.fab-top {
  position: absolute;
  right: 0;
  bottom: calc(52px + 12px);
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--ds-glass-bg-strong);
  /* 退到最浅一档：把「主操作」的重量整个让给 +，自己只当工具按钮 */
  color: var(--ds-text-muted);
  border: 1px solid var(--ds-glass-border);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  box-shadow: var(--ds-glass-shadow);
  cursor: pointer;
  font-size: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  pointer-events: none;
  transform: translateY(8px);
  transition:
    opacity 0.25s ease,
    transform 0.2s ease-out,
    box-shadow 0.2s ease-out,
    background-color 0.2s ease-out;
}
.fab-top.is-shown {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
}
.fab-top.is-shown:hover {
  transform: translateY(-2px);
  background: var(--ds-glass-bg);
  color: var(--ds-text-primary);
}
.fab-top:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: 2px;
}

/* 未登录时没有 + 按钮，容器只剩这一颗，贴住容器底边 */
.global-fab.is-guest .fab-top {
  bottom: 0;
}

/* 展开的发布菜单会长进这块空间，展开时先让位 */
.global-fab.is-open .fab-top {
  opacity: 0;
  pointer-events: none;
}

.fab-item-enter-active,
.fab-item-leave-active {
  transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
}
.fab-item-enter-from,
.fab-item-leave-to {
  opacity: 0;
  transform: translate3d(8px, 12px, 0) scale(0.9);
}

@media (max-width: 768px) {
  .global-fab {
    bottom: calc(var(--ds-footer-height, 48px) + 24px);
  }
  .fab-item-label {
    display: none;
  }
  .fab-item {
    padding: 10px;
  }
}
</style>
