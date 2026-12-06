import 'axios'

/**
 * openapi 生成的上传类接口会带 `requestType: 'form'`，这是 umi-request 时代的
 * 选项。本项目的 `src/request.ts` 已换成 axios，该选项在运行时被忽略
 * （FormData 会自行设置 Content-Type），但类型上会报
 * TS2353 "'requestType' does not exist in type 'AxiosRequestConfig'"。
 *
 * 这里扩展 axios 的配置类型来兼容生成代码，而不是去手改 src/api/ 下的生成文件
 * —— 手改会在下次 `npm run openapi` 时被覆盖。
 */
declare module 'axios' {
  interface AxiosRequestConfig {
    /** 仅为兼容 openapi 生成代码保留；axios 运行时不消费该字段 */
    requestType?: 'json' | 'form'
  }
}
