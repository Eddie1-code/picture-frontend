<template>
  <a-button
    type="default"
    :size="size"
    :loading="loading"
    :class="['follow-btn', { 'is-followed': inner, 'is-mutual': isMutual }]"
    @click.stop="onClick"
  >
    <template v-if="!loading">
      <template v-if="isMutual && inner">互相关注</template>
      <template v-else-if="inner">已关注</template>
      <template v-else>+ 关注</template>
    </template>
  </a-button>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { toggleFollowUsingPost } from '@/api/social.ts'
import { useLoginUserStore } from '@/stores/useLoginUserStore.ts'

const props = defineProps<{
  targetUserId: number | string
  modelValue?: boolean
  isMutual?: boolean
  size?: 'small' | 'middle' | 'large'
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'change', v: boolean): void
}>()

const loginUserStore = useLoginUserStore()
const inner = ref<boolean>(!!props.modelValue)
const loading = ref(false)

watch(() => props.modelValue, (v) => {
  inner.value = !!v
})

async function onClick() {
  const me = loginUserStore.loginUser?.id
  if (!me) {
    message.warning('请先登录')
    return
  }
  if (String(me) === String(props.targetUserId)) return
  const next = !inner.value
  loading.value = true
  try {
    const res = await toggleFollowUsingPost({
      // 统一按字符串传递，避免 19 位 Long 在 Number 中精度丢失
      targetUserId: String(props.targetUserId) as unknown as number,
      follow: next,
    })
    if (res.data.code === 0) {
      inner.value = !!res.data.data
      emit('update:modelValue', inner.value)
      emit('change', inner.value)
      message.success(inner.value ? '关注成功' : '已取消关注')
    } else {
      message.error(res.data.message || '操作失败')
    }
  } catch (e: any) {
    message.error('操作失败：' + (e?.message ?? '未知错误'))
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.follow-btn {
  border-radius: 999px;
  padding-inline: 18px;
  font-weight: 600;
  transition: all 0.18s ease;
}

/* 未关注：极简线框，悬停反转为暖黑底白字 */
.follow-btn:not(.is-followed) {
  background: transparent;
  border: 1px solid #d9d4cc;
  color: #6b6560;
  box-shadow: none;
}

.follow-btn:not(.is-followed):hover,
.follow-btn:not(.is-followed):focus-visible {
  background: var(--ds-action);
  border-color: var(--ds-action);
  color: var(--ds-action-text);
  box-shadow: none;
}
.follow-btn.is-followed {
  background: rgba(139, 115, 85, 0.08);
  border-color: transparent;
  color: var(--ds-text-secondary);
}
.follow-btn.is-followed:hover {
  background: rgba(166, 93, 87, 0.12);
  color: #8b3b35;
  border-color: transparent;
}
</style>
