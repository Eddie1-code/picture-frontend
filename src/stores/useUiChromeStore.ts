import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * 全局界面框架状态
 *
 * 首页 Hero 与图库列表共用同一个路由（/）：
 * - Hero 大搜索框仍在视口内时，顶栏隐藏搜索，只保留这一个搜索入口；
 * - Hero 大搜索框滚出顶栏后（或切到其他页面），顶栏显示搜索。
 * 两个条件互斥，保证同一时间只出现一个搜索入口。
 */
export const useUiChromeStore = defineStore('uiChrome', () => {
  const homeHeaderSearchVisible = ref(false)

  function setHomeHeaderSearchVisible(value: boolean) {
    homeHeaderSearchVisible.value = value
  }

  function resetHomeHeaderSearchVisible() {
    homeHeaderSearchVisible.value = false
  }

  return {
    homeHeaderSearchVisible,
    setHomeHeaderSearchVisible,
    resetHomeHeaderSearchVisible,
  }
})
