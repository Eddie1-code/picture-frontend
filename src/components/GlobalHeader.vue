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
        <!-- 首页 Hero 在视口内时不显示顶栏搜索，避免与 Hero 大搜索框重复 -->
        <template v-if="showHeaderSearch">
          <div class="header-search-slot" :class="{ 'is-open': mobileSearchOpen }">
            <form class="header-search" role="search" @submit.prevent="submitSearch">
              <SearchOutlined class="header-search__icon" />
              <input
                v-model="headerSearchText"
                class="header-search__input"
                type="search"
                placeholder="搜索图片…"
                aria-label="搜索图片"
                @keydown.esc="mobileSearchOpen = false"
              />
            </form>
          </div>
          <button
            type="button"
            class="header-search-toggle"
            :aria-expanded="mobileSearchOpen"
            aria-label="搜索图片"
            @click="mobileSearchOpen = !mobileSearchOpen"
          >
            <SearchOutlined />
          </button>
        </template>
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

function submitSearch() {
  const text = headerSearchText.value.trim()
  mobileSearchOpen.value = false
  // 图库列表即首页信息流；带 query 进入时 HomePage 会自动按关键词筛选
  router.push({ path: '/', query: text ? { searchText: text } : {} })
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
  grid-template-columns: minmax(0, max-content) minmax(0, 1fr) auto;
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

/* ---- 顶栏全局搜索：紧凑输入框常驻，窄屏收进图标面板 ---- */
.header-search-slot {
  display: flex;
  align-items: center;
  min-width: 0;
  margin-right: 4px;
}

.header-search {
  display: flex;
  align-items: center;
  gap: 6px;
  width: clamp(150px, 15vw, 210px);
  height: 34px;
  padding: 0 12px;
  border: 1px solid var(--ds-border-subtle);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.55);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  transition:
    border-color 0.2s ease-in-out,
    background-color 0.2s ease-in-out,
    box-shadow 0.2s ease-in-out;
}

.header-search:focus-within {
  border-color: var(--ds-accent);
  background: var(--ds-glass-bg-strong);
  box-shadow: 0 0 0 3px var(--ds-accent-soft);
}

.header-search__icon {
  flex-shrink: 0;
  font-size: 14px;
  color: var(--ds-text-muted);
}

.header-search__input {
  flex: 1 1 auto;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.4;
  color: var(--ds-text-primary);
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

@media (max-width: 1023px) {
  .header-search-slot {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    display: none;
    margin: 0;
    padding: 8px 16px 12px;
    background: rgba(247, 246, 240, 0.97);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--ds-border-subtle);
    box-shadow: 0 12px 24px rgba(44, 40, 37, 0.06);
  }

  .header-search-slot.is-open {
    display: flex;
  }

  .header-search {
    width: 100%;
    height: 40px;
    background: var(--ds-glass-bg);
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
