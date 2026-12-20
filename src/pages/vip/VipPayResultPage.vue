<template>
  <div class="ds-page ds-page--narrow vip-result-page">
    <header class="ds-page-hero">
      <p class="ds-hero-eyebrow">支付结果</p>
      <h1 class="ds-page-title">{{ heading }}</h1>
      <p class="ds-page-lead">{{ lead }}</p>
    </header>

    <section class="result-card" aria-live="polite" :aria-busy="polling">
      <dl class="result-list">
        <div class="result-row">
          <dt>订单号</dt>
          <dd class="result-mono">{{ outTradeNo || '—' }}</dd>
        </div>
        <div class="result-row">
          <dt>套餐</dt>
          <dd>{{ status?.planName || '—' }}</dd>
        </div>
        <div class="result-row">
          <dt>金额</dt>
          <dd>{{ status?.totalYuan ? `¥${status.totalYuan}` : '—' }}</dd>
        </div>
        <div class="result-row">
          <dt>状态</dt>
          <dd>{{ statusLabel }}</dd>
        </div>
        <div v-if="expireText" class="result-row">
          <dt>会员有效期至</dt>
          <dd>{{ expireText }}</dd>
        </div>
      </dl>

      <p v-if="hint" class="result-hint">{{ hint }}</p>

      <div class="result-actions">
        <a-button @click="goVip">返回会员页</a-button>
        <a-button v-if="!orderMissing" :loading="polling" @click="startPolling">
          重新查询
        </a-button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getVipOrderStatusUsingGet } from '@/api/vipController.ts'
import { useLoginUserStore } from '@/stores/useLoginUserStore.ts'
import { VIP_ORDER_STORAGE_KEY } from '@/utils/vip.ts'

const route = useRoute()
const router = useRouter()
const loginUserStore = useLoginUserStore()

/** 上一次请求返回后再等 2 秒发下一次，总时长最多 30 秒 */
const POLL_INTERVAL_MS = 2000
const POLL_TIMEOUT_MS = 30000

const outTradeNo = ref('')
const status = ref<API.VipOrderStatusVO>()
const loading = ref(true)
const errorMessage = ref('')
const orderMissing = ref(false)
const polling = ref(false)
const timedOut = ref(false)
let disposed = false

const statusLabel = computed(() => {
  if (loading.value) return '查询中…'
  if (errorMessage.value) return '查询失败'
  if (!status.value) return '未知'
  if (status.value.status === 1) return '已开通'
  if (status.value.status === 2) return '已关闭'
  return '确认中'
})

const expireText = computed(() => formatDate(status.value?.vipExpireTime))

const heading = computed(() => {
  if (orderMissing.value) return '未找到订单'
  if (errorMessage.value) return '订单状态查询失败'
  if (loading.value) return '正在确认支付结果'
  if (status.value?.status === 1) return '会员已开通'
  if (status.value?.status === 2) return '订单已关闭'
  return '支付结果确认中'
})

const lead = computed(() => {
  if (orderMissing.value) return '当前标签页没有待确认的订单，请返回会员页重新选择套餐。'
  if (errorMessage.value) return '暂时无法获取订单状态，可稍后重新查询。'
  if (loading.value) return '请稍候，正在读取订单状态。'
  if (status.value?.status === 1) {
    return expireText.value ? `会员有效期至 ${expireText.value}。` : '会员已开通。'
  }
  if (status.value?.status === 2) return '该订单未完成支付，可以返回会员页重新购买。'
  return '如已完成付款，请稍候查看开通结果。'
})

const hint = computed(() => {
  if (orderMissing.value) return '如果刚完成支付，请回到会员页重新进入。'
  if (timedOut.value) return '支付结果确认中，如已付款请勿重复支付，稍后刷新本页。'
  if (errorMessage.value) return errorMessage.value
  if (status.value?.status === 0) {
    return '如已付款请勿重复支付，本页会自动刷新。'
  }
  return ''
})

/** 订单号优先取地址参数，其次取当前标签页 sessionStorage；取到后清理地址栏 */
function takeOutTradeNo() {
  const queryValue = route.query.out_trade_no
  const fromQuery =
    typeof queryValue === 'string' ? queryValue : Array.isArray(queryValue) ? queryValue[0] ?? '' : ''
  let fromStorage = ''
  try {
    fromStorage = sessionStorage.getItem(VIP_ORDER_STORAGE_KEY) || ''
  } catch {
    /* 隐私模式下读取失败时按没有订单处理 */
  }
  outTradeNo.value = fromQuery || fromStorage
  if (queryValue !== undefined) {
    window.history.replaceState(window.history.state, '', '/vip/pay/result')
  }
}

async function startPolling() {
  if (polling.value || orderMissing.value) {
    return
  }
  polling.value = true
  timedOut.value = false
  loading.value = true
  errorMessage.value = ''
  const deadline = Date.now() + POLL_TIMEOUT_MS
  let first = true
  try {
    while (!disposed && Date.now() < deadline) {
      const terminal = await fetchStatusOnce()
      if (first) {
        loading.value = false
        first = false
      }
      if (terminal || disposed) {
        break
      }
      const remain = deadline - Date.now()
      if (remain <= 0) {
        break
      }
      await delay(Math.min(POLL_INTERVAL_MS, remain))
    }
    if (!disposed && status.value?.status === 0) {
      timedOut.value = true
    }
  } finally {
    loading.value = false
    polling.value = false
  }
}

/**
 * 查询一次。返回 true 表示不用再轮询（已开通、已关闭、订单不存在或未登录）。
 */
async function fetchStatusOnce(): Promise<boolean> {
  try {
    const res = await getVipOrderStatusUsingGet({ outTradeNo: outTradeNo.value })
    if (res.data.code === 0 && res.data.data) {
      status.value = res.data.data
      errorMessage.value = ''
      if (res.data.data.status === 1) {
        // 开通成功：先用订单返回的到期时间即时更新登录用户，导航栏 VIP 徽章立刻出现；
        // 再异步拉取完整用户信息兜底（头像、角色等）
        const grantedExpire = res.data.data.vipExpireTime
        if (grantedExpire) {
          loginUserStore.setLoginUser({
            ...loginUserStore.loginUser,
            userRole: 'vip',
            vipExpireTime: grantedExpire,
          })
        }
        void loginUserStore.fetchLoginUser()
        return true
      }
      return res.data.data.status === 2
    }
    if (res.data.code === 40100) {
      // request.ts 已跳转登录页
      return true
    }
    if (res.data.code === 40400) {
      errorMessage.value = res.data.message || '订单不存在'
      return true
    }
    errorMessage.value = res.data.message || '订单状态查询失败'
    return false
  } catch {
    errorMessage.value = '订单状态查询失败，请稍后重试'
    return false
  }
}

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function formatDate(value?: string | number | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Shanghai',
  }).format(date)
}

function goVip() {
  router.push('/vip')
}

onMounted(() => {
  takeOutTradeNo()
  if (!outTradeNo.value) {
    orderMissing.value = true
    loading.value = false
    return
  }
  startPolling()
})

onBeforeUnmount(() => {
  disposed = true
})
</script>

<style scoped>
.vip-result-page {
  padding-bottom: 48px;
}

.result-card {
  max-width: 640px;
  margin: 0 auto;
  padding: 24px;
  border: 1px solid var(--ds-border-subtle);
  border-radius: var(--ds-radius-sm);
  background: rgba(255, 255, 255, 0.42);
}

.result-list {
  margin: 0;
  padding: 0;
}

.result-row {
  display: flex;
  align-items: baseline;
  gap: 16px;
  padding: 10px 0;
  border-bottom: 1px solid var(--ds-border-subtle);
}

.result-row:last-child {
  border-bottom: none;
}

.result-row dt {
  flex-shrink: 0;
  width: 96px;
  font-size: 13px;
  color: var(--ds-text-muted);
}

.result-row dd {
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
  color: var(--ds-text-primary);
  word-break: break-all;
}

.result-mono {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}

.result-hint {
  margin: 18px 0 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--ds-text-secondary);
}

.result-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 22px;
}

.result-actions :deep(.ant-btn) {
  border-radius: var(--ds-radius-sm);
}
</style>
