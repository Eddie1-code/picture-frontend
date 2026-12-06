import type { LocationQueryValue } from 'vue-router'

/**
 * 实体 ID 的类型桥接工具。
 *
 * 背景（很重要，改动前请先读）：
 * 后端 `JsonConfig` 全局注册了 `ToStringSerializer`，把所有 `Long`（含全部
 * 雪花 ID）序列化成 JSON **字符串**，注释写明是为了「解决丢失精度问题」——
 * 雪花 ID 超过 `Number.MAX_SAFE_INTEGER`（2^53-1），用 number 承载会被截断。
 *
 * 但 `src/api/typings.d.ts` 由 Swagger 生成，Long 被描述为 `integer/int64`，
 * 落到 TS 就是 `number`。于是「声明的类型」和「运行时的真实类型」不一致，
 * 前端代码里到处是 `string | number`。
 *
 * 所以：
 * - **绝对不要**用 `Number(id)` 去消除类型报错，那会把后端刻意避开的精度 bug
 *   重新引入，且只在 ID 大于 2^53 时才暴露（本地小 ID 测不出来）。
 * - 统一用这里的 `asApiId()` 做「类型桥接」：只改类型，不动运行时值。
 */

/** 实体 ID 在运行时的真实类型 */
export type EntityId = string | number

/**
 * 把 ID 桥接成 openapi 生成类型所声明的 `number`。
 *
 * 仅做类型转换，**不做数值转换**，运行时原值透传（通常是字符串）。
 * 空值（undefined / null / 空串）归一成 `undefined`。
 */
export function asApiId(value: EntityId): number
export function asApiId(value: EntityId | undefined | null): number | undefined
export function asApiId(value: EntityId | undefined | null): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined
  }
  return value as unknown as number
}

/**
 * 从路由 query 里取单个 ID。
 *
 * `route.query.x` 的类型是 `LocationQueryValue | LocationQueryValue[]`
 * （即 `string | null | (string | null)[]`）。数组时取第一个非空项。
 */
export function queryToId(
  value: LocationQueryValue | LocationQueryValue[] | undefined,
): string | undefined {
  const raw = Array.isArray(value) ? value.find((v) => v != null && v !== '') : value
  if (raw == null) {
    return undefined
  }
  const text = String(raw).trim()
  return text === '' ? undefined : text
}

/** 从路由 query 取 ID 并桥接成接口类型要求的 `number` */
export function queryToApiId(
  value: LocationQueryValue | LocationQueryValue[] | undefined,
): number | undefined {
  return asApiId(queryToId(value))
}

/** 把 ID 统一成字符串，用于拼 URL、做 key、存 sessionStorage 等 */
export function toIdString(value: EntityId | undefined | null): string {
  return value === undefined || value === null ? '' : String(value)
}

/**
 * 安全比较两个 ID 是否相同。
 *
 * 按字符串比较，避免 `Number(a) === Number(b)` 在雪花 ID 上因精度截断
 * 把两个不同的 ID 判成相等。
 */
export function sameId(a: EntityId | undefined | null, b: EntityId | undefined | null): boolean {
  if (a === undefined || a === null || b === undefined || b === null) {
    return false
  }
  return String(a) === String(b)
}
