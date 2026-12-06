import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// 单元测试专用配置：只带 vue 插件和 @ 别名，不合并 vite.config.ts（devtools 等开发期插件不进测试）
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    // 与 tsconfig.vitest.json 的 include 保持一致，保证每个测试文件都参与 type-check
    include: ['src/**/__tests__/*.{test,spec}.ts'],
    root: fileURLToPath(new URL('./', import.meta.url)),
  },
})
