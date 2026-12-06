/**
 * 补齐 openapi 生成器漏掉的接口类型。
 *
 * 为什么需要这个文件：
 * `src/api/typings.d.ts` 由 `npm run openapi` 从后端 Swagger 生成，但生成时
 * 后端「忘记密码 / 修改密码」这批接口的 DTO 未被 Swagger 收录，导致
 * `src/api/userController.ts` 引用了三个不存在的类型。
 *
 * 这里通过 namespace 声明合并补上，不改动任何生成文件，重新生成也不会被覆盖。
 * 字段以后端 DTO 为准：
 *   com.xcw.picturebackend.model.dto.user.ChangePasswordRequest
 *   com.xcw.picturebackend.model.dto.user.PasswordResetRequest
 *   com.xcw.picturebackend.model.dto.user.PasswordResetExecuteRequest
 *
 * 注意：typings.d.ts 里用的是 `type X = {...}` 类型别名，无法跨文件合并，
 * 所以这里只能「新增类型」，不能给已有类型加字段。
 */
declare namespace API {
  /** POST /api/user/password/change */
  type ChangePasswordRequest = {
    oldPassword?: string
    newPassword?: string
    checkPassword?: string
  }

  /** POST /api/user/password/reset-request */
  type PasswordResetRequest = {
    userAccount?: string
    captchaId?: string
    captchaCode?: string
  }

  /** POST /api/user/password/reset */
  type PasswordResetExecuteRequest = {
    token?: string
    newPassword?: string
    checkPassword?: string
  }
}
