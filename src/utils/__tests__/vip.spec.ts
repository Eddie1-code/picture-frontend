import { describe, expect, it } from 'vitest'

import { isVipActive } from '@/utils/vip.ts'

/** 固定的"当前时间"，与后端 VipMembershipServiceTest 一致 */
const NOW = new Date('2026-10-13T08:00:00.000Z')
const ONE_DAY = 24 * 60 * 60 * 1000

describe('isVipActive', () => {
  it('没有到期时间：不算有效会员', () => {
    expect(isVipActive({ userRole: 'vip' }, NOW)).toBe(false)
    expect(isVipActive({ userRole: 'vip', vipExpireTime: null }, NOW)).toBe(false)
    expect(isVipActive({ userRole: 'vip', vipExpireTime: '' }, NOW)).toBe(false)
  })

  it('刚好到期：算过期', () => {
    // 后端 Jackson 默认输出的格式
    expect(isVipActive({ userRole: 'vip', vipExpireTime: '2026-10-13T08:00:00.000+00:00' }, NOW)).toBe(
      false,
    )
    expect(isVipActive({ userRole: 'vip', vipExpireTime: NOW.getTime() }, NOW)).toBe(false)
  })

  it('未来到期：有效会员，字符串和时间戳都能识别', () => {
    expect(isVipActive({ userRole: 'vip', vipExpireTime: '2026-10-13T08:00:01.000+00:00' }, NOW)).toBe(
      true,
    )
    expect(isVipActive({ userRole: 'vip', vipExpireTime: NOW.getTime() + 1000 }, NOW)).toBe(true)
    expect(isVipActive({ userRole: 'vip', vipExpireTime: String(NOW.getTime() + 1000) }, NOW)).toBe(
      true,
    )
    // "yyyy-MM-dd HH:mm:ss" 按本地时区解析，与本地时间的 now 比较，结果不受运行环境时区影响
    const localNow = new Date(2026, 9, 13, 16, 0, 0)
    expect(isVipActive({ userRole: 'vip', vipExpireTime: '2026-10-13 16:00:01' }, localNow)).toBe(true)
    expect(isVipActive({ userRole: 'vip', vipExpireTime: '2026-10-13 16:00:00' }, localNow)).toBe(false)
  })

  it('管理员：即使带着未来的到期时间也不算会员', () => {
    expect(isVipActive({ userRole: 'admin', vipExpireTime: NOW.getTime() + ONE_DAY }, NOW)).toBe(false)
  })

  it('已过期、普通用户、空值、无法解析的时间：都不算有效会员', () => {
    expect(isVipActive({ userRole: 'vip', vipExpireTime: '2026-10-13T07:59:59.000+00:00' }, NOW)).toBe(
      false,
    )
    expect(isVipActive({ userRole: 'user', vipExpireTime: NOW.getTime() + ONE_DAY }, NOW)).toBe(false)
    expect(isVipActive(null, NOW)).toBe(false)
    expect(isVipActive(undefined, NOW)).toBe(false)
    expect(isVipActive({ userRole: 'vip', vipExpireTime: 'not-a-date' }, NOW)).toBe(false)
  })

  it('不传 now 时按当前时刻判断', () => {
    expect(isVipActive({ userRole: 'vip', vipExpireTime: Date.now() + ONE_DAY })).toBe(true)
    expect(isVipActive({ userRole: 'vip', vipExpireTime: Date.now() - ONE_DAY })).toBe(false)
  })
})
