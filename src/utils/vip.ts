/**
 * 会员有效期判断，规则与后端 VipMembershipService.isVipActive 一致：
 * 角色是 vip 且到期时间晚于当前时间才算有效会员（刚好到期算过期）；
 * 管理员返回 false，徽章按管理员显示。
 */

/** 会员角色值，与后端 UserRoleEnum.VIP 一致 */
const VIP_ROLE = 'vip'

/** 当前标签页待处理订单号（收银台在当前标签页打开，回跳后仍需保持登录） */
export const VIP_ORDER_STORAGE_KEY = 'vip_pending_out_trade_no'

/** 判断有效会员只需要这两个字段，LoginUserVO、UserVO 都满足 */
export interface VipStatusLike {
  userRole?: string
  /** 后端 Date 默认序列化为 ISO 8601 字符串，也兼容毫秒时间戳 */
  vipExpireTime?: string | number | null
}

/**
 * 把到期时间解析为毫秒时间戳，无法解析时返回 NaN。
 * 支持毫秒时间戳（数字或纯数字字符串）、ISO 8601 字符串、"yyyy-MM-dd HH:mm:ss"（按本地时区）。
 */
function parseExpireTime(value: string | number): number {
  if (typeof value === 'number') {
    return value
  }
  const text = value.trim()
  if (/^\d+$/.test(text)) {
    return Number(text)
  }
  // "yyyy-MM-dd HH:mm:ss" 不在 ES 规定的日期格式里，换成 T 分隔后按本地时间解析
  return new Date(text.replace(/^(\d{4}-\d{2}-\d{2}) (?=\d)/, '$1T')).getTime()
}

/**
 * 是否为有效会员
 * @param user 登录用户或用户主页数据
 * @param now 当前时间，默认取当前时刻；测试时可传固定值
 */
export function isVipActive(user?: VipStatusLike | null, now: Date | number = Date.now()): boolean {
  if (!user || user.userRole !== VIP_ROLE) {
    return false
  }
  const { vipExpireTime } = user
  if (vipExpireTime === undefined || vipExpireTime === null || vipExpireTime === '') {
    return false
  }
  const expireAt = parseExpireTime(vipExpireTime)
  const nowMs = typeof now === 'number' ? now : now.getTime()
  return Number.isFinite(expireAt) && expireAt > nowMs
}
