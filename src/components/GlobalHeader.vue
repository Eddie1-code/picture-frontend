<template>
  <div id="globalHeader">
    <div class="header-row">
      <div class="header-cell header-cell--brand">
        <router-link to="/" class="brand-link">
          <div class="title-bar">
            <div class="logo-wrap">
              <BrandLogo :size="32" />
            </div>
            <div class="brand-text">
              <span class="title">
                <span class="title-zh">栖图</span>
                <span class="title-dot" aria-hidden="true">·</span>
                <span class="title-en">Nestpic</span>
              </span>
              <span class="tagline">
                <span class="tagline-en">Where pictures rest</span>
                <span class="tagline-sep" aria-hidden="true">·</span>
                <span class="tagline-zh">作品的栖息之地</span>
              </span>
            </div>
          </div>
        </router-link>
      </div>

      <!-- 中间：仅主导航，在整栏内居中（与左右两列 1fr 对称） -->
      <div class="header-cell header-cell--nav">
        <a-menu
          class="top-menu"
          v-model:selectedKeys="current"
          mode="horizontal"
          :disabled-overflow="true"
          @click="onMenuClick"
          :items="items"
        />
      </div>

      <!-- 右侧：全局搜索 / 账号 / 登录 -->
      <div class="header-cell header-cell--user">
        <!-- 全局搜索：桌面端常驻 36px 占位（首页 Hero 可见时隐藏但保留占位，避免滚动态出现/消失挤动导航）；
             悬停或聚焦时延展为液态玻璃搜索条（覆盖右侧图标区，不推动导航） -->
        <div
          class="header-search-slot"
          :class="{ 'is-open': mobileSearchOpen, 'is-hidden': !showHeaderSearch }"
        >
          <form class="header-search" role="search" @submit.prevent="submitSearch">
            <SearchOutlined class="header-search__icon" />
            <input
              v-model="headerSearchText"
              class="header-search__input"
              type="search"
              placeholder="搜索图片…"
              aria-label="搜索图片"
              @keydown.esc="onSearchEsc"
            />
          </form>
        </div>
        <button
          v-if="showHeaderSearch"
          type="button"
          class="header-search-toggle"
          :aria-expanded="mobileSearchOpen"
          aria-label="搜索图片"
          @click="mobileSearchOpen = !mobileSearchOpen"
        >
          <SearchOutlined />
        </button>
        <template v-if="loginUserStore.loginUser.id">
          <MessageCenterPopover class="header-social-entry" />
          <ChatEntry class="header-social-entry" />
          <a-dropdown placement="bottomRight">
            <button type="button" class="user-trigger-inline">
              <a-avatar class="user-avatar" :size="28" :src="loginUserStore.loginUser.userAvatar" />
              <span class="user-name">{{ loginUserStore.loginUser.userName ?? '无名' }}</span>
              <template v-if="isLoginUserVip">
                <VipBadge class="vip-badge" :size="18" />
              </template>
              <template v-else-if="loginUserStore.loginUser.userRole == 'admin'">
                <AdminBadge class="vip-badge" :size="18" />
              </template>
              <DownOutlined class="user-caret" />
            </button>
            <template #overlay>
              <div class="user-dropdown-panel ds-texture-panel">
                <div class="dropdown-profile">
                  <a-avatar class="dropdown-avatar" :size="38" :src="loginUserStore.loginUser.userAvatar" />
                  <div class="dropdown-meta">
                    <div class="dropdown-name-row">
                      <span class="dropdown-name">{{ loginUserStore.loginUser.userName ?? '无名' }}</span>
                      <VipBadge
                        v-if="isLoginUserVip"
                        class="dropdown-vip"
                        :size="16"
                      />
                      <AdminBadge
                        v-else-if="loginUserStore.loginUser.userRole == 'admin'"
                        class="dropdown-vip"
                        :size="16"
                      />
                    </div>
                    <div class="dropdown-stats">
                      <button type="button" class="dd-stat" @click="goStatPage('following')">
                        <span class="dd-stat-num">{{ followCount }}</span>
                        <span class="dd-stat-lb">关注</span>
                      </button>
                      <span class="dd-stat-divider" />
                      <button type="button" class="dd-stat" @click="goStatPage('fans')">
                        <span class="dd-stat-num">{{ fansCount }}</span>
                        <span class="dd-stat-lb">粉丝</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div class="dropdown-actions">
                  <button type="button" class="dropdown-action-btn" @click="goUserCenter">
                    <UserOutlined />
                    <span>个人中心</span>
                  </button>
                  <button type="button" class="dropdown-action-btn" @click="goMySpace">
                    <HomeOutlined />
                    <span>我的空间</span>
                  </button>
                  <button type="button" class="dropdown-action-btn" @click="goMyFavorites">
                    <StarOutlined />
                    <span>我的收藏</span>
                  </button>
                  <button type="button" class="dropdown-action-btn dropdown-action-btn--danger" @click="doLogout">
                    <LogoutOutlined />
                    <span>退出登录</span>
                  </button>
                </div>
              </div>
            </template>
          </a-dropdown>
        </template>
        <a-button v-else type="primary" href="/user/login" class="login-btn-inline">登录</a-button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, h, ref, watch } from 'vue'
import {
  UserOutlined,
  HomeOutlined,
  LogoutOutlined,
  DownOutlined,
  StarOutlined,
  SearchOutlined,
} from '@ant-design/icons-vue'
import { type MenuProps, message } from 'ant-design-vue'
import { useRoute, useRouter } from 'vue-router'
import { useLoginUserStore } from '@/stores/useLoginUserStore.ts'
import { useUiChromeStore } from '@/stores/useUiChromeStore.ts'
import { userLogoutUsingPost } from '@/api/userController.ts'
import { getFollowStatUsingGet } from '@/api/social.ts'
import { getPendingReviewCountUsingGet } from '@/api/pictureController.ts'
import MessageCenterPopover from '@/components/MessageCenterPopover.vue'
import ChatEntry from '@/components/ChatEntry.vue'
import BrandLogo from '@/components/BrandLogo.vue'
import VipBadge from '@/components/VipBadge.vue'
import AdminBadge from '@/components/AdminBadge.vue'
import { isVipActive } from '@/utils/vip.ts'

const loginUserStore = useLoginUserStore()
const uiChromeStore = useUiChromeStore()

// 有效会员（vip 且未过期）才显示 VIP 徽章；管理员徽章仍按角色判断
const isLoginUserVip = computed(() => isVipActive(loginUserStore.loginUser))

const router = useRouter()
const route = useRoute()

// 全局搜索：首页 Hero 大搜索框在视口内时隐藏，进入列表 / 其他页面后显示
const showHeaderSearch = computed(
  () => route.path !== '/' || uiChromeStore.homeHeaderSearchVisible,
)

const headerSearchText = ref('')
const mobileSearchOpen = ref(false)

// 顶栏搜索被隐藏时收起窄屏搜索面板，避免下次出现时处于展开态
watch(showHeaderSearch, (visible) => {
  if (!visible) mobileSearchOpen.value = false
})

watch(
  () => route.query.searchText,
  (value) => {
    headerSearchText.value = typeof value === 'string' ? value : ''
  },
  { immediate: true },
)

function submitSearch(event?: Event) {
  const text = headerSearchText.value.trim()
  mobileSearchOpen.value = false
  // 提交后收起搜索条，避免展开态停留在顶栏
  ;(event?.currentTarget as HTMLElement | null)?.querySelector('input')?.blur()
  // 图库列表即首页信息流；带 query 进入时 HomePage 会自动按关键词筛选
  router.push({ path: '/', query: text ? { searchText: text } : {} })
}

/** Esc 只收起搜索条（失焦后 CSS 的 :focus-within 展开态自然结束） */
function onSearchEsc(event: KeyboardEvent) {
  mobileSearchOpen.value = false
  ;(event.target as HTMLInputElement | null)?.blur()
}

const originItems = [
  {
    key: '/',
    icon: () => h(HomeOutlined),
    label: '主页',
    title: '主页',
  },
  {
    key: '/forum',
    label: '社区',
    title: '社区',
  },
  {
    key: '/add_picture',
    label: '创建图片',
    title: '创建图片',
  },
  {
    key: '/admin/userManage',
    label: '用户管理',
    title: '用户管理',
  },
  {
    key: '/admin/pictureManage',
    label: '图片管理',
    title: '图片管理',
  },
  {
    key: '/admin/spaceManage',
    label: '空间管理',
    title: '空间管理',
  },
  {
    key: '/vip',
    label: '会员',
    title: '会员',
  },
  {
    key: '/about_us',
    label: '关于我们',
    title: '关于我们',
  },
]

const current = ref<string[]>([''])

const onMenuClick = ({ key }: { key: string }) => {
  router.push({
    path: key,
  })
}

const followCount = ref(0)
const fansCount = ref(0)
const pendingReviewCount = ref(0)

async function fetchPendingReviewCount() {
  const loginUser = loginUserStore.loginUser
  if (!loginUser?.id || loginUser.userRole !== 'admin') {
    pendingReviewCount.value = 0
    return
  }
  try {
    const r = await getPendingReviewCountUsingGet()
    if (r.data.code === 0 && r.data.data != null) {
      pendingReviewCount.value = Number(r.data.data)
    }
  } catch {
    /* ignore */
  }
}

// Poll pending review count every 60s for admins
let pendingTimer: ReturnType<typeof setInterval> | null = null
watch(
  () => loginUserStore.loginUser?.id,
  (id) => {
    if (id) {
      fetchPendingReviewCount()
      pendingTimer = setInterval(fetchPendingReviewCount, 60000)
    } else {
      pendingReviewCount.value = 0
      if (pendingTimer) { clearInterval(pendingTimer); pendingTimer = null }
    }
  },
  { immediate: true },
)

async function fetchFollowStat() {
  const uid = loginUserStore.loginUser?.id
  if (!uid) {
    followCount.value = 0
    fansCount.value = 0
    return
  }
  try {
    const r = await getFollowStatUsingGet({ userId: uid as unknown as number })
    if (r.data.code === 0 && r.data.data) {
      followCount.value = r.data.data.followCount ?? 0
      fansCount.value = r.data.data.fansCount ?? 0
    }
  } catch {
    /* ignore */
  }
}

watch(
  () => loginUserStore.loginUser?.id,
  (id) => {
    if (id) fetchFollowStat()
  },
  { immediate: true },
)

const goStatPage = (tab: 'following' | 'fans') => {
  const uid = loginUserStore.loginUser?.id
  if (!uid) return
  router.push({ path: `/user/profile/${uid}`, query: { tab } })
}

const goUserCenter = () => {
  router.push('/user/center')
}

const goMySpace = () => {
  router.push('/my_space')
}

const goMyFavorites = () => {
  router.push('/my_favorites')
}

const doLogout = async () => {
  const res = await userLogoutUsingPost()
  console.log(res)
  if (res.data.code === 0) {
    loginUserStore.clearLoginUser()
    message.success('退出登录成功')
    await router.push('/user/login')
  } else {
    message.error('退出登录失败，' + res.data.message)
  }
}

const filterMenus = (menus = [] as MenuProps['items']) => {
  return menus?.filter((menu) => {
    const key = menu?.key as string | undefined
    if (!loginUserStore.loginUser?.id) {
      return key === '/' || key === '/about_us' || key === '/forum' || key === '/vip'
    }
    if (key?.startsWith('/admin')) {
      const loginUser = loginUserStore.loginUser
      if (!loginUser || loginUser.userRole !== 'admin') {
        return false
      }
    }
    return true
  })
}

const items = computed<MenuProps['items']>(() => {
  const filtered = filterMenus(originItems)
  if (!filtered) return filtered
  return filtered.map((item) => {
    const key = (item as { key?: string } | null)?.key
    if (key === '/admin/pictureManage' && pendingReviewCount.value > 0) {
      return {
        ...item,
        label: `图片管理 (${pendingReviewCount.value})`,
      }
    }
    return item
  }) as MenuProps['items']
})

router.afterEach((to) => {
  current.value = [to.path]
})
</script>

<style scoped>
/* 左 Logo | 中菜单（弹性居中）| 右搜索与账号；右侧内容增多时菜单可横向滚动 */
.header-row {
  box-sizing: border-box;
  max-width: var(--ds-content-max);
  margin: 0 auto;
  display: grid;
  /* 左右两列等分：中栏无论右侧搜索/账号多宽，都相对整栏居中 */
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  column-gap: 18px;
  width: 100%;
  min-height: var(--ds-header-height);
}

.header-cell--brand {
  display: flex;
  align-items: center;
  justify-self: start;
  min-width: 0;
}

.header-cell--nav {
  justify-self: center;
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
  overflow-y: visible;
  scrollbar-width: none;
  -ms-overflow-style: none;
  -webkit-overflow-scrolling: touch;
}

.header-cell--nav::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

.header-cell--user {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  justify-self: end;
  min-width: 0;
  gap: 4px;
}

.header-social-entry {
  flex-shrink: 0;
}

/* ---- 顶栏全局搜索：桌面常驻 36px 图标，悬停/聚焦向左延展为液态玻璃搜索条 ---- */
.header-search-slot {
  position: relative;
  flex: 0 0 36px;
  width: 36px;
  height: 36px;
  margin-right: 2px;
  transition: opacity 0.2s ease;
}

/* 首页 Hero 可见时隐藏搜索但保留占位：滚动出现/消失不再挤动导航 */
.header-search-slot.is-hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}

.header-search {
  position: absolute;
  top: 50%;
  left: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 999px;
  background: transparent;
  transform: translateY(-50%);
  overflow: hidden;
  cursor: text;
  transition:
    width 0.42s cubic-bezier(0.22, 1, 0.36, 1),
    padding 0.42s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.28s ease,
    background-color 0.28s ease,
    box-shadow 0.32s ease;
}

/* 未登录时右侧只有登录按钮，改为右对齐向左侧延展，避免超出顶栏右缘 */
.header-cell--user:has(.login-btn-inline) .header-search {
  right: 0;
  left: auto;
}

/* 悬停 / 聚焦：宽度流动延展 + 液态玻璃材质 */
.header-search-slot:hover .header-search,
.header-search-slot:focus-within .header-search {
  width: 220px;
  padding: 0 14px 0 32px;
  border-color: rgba(255, 255, 255, 0.72);
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.58) 0%, rgba(246, 241, 232, 0.34) 62%, rgba(255, 255, 255, 0.46) 100%),
    radial-gradient(140% 120% at 0% 0%, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0) 56%);
  background-size: 160% 160%;
  -webkit-backdrop-filter: blur(18px) saturate(180%);
  backdrop-filter: blur(18px) saturate(180%);
  animation: header-search-liquid 4.2s ease-in-out infinite alternate;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    inset 0 -1px 0 rgba(121, 99, 74, 0.08),
    0 12px 26px rgba(58, 47, 33, 0.13),
    0 0 0 1px rgba(139, 115, 85, 0.05);
}

@keyframes header-search-liquid {
  from {
    background-position: 0% 40%;
  }
  to {
    background-position: 100% 60%;
  }
}

/* 液态高光：延展瞬间一次柔和流光 */
.header-search::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 3;
  border-radius: inherit;
  background: linear-gradient(
    115deg,
    transparent 32%,
    rgba(255, 255, 255, 0.52) 48%,
    transparent 64%
  );
  opacity: 0;
  pointer-events: none;
}

.header-search-slot:hover .header-search::after {
  opacity: 1;
  animation: header-search-sheen 1.1s ease-out;
}

@keyframes header-search-sheen {
  from {
    transform: translateX(-120%);
  }
  to {
    transform: translateX(120%);
  }
}

.header-search__icon {
  position: absolute;
  left: 11px;
  z-index: 2;
  flex-shrink: 0;
  font-size: 15px;
  color: var(--ds-text-muted);
  pointer-events: none;
  transition: color 0.28s ease;
}

.header-search-slot:hover .header-search__icon,
.header-search-slot:focus-within .header-search__icon {
  color: var(--ds-accent-deep);
}

.header-search__input {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.4;
  color: var(--ds-text-primary);
  opacity: 0;
  transition: opacity 0.2s ease 0.08s;
}

.header-search-slot:hover .header-search__input,
.header-search-slot:focus-within .header-search__input {
  opacity: 1;
}

.header-search__input::placeholder {
  color: var(--ds-text-muted);
}

.header-search-toggle {
  display: none;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--ds-text-secondary);
  font-size: 17px;
  cursor: pointer;
  transition:
    background-color 0.2s ease-in-out,
    color 0.2s ease-in-out;
}

.header-search-toggle:hover {
  background: rgba(139, 115, 85, 0.08);
  color: var(--ds-accent-deep);
}

/* 搜索条展开时，右侧图标让出空间（成组淡出，玻璃条覆盖在其上） */
.header-social-entry,
.user-trigger-inline {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease,
    color 0.2s ease,
    background-color 0.2s ease;
}

.header-cell--user:has(.header-search-slot:hover) .header-social-entry,
.header-cell--user:has(.header-search-slot:focus-within) .header-social-entry,
.header-cell--user:has(.header-search-slot:hover) .user-trigger-inline,
.header-cell--user:has(.header-search-slot:focus-within) .user-trigger-inline {
  opacity: 0;
  transform: translateX(6px);
  pointer-events: none;
}

@media (max-width: 1023px) {
  .header-search-slot {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    display: none;
    width: auto;
    height: auto;
    flex: initial;
    margin: 0;
    padding: 8px 16px 12px;
    background: rgba(247, 246, 240, 0.97);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--ds-border-subtle);
    box-shadow: 0 12px 24px rgba(44, 40, 37, 0.06);
  }

  .header-search-slot.is-hidden {
    display: none;
  }

  .header-search-slot.is-open {
    display: flex;
  }

  .header-search,
  .header-search-slot:hover .header-search,
  .header-search-slot:focus-within .header-search {
    position: static;
    width: 100%;
    height: 40px;
    padding: 0 14px;
    border: 1px solid var(--ds-border-subtle);
    background: var(--ds-glass-bg);
    transform: none;
    box-shadow: none;
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    gap: 8px;
  }

  .header-search::after {
    display: none;
  }

  .header-search__icon {
    position: static;
    flex-shrink: 0;
  }

  .header-search__input {
    position: static;
    width: auto;
    height: auto;
    opacity: 1;
    padding: 0;
  }

  .header-search-toggle {
    display: inline-flex;
  }
}

.brand-link {
  display: inline-block;
  color: inherit;
}

.brand-link:hover {
  color: inherit;
}

.title-bar {
  display: flex;
  align-items: center;
  gap: 14px;
  transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
}

.brand-link:hover .title-bar {
  transform: translateX(1px);
}

.logo-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: var(--ds-radius-md);
  background: transparent;
  border: 1px solid transparent;
  overflow: hidden;
  transition:
    background-color 0.28s ease,
    border-color 0.28s ease;
}

.logo-wrap::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 50% 55%,
    rgba(139, 115, 85, 0.08) 0%,
    rgba(139, 115, 85, 0) 70%
  );
  opacity: 0;
  transition: opacity 0.28s ease;
  pointer-events: none;
}

.brand-link:hover .logo-wrap {
  background: rgba(255, 252, 247, 0.6);
  border-color: rgba(139, 115, 85, 0.12);
}

.brand-link:hover .logo-wrap::after {
  opacity: 1;
}

.brand-link:hover .brand-logo {
  transform: translateY(-1px);
}

.logo {
  height: 32px;
  width: 32px;
  object-fit: contain;
  position: relative;
  z-index: 1;
}

.brand-text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  line-height: 1.15;
  min-width: 0;
}

.title {
  display: inline-flex;
  align-items: baseline;
  gap: 7px;
  line-height: 1;
}

.title-zh {
  font-family:
    'PingFang SC',
    'HarmonyOS Sans SC',
    'Source Han Sans SC',
    'Noto Sans SC',
    'Microsoft YaHei',
    sans-serif;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.02em;
  background: linear-gradient(120deg, #3a2f21 0%, #6b513a 55%, #8b5a33 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.title-dot {
  color: var(--ds-accent-deep);
  font-weight: 700;
  font-size: 15px;
  opacity: 0.85;
  transform: translateY(-1px);
}

.title-en {
  font-family: 'DM Serif Display', 'Playfair Display', 'Source Serif Pro', Georgia, 'Times New Roman', serif;
  font-style: italic;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--ds-accent-deep);
  text-transform: uppercase;
  transform: translateY(-1px);
}

.tagline {
  margin-top: 6px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  line-height: 1;
  font-size: 10.5px;
  color: var(--ds-text-muted);
}

.tagline-en {
  font-family: 'DM Serif Display', 'Playfair Display', 'Source Serif Pro', Georgia, serif;
  font-style: italic;
  font-weight: 500;
  letter-spacing: 0.08em;
}

.tagline-sep {
  opacity: 0.5;
}

.tagline-zh {
  font-weight: 500;
  letter-spacing: 0.14em;
}

:deep(.top-menu.ant-menu-horizontal) {
  display: flex !important;
  justify-content: center;
  flex-wrap: nowrap !important;
  border-bottom: none !important;
  background: transparent;
  line-height: calc(var(--ds-header-height) - 2px);
  min-width: min-content;
}

:deep(.top-menu .ant-menu-item) {
  padding-inline: 8px;
  font-weight: 500;
  flex-shrink: 0;
}

:deep(.top-menu.ant-menu-horizontal:not(.ant-menu-overflow) .ant-menu-item) {
  white-space: nowrap;
}

:deep(.top-menu .ant-menu-item::after) {
  border-bottom-width: 2px !important;
}

/* 与菜单项同高、扁平，无描边卡片 */
.user-trigger-inline {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: calc(var(--ds-header-height) - 2px);
  padding: 0 10px 0 6px;
  margin: 0;
  border: none;
  border-radius: var(--ds-radius-sm);
  background: transparent;
  color: var(--ds-text-primary);
  font: inherit;
  cursor: pointer;
  transition:
    color 0.2s ease,
    background 0.2s ease;
}

.user-trigger-inline:hover {
  color: var(--ds-accent-deep);
  background: rgba(139, 115, 85, 0.08);
}

.user-trigger-inline:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: 2px;
}

.user-avatar {
  flex-shrink: 0;
}

.user-name {
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 500;
}

.user-caret {
  font-size: 10px;
  color: var(--ds-text-muted);
  opacity: 0.85;
}

.vip-badge {
  margin-left: 2px;
  vertical-align: middle;
}

.login-btn-inline {
  height: 34px;
  padding-inline: 18px;
  font-weight: 600;
  border-radius: var(--ds-radius-md);
}

:deep(.user-dropdown-menu) {
  min-width: 168px;
  border-radius: var(--ds-radius-md);
  box-shadow: var(--ds-shadow-md);
}

.user-dropdown-panel {
  position: relative;
  width: max-content;
  min-width: 186px;
  max-width: min(232px, 78vw);
  border-radius: var(--ds-radius-lg);
  border: 1px solid var(--ds-glass-border);
  background: var(--ds-glass-bg-strong);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  box-shadow: var(--ds-shadow-md);
  overflow: hidden;
}

.user-dropdown-panel > * {
  position: relative;
  z-index: 1;
}

.dropdown-profile {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px 8px;
  border-bottom: 1px solid var(--ds-border-subtle);
}

.dropdown-avatar {
  flex-shrink: 0;
}

.dropdown-meta {
  min-width: 0;
  max-width: 200px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dropdown-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dropdown-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--ds-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dropdown-vip {
  margin-left: 2px;
  vertical-align: middle;
}

.dropdown-stats {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 2px;
}
.dd-stat {
  background: transparent;
  border: none;
  padding: 0;
  display: flex;
  align-items: baseline;
  gap: 4px;
  cursor: pointer;
  color: var(--ds-text-muted);
  font-size: 12px;
  line-height: 1;
  transition: color 0.15s ease;
}
.dd-stat:hover {
  color: var(--ds-text-primary);
}
.dd-stat-num {
  font-size: 13px;
  font-weight: 700;
  color: var(--ds-text-primary);
}
.dd-stat-lb {
  font-size: 12px;
  color: inherit;
}
.dd-stat-divider {
  width: 1px;
  height: 10px;
  background: var(--ds-border-subtle);
}

.dropdown-actions {
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 174px;
  align-items: stretch;
}

.dropdown-action-btn {
  width: 100%;
  height: 34px;
  border: none;
  border-radius: var(--ds-radius-sm);
  background: transparent;
  color: var(--ds-text-primary);
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  padding: 0 8px;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  padding-left: 12px;
  cursor: pointer;
  transition:
    background 0.18s ease,
    color 0.18s ease;
}

.dropdown-action-btn:hover {
  background: rgba(139, 115, 85, 0.1);
  color: var(--ds-accent-deep);
}

.dropdown-action-btn--danger:hover {
  background: rgba(166, 93, 87, 0.12);
  color: #8b3b35;
}

/* 窄屏：只保留中文品牌与头像，避免品牌文案换行后与搜索/账号互相挤压 */
@media (max-width: 767px) {
  .header-row {
    column-gap: 10px;
  }

  .logo-wrap {
    width: 34px;
    height: 34px;
  }

  .title-zh {
    font-size: 18px;
  }

  .title-en,
  .title-dot,
  .tagline,
  .user-name {
    display: none;
  }

  .header-cell--user {
    gap: 2px;
  }
}
</style>
