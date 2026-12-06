/**
 * 支付宝收银台表单处理。
 *
 * 后端返回的是完整的 HTML 表单，前端不做 URL 跳转，也不把原始 HTML 插进页面：
 * 用 DOMParser 解析后只取 action 和 hidden input，校验 action 属于两个官方网关，
 * 再在当前页面重建表单并提交。解析出的 script 不会执行。
 */

/** 允许提交的两个官方网关地址（不带查询参数） */
const ALLOWED_ACTIONS = new Set([
  'https://openapi.alipay.com/gateway.do',
  'https://openapi-sandbox.dl.alipaydev.com/gateway.do',
])

/**
 * action 是否为官方网关：必须是 https，origin + pathname 精确匹配。
 */
export function isAllowedAlipayAction(action: string): boolean {
  if (!action) {
    return false
  }
  let url: URL
  try {
    url = new URL(action)
  } catch {
    return false
  }
  return url.protocol === 'https:' && ALLOWED_ACTIONS.has(`${url.origin}${url.pathname}`)
}

/**
 * 从返回的 HTML 中构造表单。只复制 hidden input，不复制 script、事件或样式。
 *
 * @param html 支付宝返回的 HTML
 * @param doc  目标文档，默认当前页面；测试可传入构造的文档
 */
export function buildAlipayForm(html: string, doc: Document = document): HTMLFormElement {
  if (!html || typeof html !== 'string') {
    throw new Error('支付表单为空')
  }
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  const sourceForm = parsed.querySelector('form')
  if (!sourceForm) {
    throw new Error('未找到支付表单')
  }
  const action = sourceForm.getAttribute('action') || ''
  if (!isAllowedAlipayAction(action)) {
    throw new Error('支付地址不属于支付宝官方网关')
  }

  const form = doc.createElement('form')
  const method = (sourceForm.getAttribute('method') || 'post').toLowerCase()
  form.method = method === 'get' ? 'get' : 'post'
  form.action = action
  form.style.display = 'none'

  sourceForm.querySelectorAll('input').forEach((input) => {
    const type = (input.getAttribute('type') || 'text').toLowerCase()
    const name = input.getAttribute('name')
    if (type !== 'hidden' || !name) {
      return
    }
    const hidden = doc.createElement('input')
    hidden.type = 'hidden'
    hidden.name = name
    hidden.value = input.getAttribute('value') ?? ''
    form.appendChild(hidden)
  })

  doc.body.appendChild(form)
  return form
}

/**
 * 解析并提交收银台表单。调用后当前页面会跳转到支付宝。
 */
export function submitAlipayForm(html: string, doc: Document = document): void {
  const form = buildAlipayForm(html, doc)
  form.submit()
}
