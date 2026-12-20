<template>
  <div id="vipPlansPage" class="ds-page ds-page--narrow">
    <header class="ds-page-hero">
      <p class="ds-hero-eyebrow">会员</p>
      <h1 class="ds-page-title">栖图会员</h1>
      <p class="ds-page-lead">
        更高的公共图库上传额度与专属标识。开通时长按套餐天数叠加，已生效的时间不会作废。
      </p>
    </header>

    <p
      v-if="notice"
      class="vip-banner"
      :class="{ 'vip-banner--muted': !planList?.payEnabled }"
      role="status"
    >
      {{ notice }}
    </p>

    <div v-if="loading" class="vip-placeholder" aria-live="polite">正在加载套餐…</div>
    <div v-else-if="errorMessage" class="vip-placeholder" role="alert">
      <p class="placeholder-text">{{ errorMessage }}</p>
      <a-button size="small" @click="fetchPlans">重新加载</a-button>
    </div>

    <template v-else>
      <section class="vip-status" aria-live="polite" aria-labelledby="vipStatusTitle">
        <h2 id="vipStatusTitle" class="section-heading">当前状态</h2>
        <p v-if="!isLoggedIn" class="status-line">登录后可查看会员状态。</p>
        <p v-else-if="isAdmin" class="status-line">管理员账号，享受全部权益。</p>
        <p v-else-if="isActiveVip" class="status-line">
          会员有效，有效期至 <strong>{{ expireText }}</strong>。
        </p>
        <p v-else-if="expireText" class="status-line">会员已于 {{ expireText }} 到期。</p>
        <p v-else class="status-line">尚未开通会员。</p>
      </section>

      <section class="vip-plans" aria-labelledby="vipPlansTitle">
        <h2 id="vipPlansTitle" class="section-heading section-heading--center">可选套餐</h2>
        <ul class="plan-grid">
          <li v-for="plan in plans" :key="plan.id" class="plan-card">
            <header class="plan-head">
              <h3 class="plan-name">{{ plan.name }}</h3>
              <p class="plan-price" :aria-label="`价格 ${plan.price} 元`">
                <span aria-hidden="true">¥{{ plan.price }}</span>
              </p>
              <p class="plan-days">有效期 {{ plan.durationDays }} 天</p>
            </header>
            <ul class="benefit-list">
              <li v-for="benefit in plan.benefits" :key="benefit">{{ benefit }}</li>
            </ul>
            <a-button
              type="primary"
              block
              class="plan-buy"
              :disabled="!planList?.payEnabled"
              :loading="purchasingPlanId === plan.id"
              @click="buy(plan)"
            >
              {{ planList?.payEnabled ? '立即开通' : '暂未开放' }}
            </a-button>
          </li>
        </ul>
      </section>

      <p class="fine-print">
        会员权益在支付成功后立即生效，套餐时长在原有有效期基础上叠加。
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import { createVipOrderUsingPost, getVipPlanListUsingGet } from '@/api/vipController.ts'
import { useLoginUserStore } from '@/stores/useLoginUserStore.ts'
import { submitAlipayForm } from '@/utils/alipayForm.ts'
import { isVipActive, VIP_ORDER_STORAGE_KEY } from '@/utils/vip.ts'

const loginUserStore = useLoginUserStore()
const router = useRouter()

const loading = ref(true)
const errorMessage = ref('')
const planList = ref<API.VipPlanListVO>()
const purchasingPlanId = ref('')

const plans = computed(() => planList.value?.plans ?? [])

/** 沙箱或未开放时的提示；生产环境不显示横幅 */
const notice = computed(() => {
  const data = planList.value
  if (!data) return ''
  if (!data.payEnabled) return '会员购买暂未开放。'
  if (data.sandbox) return '当前为支付宝沙箱联调环境，仅可用沙箱买家账号付款，不产生真实交易。'
  return ''
})

const loginUser = computed(() => loginUserStore.loginUser)
const isLoggedIn = computed(() => Boolean(loginUser.value.id))
const isAdmin = computed(() => loginUser.value.userRole === 'admin')
const isActiveVip = computed(() => isVipActive(loginUser.value))
const expireText = computed(() => formatDate(loginUser.value.vipExpireTime))

async function fetchPlans() {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await getVipPlanListUsingGet()
    if (res.data.code === 0 && res.data.data) {
      planList.value = res.data.data
    } else {
      errorMessage.value = res.data.message || '套餐加载失败'
    }
  } catch {
    errorMessage.value = '套餐加载失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

/**
 * 购买：未登录先去登录页，登录后回到 /vip；
 * 下单成功后把订单号记入当前标签页的 sessionStorage，再提交收银台表单。
 */
async function buy(plan: API.VipPlanVO) {
  if (!plan.id || purchasingPlanId.value) {
    return
  }
  if (!isLoggedIn.value) {
    router.push({ path: '/user/login', query: { redirect: '/vip' } })
    return
  }

  purchasingPlanId.value = plan.id
  try {
    const res = await createVipOrderUsingPost(
      { planId: plan.id, payScene: 1 },
      { timeout: 20000 }
    )
    const data = res.data.data
    if (res.data.code !== 0 || !data) {
      message.error(res.data.message || '下单失败，请稍后重试')
      return
    }
    if (data.outTradeNo) {
      try {
        sessionStorage.setItem(VIP_ORDER_STORAGE_KEY, data.outTradeNo)
      } catch {
        /* 隐私模式下写入失败不影响支付 */
      }
    }
    if (data.alreadyPaid) {
      router.push({ path: '/vip/pay/result', query: { out_trade_no: data.outTradeNo } })
      return
    }
    if (!data.payForm) {
      message.error('未获取到支付表单，请稍后重试')
      return
    }
    try {
      submitAlipayForm(data.payForm)
    } catch {
      message.error('支付表单校验失败，请稍后重试')
    }
  } catch {
    message.error('下单失败，请稍后重试')
  } finally {
    purchasingPlanId.value = ''
  }
}

/** 按北京时间展示到期日期；无法解析时返回空字符串 */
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

onMounted(() => {
  fetchPlans()
  // 从支付结果页返回时同步一次登录用户，保证徽章与到期时间不是陈旧值
  if (loginUserStore.loginUser?.id) {
    void loginUserStore.fetchLoginUser()
  }
})
</script>

<style scoped>
#vipPlansPage {
  padding-bottom: 48px;
}

.vip-banner {
  margin: 0 0 24px;
  padding: 12px 16px;
  border: 1px solid var(--ds-border-strong);
  border-radius: var(--ds-radius-sm);
  background: rgba(255, 255, 255, 0.42);
  font-size: 13px;
  line-height: 1.6;
  color: var(--ds-text-secondary);
}

.vip-banner--muted {
  color: var(--ds-text-muted);
}

.vip-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 64px 16px;
  border: 1px solid var(--ds-border-subtle);
  border-radius: var(--ds-radius-sm);
  background: rgba(255, 255, 255, 0.32);
  font-size: 14px;
  color: var(--ds-text-muted);
}

.placeholder-text {
  margin: 0;
}

.section-heading {
  margin: 0 0 12px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ds-text-muted);
}

.section-heading--center {
  text-align: center;
}

.vip-status {
  padding: 18px 20px;
  margin-bottom: 32px;
  border: 1px solid var(--ds-border-subtle);
  border-radius: var(--ds-radius-sm);
  background: rgba(255, 255, 255, 0.38);
}

.status-line {
  margin: 0;
  font-size: 15px;
  line-height: 1.6;
  color: var(--ds-text-secondary);
}

.status-line strong {
  font-weight: 600;
  color: var(--ds-text-primary);
}

.plan-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.plan-card {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 24px 22px;
  border: 1px solid var(--ds-border-subtle);
  border-radius: var(--ds-radius-sm);
  background: rgba(255, 255, 255, 0.42);
  transition:
    border-color 0.2s ease,
    transform 0.2s ease;
}

.plan-card:hover {
  border-color: var(--ds-border-strong);
  transform: translateY(-2px);
}

.plan-head {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.plan-name {
  margin: 0;
  font-family: var(--ds-font-display);
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--ds-text-primary);
}

.plan-price {
  margin: 0;
  font-family: var(--ds-font-display);
  font-size: 2rem;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--ds-accent-deep);
  font-variant-numeric: tabular-nums;
}

.plan-days {
  margin: 0;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: var(--ds-text-muted);
}

.benefit-list {
  margin: 0;
  padding: 16px 0 0;
  list-style: none;
  border-top: 1px solid var(--ds-border-subtle);
}

.benefit-list li {
  position: relative;
  padding-left: 14px;
  margin-bottom: 8px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--ds-text-secondary);
}

.benefit-list li:last-child {
  margin-bottom: 0;
}

.benefit-list li::before {
  content: '·';
  position: absolute;
  left: 0;
  font-weight: 700;
  color: var(--ds-accent);
}

.plan-buy {
  margin-top: auto;
  height: 40px;
  font-weight: 600;
  border-radius: var(--ds-radius-sm);
}

.fine-print {
  margin: 28px 4px 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--ds-text-muted);
}

@media (max-width: 560px) {
  .plan-grid {
    grid-template-columns: 1fr;
  }
}
</style>
