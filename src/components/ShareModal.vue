<template>
  <div>
    <a-modal v-model:visible="visible" :title="title" :footer="false" @cancel="closeModal">
      <h4>复制分享链接</h4>
      <a-typography-link copyable>
        {{ link }}
      </a-typography-link>
      <div style="margin-bottom: 16px" />
      <h4>手机扫码查看</h4>
      <a-qrcode :value="link" />
    </a-modal>
  </div>
</template>

<script setup lang="ts">
// defineProps / withDefaults / defineExpose 是编译期宏，不能从 'vue' 里 import，
// 否则 vue-tsc 会把它们当成普通运行时函数，withDefaults 的「把 props 变为可选」
// 这一类型推导就会失效，导致父组件被要求必须传每个 prop。
import { ref } from 'vue'

interface Props {
  // 两者都由 withDefaults 提供默认值，对调用方来说是可选的；
  // 组件内部经 withDefaults 处理后仍是必有值的 string
  title?: string
  link?: string
}

/**
 * 给组件指定初始值
 * 注意：link 的默认值原先是一处教程残留的第三方地址，会在调用方未传 link 时
 * 把用户导向站外，这里改为空串，由调用方负责传入。
 */
const props = withDefaults(defineProps<Props>(), {
  title: '分享图片',
  link: '',
})

// 是否可见
const visible = ref(false)

// 打开弹窗
const openModal = () => {
  visible.value = true
}

// 关闭弹窗
const closeModal = () => {
  visible.value = false
}

// 暴露函数给父组件
defineExpose({
  openModal,
})
</script>
