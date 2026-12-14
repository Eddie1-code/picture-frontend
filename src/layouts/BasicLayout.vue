<template>
  <div id="basicLayout">
    <a-layout class="ds-shell">
      <a-layout-header class="header">
        <GlobalHeader />
      </a-layout-header>
      <a-layout class="ds-main-row" has-sider>
        <GlobalSider class="sider" />
        <a-layout-content class="content">
          <div class="content-inner" :class="{ 'content-inner--home': $route.path === '/' }">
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
        <a class="footer-link" href="https://beian.miit.gov.cn/" target="_blank" rel="noreferrer">
          粤ICP备2025426176号-1
        </a>
      </a-layout-footer>
    </a-layout>
    <GlobalFab />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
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

onMounted(() => {
  // 进入即上报一次；60s 刷一次 TTL，后端 TTL 120s，保证掉线能在 2 分钟内感知
  doHeartbeat()
  heartbeatTimer = setInterval(doHeartbeat, 60_000)
})

onBeforeUnmount(() => {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer)
    heartbeatTimer = null
  }
})
</script>

<style scoped>
.ds-shell {
  min-height: 100vh;
  background-color: var(--ds-bg-page);
  background-image: var(--ds-page-ambient);
  background-attachment: fixed;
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
  /* 与全站同一米色底：去掉半透明叠加，避免顶栏与内容区出现色差 */
  background: var(--ds-bg-page) !important;
  border-bottom: 1px solid var(--ds-border-subtle);
  box-shadow: none;
}

#basicLayout .content {
  padding: 24px 20px calc(24px + var(--ds-footer-height));
  /* 透明以透出 .ds-shell 的米色氛围底，玻璃卡片才能模糊到下层 */
  background: transparent;
}

.content-inner {
  max-width: var(--ds-content-max);
  margin: 0 auto;
  width: 100%;
}

/* 首页档案带需要通栏：先铺满内容区，图库再由 .ds-page 收回到 1320 */
.content-inner--home {
  max-width: none;
  width: calc(100% + 40px);
  margin-inline: -20px;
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
  background: var(--ds-bg-page);
  border-top: 1px solid var(--ds-border-subtle);
  font-size: 12px;
  color: #aaa;
}

.footer-link {
  color: #aaa;
  transition: color 0.2s ease-in-out;
}

.footer-link:hover {
  color: #666;
}

.footer-divider {
  margin: 0 8px;
  color: #c9c4bc;
}

@media (max-width: 767px) {
  #basicLayout .header {
    padding-inline: 12px 16px;
  }
}
</style>
