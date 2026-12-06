import type { App, DefineComponent } from 'vue'

/**
 * vue-cropper 的类型桩。
 *
 * 为什么需要它：
 * vue-cropper@1.1.4 的 `typings` 指向 `lib/typings/index.d.ts`，而该文件
 * `import { globalCropper } from '../index'`，把包内的 **TS 源码** `lib/index.ts`
 * 拉进我们的编译程序；`lib/index.ts` 又 `import './vue-cropper.vue'`。
 * 包自带的 `shims-vue.d.ts` 不在我们的 program 里，于是报
 * TS7016「Could not find a declaration file for module './vue-cropper.vue'」。
 *
 * 可选的另一条路是在 env.d.ts 里加全局 `declare module '*.vue'` 兜底，但那会让
 * vue-tsc 对项目内所有 SFC 也退化成 `DefineComponent<{},{},any>`，等于关掉全站
 * 组件 props 检查 —— 代价太大。
 *
 * 所以改为在 tsconfig.app.json 里用 paths 把 `vue-cropper` 指向本文件，
 * 让 TS 不再进入包内源码。注意这只影响类型解析：
 * 运行时由 vite.config.ts 的 resolve.alias 与 node 解析负责（Vite 不读 tsconfig
 * paths，项目也没装 vite-tsconfig-paths），因此不影响打包与运行。
 *
 * 组件实例在业务代码里是通过无类型的 `ref()` 持有的（`cropperRef.value.getCropBlob(...)`
 * 等），本桩不对实例方法做精确声明。
 */

/** 裁剪组件，模板中以全局组件 `<vue-cropper>` 使用 */
export declare const VueCropper: DefineComponent<Record<string, unknown>>

declare const globalCropper: {
  version: string
  install: (app: App) => void
  VueCropper: typeof VueCropper
}

export default globalCropper
