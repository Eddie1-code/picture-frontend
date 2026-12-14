<template>
  <a-config-provider :locale="appLocale" :theme="antdTheme">
    <div id="app">
      <BasicLayout />
    </div>
  </a-config-provider>
</template>

<script setup lang="ts">
import BasicLayout from '@/layouts/BasicLayout.vue'
import type { ThemeConfig } from 'ant-design-vue/es/config-provider/context'

import { useLoginUserStore } from '@/stores/useLoginUserStore.ts'
const loginUserStore = useLoginUserStore()
loginUserStore.fetchLoginUser()
import zhCN from 'ant-design-vue/es/locale/zh_CN' // 引入 ant-design-vue 的中文语言包
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn' // 引入 dayjs 的中文语言包

// 设置 dayjs 默认语言为中文
dayjs.locale('zh-cn')

const appLocale = zhCN

/** 暖米色表面 + 暖黑行动色 + 古铜点缀，与 design-system.css 同步 */
const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: '#17130f',
    colorPrimaryHover: '#2c2825',
    colorPrimaryActive: '#0f0c09',
    colorTextLightSolid: '#fbfaf7',
    colorInfo: '#8b7355',
    colorLink: '#6d5a43',
    colorLinkHover: '#8b7355',
    colorLinkActive: '#6d5a43',
    colorSuccess: '#5c7a5e',
    colorWarning: '#b8860b',
    colorError: '#a65d57',
    colorErrorHover: '#b76b64',
    borderRadius: 10,
    controlOutline: 'rgba(139, 115, 85, 0.18)',
    fontFamily:
      '"Plus Jakarta Sans", "PingFang SC", "Microsoft YaHei", ui-sans-serif, system-ui, sans-serif',
    colorBgLayout: '#f7f6f0',
    colorBgContainer: '#fbfaf7',
    colorText: '#2c2825',
    colorTextSecondary: '#6b6560',
    colorBorder: 'rgba(44, 40, 37, 0.12)',
    colorSplit: 'rgba(44, 40, 37, 0.07)',
    boxShadowSecondary: '0 10px 32px rgba(44, 40, 37, 0.09)',
  },
  // ant-design-vue 把 components 的值类型收窄为
  // `Partial<ComponentToken> & Partial<AliasToken>`，未收录各组件私有 token
  // （Layout.headerBg / Menu.itemSelectedBg / Tabs.inkBarColor / Button.primaryShadow），
  // 但这些 token 在运行时是有效的。这里用断言绕过该类型缺口，而不是删掉它们。
  components: {
    Layout: {
      headerBg: 'rgba(247, 246, 240, 0.88)',
      bodyBg: 'transparent',
      footerBg: 'transparent',
    },
    Menu: {
      /* 侧栏选中态改用「主题色图标 + 左侧竖线」，去掉灰底方块 */
      itemSelectedBg: 'transparent',
      itemHoverBg: 'rgba(44, 40, 37, 0.04)',
      horizontalItemSelectedColor: '#6d5a43',
    },
    Card: {
      paddingLG: 16,
    },
    Tabs: {
      inkBarColor: '#17130f',
      itemSelectedColor: '#17130f',
      itemColor: '#8c8880',
    },
    Button: {
      borderRadius: 999,
      borderRadiusSM: 999,
      borderRadiusLG: 999,
    },
    Table: {
      rowHoverBg: 'rgba(241, 239, 232, 0.9)',
      rowSelectedBg: 'rgba(139, 115, 85, 0.1)',
      rowSelectedHoverBg: 'rgba(139, 115, 85, 0.14)',
    },
    Steps: {
      colorPrimary: '#8b7355',
    },
  } as ThemeConfig['components'],
}
</script>

<style scoped>
</style>
