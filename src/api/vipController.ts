// @ts-ignore
/* eslint-disable */
import request from '@/request.ts'

/** 套餐列表 GET /api/vip/plan/list */
export async function getVipPlanListUsingGet(options?: { [key: string]: any }) {
  return request<API.BaseResponseVipPlanListVO_>('/api/vip/plan/list', {
    method: 'GET',
    ...(options || {}),
  })
}

/** 创建订单并获取收银台表单 POST /api/vip/order/create */
export async function createVipOrderUsingPost(
  body: API.VipOrderCreateRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseVipOrderCreateResult_>('/api/vip/order/create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}

/** 查询订单状态 GET /api/vip/order/status */
export async function getVipOrderStatusUsingGet(
  params: { outTradeNo: string },
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseVipOrderStatusVO_>('/api/vip/order/status', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  })
}
