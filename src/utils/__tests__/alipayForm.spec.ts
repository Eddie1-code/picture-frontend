import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildAlipayForm,
  isAllowedAlipayAction,
  submitAlipayForm,
} from '@/utils/alipayForm'

const VALID_FORM = `
<form name="punchout_form" method="post"
      action="https://openapi-sandbox.dl.alipaydev.com/gateway.do?charset=UTF-8&amp;method=alipay.trade.page.pay">
  <input type="hidden" name="biz_content" value="{&quot;total_amount&quot;:&quot;9.90&quot;}">
  <input type="hidden" name="sign" value="abc">
  <input type="submit" value="立即支付">
</form>
<script>window.__alipayPwned = true</script>
`

describe('alipayForm', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
    delete (window as unknown as Record<string, unknown>).__alipayPwned
  })

  it('只允许两个官方网关的 https 地址', () => {
    expect(isAllowedAlipayAction('https://openapi.alipay.com/gateway.do?sign=1')).toBe(true)
    expect(
      isAllowedAlipayAction('https://openapi-sandbox.dl.alipaydev.com/gateway.do')
    ).toBe(true)
    expect(isAllowedAlipayAction('http://openapi.alipay.com/gateway.do')).toBe(false)
    expect(isAllowedAlipayAction('https://openapi.alipay.com.evil.test/gateway.do')).toBe(false)
    expect(isAllowedAlipayAction('https://evil.test/gateway.do')).toBe(false)
    expect(isAllowedAlipayAction('')).toBe(false)
  })

  it('合法表单会被提交，只复制 hidden input', () => {
    const submitSpy = vi
      .spyOn(window.HTMLFormElement.prototype, 'submit')
      .mockImplementation(() => {})

    submitAlipayForm(VALID_FORM, document)

    expect(submitSpy).toHaveBeenCalledTimes(1)
    const form = document.querySelector('form')
    expect(form).not.toBeNull()
    expect(form?.getAttribute('action')).toContain(
      'https://openapi-sandbox.dl.alipaydev.com/gateway.do'
    )
    const inputs = form?.querySelectorAll('input') ?? []
    expect(inputs).toHaveLength(2)
    expect(inputs[0].name).toBe('biz_content')
    expect(inputs[0].value).toBe('{"total_amount":"9.90"}')
  })

  it('action 不是官方网关时拒绝提交', () => {
    const submitSpy = vi
      .spyOn(window.HTMLFormElement.prototype, 'submit')
      .mockImplementation(() => {})
    const html = VALID_FORM.replace(
      'https://openapi-sandbox.dl.alipaydev.com/gateway.do',
      'https://evil.test/gateway.do'
    )

    expect(() => submitAlipayForm(html, document)).toThrow('官方网关')
    expect(submitSpy).not.toHaveBeenCalled()
  })

  it('没有表单时抛错', () => {
    expect(() => buildAlipayForm('<p>no form</p>', document)).toThrow('未找到支付表单')
  })

  it('返回内容里的 script 不会执行', () => {
    vi.spyOn(window.HTMLFormElement.prototype, 'submit').mockImplementation(() => {})

    submitAlipayForm(VALID_FORM, document)

    expect((window as unknown as Record<string, unknown>).__alipayPwned).toBeUndefined()
  })
})
