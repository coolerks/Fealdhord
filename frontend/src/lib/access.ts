export type Rules = { hosts: string[], origins: string[] }
export type AccessStatus = { web: boolean, authenticated: boolean, configured: boolean, rules?: Rules }
export let webMode = false

export async function access(action: string, input: object = {}) {
  const res = await fetch('/auth/' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Fealdhord': '1' },
    body: JSON.stringify(input), cache: 'no-store',
  })
  if (!res.ok) {
    const errors: Record<number,string> = {
      400: '请检查输入格式，密码不能超过 72 字节。', 401: '密码错误或登录已过期。',
      403: '当前地址或会话没有访问权限。', 409: '管理员已设置，请刷新后登录。',
      429: '尝试次数过多，请在 30 秒后重试。',
    }
    throw new Error(errors[res.status] ?? '访问服务暂时不可用。')
  }
  return res
}

export async function status(): Promise<AccessStatus> {
  const info: AccessStatus = await (await access('status')).json()
  webMode = info.web
  return info
}
