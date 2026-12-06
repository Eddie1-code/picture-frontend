<template>
  <div id="basicLayout">
    <a-layout class="ds-shell">
      <a-layout-header class="header" :class="{ 'header--scrolled': headerScrolled }">
        <GlobalHeader />
      </a-layout-header>
      <a-layout class="ds-main-row" has-sider>
        <GlobalSider class="sider" />
        <a-layout-content class="content">
          <div class="content-inner">
            <router-view v-slot="{ Component, route }">
              <transition name="route-page" mode="out-in">
                <div :key="route.fullPath" class="route-page-root">
                  <component :is="Component" />
                </div>
              </transition>
            </router-view>
          </div>
        </a-layout-content>
      </a-layout>
      <a-layout-footer class="footer">
        <a
          class="footer-link"
          href="https://github.com/Eddie1-code"
          target="_blank"
          rel="noreferrer"
        >
          GitHub · EddieCww
        </a>
        <span class="footer-divider">|</span>
        <a
          class="footer-link"
          href="https://beian.miit.gov.cn/"
          target="_blank"
          rel="noreferrer"
        >
          粤ICP备2025426176号-1
        </a>
      </a-layout-footer>
    </a-layout>
    <GlobalFab />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import GlobalHeader from '@/components/GlobalHeader.vue'
import GlobalSider from '@/components/GlobalSider.vue'
import GlobalFab from '@/components/GlobalFab.vue'
import { useLoginUserStore } from '@/stores/useLoginUserStore.ts'
import request from '@/request.ts'

const loginUserStore = useLoginUserStore()
let heartbeatTimer: ReturnType<typeof setInterval> | null = null

function doHeartbeat() {
  if (!loginUserStore.loginUser?.id) return
  request({ url: '/api/user/heartbeat', method: 'POST' }).catch(() => {})
}

// 顶栏滚动态：留一点余量，避免在顶端来回抖动时反复切换
const SCROLLED_THRESHOLD = 8
const headerScrolled = ref(false)
let headerTicking = false

function handleHeaderScroll() {
  if (headerTicking) return
  headerTicking = true
  requestAnimationFrame(() => {
    headerScrolled.value = window.scrollY > SCROLLED_THRESHOLD
    headerTicking = false
  })
}

onMounted(() => {
  // 进入即上报一次；60s 刷一次 TTL，后端 TTL 120s，保证掉线能在 2 分钟内感知
  doHeartbeat()
  heartbeatTimer = setInterval(doHeartbeat, 60_000)
  // 前进/后退可能带着滚动位置进场，先同步一次
  handleHeaderScroll()
  window.addEventListener('scroll', handleHeaderScroll, { passive: true })
})

onBeforeUnmount(() => {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer)
    heartbeatTimer = null
  }
  window.removeEventListener('scroll', handleHeaderScroll)
})
</script>

<style scoped>
.ds-shell {
  min-height: 100vh;
  background: var(--ds-bg-page);
}

.ds-main-row {
  min-height: calc(100vh - var(--ds-header-height) - var(--ds-footer-height));
  display: flex;
  flex-direction: row;
  align-items: stretch;
}

#basicLayout .header {
  position: sticky;
  top: 0;
  z-index: 50;
  height: var(--ds-header-height);
  /* 右侧略宽，避免头像/登录区贴边或与纵向滚动条挤在一起 */
  padding-inline: 28px max(32px, calc(14px + env(safe-area-inset-right, 0px)));
  margin: 0;
  line-height: var(--ds-header-height);
  /* 未滚动：面与描边都透明，导航栏与米色背景融为一体 */
  background-color: transparent;
  border-bottom: 1px solid transparent;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition:
    background-color 0.3s ease,
    border-color 0.3s ease;
}

/* 滚动后：乳白半透明 + 极浅描边，缓慢浮起而非硬切一堵毛玻璃 */
#basicLayout .header--scrolled {
  background-color: var(--ds-surface-glass);
  border-bottom-color: var(--ds-border-hairline);
}

#basicLayout .content {
  padding: 24px 20px calc(24px + var(--ds-footer-height));
  background:
    radial-gradient(1000px 520px at 8% -8%, rgba(139, 115, 85, 0.07), transparent 55%),
    radial-gradient(880px 480px at 92% 4%, rgba(180, 160, 130, 0.08), transparent 48%),
    var(--ds-bg-page);
}

.content-inner {
  max-width: var(--ds-content-max);
  margin: 0 auto;
  width: 100%;
}

.route-page-root {
  width: 100%;
}

#basicLayout .sider {
  background: transparent !important;
  padding: 0;
  border-right: none;
}

#basicLayout :deep(.ant-menu-root) {
  border-bottom: none !important;
  border-inline-end: none !important;
  background: transparent !important;
}

#basicLayout :deep(.ant-layout-sider) {
  background: var(--ds-bg-elevated) !important;
}

#basicLayout .footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 40;
  height: var(--ds-footer-height);
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-top: 1px solid var(--ds-border-subtle);
  font-size: 13px;
  color: var(--ds-text-secondary);
}

.footer-link {
  color: var(--ds-text-secondary);
  transition: color 0.2s ease;
}

.footer-link:hover {
  color: var(--ds-accent);
}

.footer-divider {
  margin: 0 10px;
  color: var(--ds-text-tertiary, #ccc);
}
</style>
