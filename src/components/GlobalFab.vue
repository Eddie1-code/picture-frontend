<template>
  <div v-if="visible" class="global-fab" :class="{ 'is-open': open, 'is-guest': !loggedIn }">
    <transition-group name="fab-item" tag="div" class="fab-items">
      <button
        v-for="item in visibleItems"
        v-if="open"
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
import { computed, h, onBeforeUnmount, onMounted, ref } from 'vue'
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
  icon: any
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
  window.addEventListener('scroll', handleScroll, { passive: true })
  // 进入页面时可能已带着滚动位置（如前进/后退），先同步一次
  handleScroll()
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onClickOutside)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
.global-fab {
  /* 主按钮尺寸：+ 与「回到顶部」共用，保证两者严格一致 */
  --fab-size: 48px;
  --fab-gap: 12px;
  position: fixed;
  right: clamp(16px, 3vw, 32px);
  bottom: calc(var(--ds-footer-height, 48px) + 24px);
  z-index: 80;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--fab-gap);
}
.fab-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
  pointer-events: auto;
}
/* 米白面而非纯白：和页面米色背景同色系，浮在照片上也不刺眼 */
.fab-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 16px 9px 14px;
  border-radius: 999px;
  background: var(--ds-surface-panel);
  color: var(--ds-text-primary);
  border: 1px solid var(--ds-border-hairline);
  box-shadow: var(--ds-shadow-float);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.02em;
  transform-origin: right bottom;
  transition:
    transform 0.2s ease-out,
    box-shadow 0.2s ease-out,
    background-color 0.2s ease-out,
    color 0.2s ease-out;
}
.fab-item:hover {
  transform: translateY(-2px);
  box-shadow: var(--ds-shadow-md);
  background-color: var(--ds-surface-selected);
  color: var(--ds-accent-deep);
}
.fab-item-label {
  white-space: nowrap;
}
.fab-main {
  width: var(--fab-size);
  height: var(--fab-size);
  border-radius: 50%;
  background: var(--ds-surface-float);
  color: var(--ds-text-primary);
  border: 1px solid var(--ds-border-hairline);
  cursor: pointer;
  box-shadow: var(--ds-shadow-float);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  font-size: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition:
    transform 0.2s ease-out,
    box-shadow 0.2s ease-out,
    background-color 0.2s ease-out,
    color 0.2s ease-out;
}
/* 主操作：默认靠图标色差立住，hover 用全站一致的青铜语言收尾 */
.fab-main:hover {
  transform: translateY(-2px);
  box-shadow: var(--ds-shadow-md);
  background-color: var(--ds-accent-soft);
  color: var(--ds-accent-deep);
}
/* 先位移后旋转，否则 -2px 会落在旋转后的坐标系里斜着走 */
.fab-main.is-rotate:hover {
  transform: translateY(-2px) rotate(45deg);
}
.fab-main.is-rotate {
  transform: rotate(45deg);
}

/*
 * 回到顶部：绝对定位而非跟随 flex 流，隐藏时才不会把 + 顶上去、显隐时也不会顶动它。
 * 与 + 同材质（白玻璃 + 发丝描边 + 极浅投影），靠图标区分职能，不再用实色块分主次。
 */
.fab-top {
  position: absolute;
  right: 0;
  bottom: calc(var(--fab-size) + var(--fab-gap));
  width: var(--fab-size);
  height: var(--fab-size);
  border-radius: 50%;
  background: var(--ds-surface-float);
  /* 退到最浅一档：把「主操作」的重量整个让给 +，自己只当工具按钮 */
  color: var(--ds-text-muted);
  border: 1px solid var(--ds-border-hairline);
  cursor: pointer;
  box-shadow: var(--ds-shadow-float);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  font-size: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  pointer-events: none;
  transform: translateY(8px);
  transition:
    opacity 0.25s ease,
    transform 0.2s ease-out,
    box-shadow 0.2s ease-out;
}
.fab-top.is-shown {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
}
.fab-top.is-shown:hover {
  transform: translateY(-2px);
  box-shadow: var(--ds-shadow-md);
}
.fab-top:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: 2px;
}

/* 未登录时没有 + 按钮，容器高度为 0，按钮需贴住容器底边 */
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
    bottom: calc(var(--ds-footer-height, 48px) + 16px);
  }
  .fab-item-label {
    display: none;
  }
  .fab-item {
    padding: 10px;
  }
}
</style>
