const errors = {
  400: 'access_invalid', 401: 'access_expired', 403: 'access_denied',
  409: 'access_conflict', 429: 'access_limit',
} as const

class AccessError extends Error {
  constructor(readonly status: number) { super('Access request failed') }
}

export function accessErrorKey(error: unknown) {
  return error instanceof AccessError && Object.hasOwn(errors, error.status)
    ? errors[error.status as keyof typeof errors] : 'access_unavailable'
}
export type Rules = { hosts: string[], origins: string[] }
export type AccessStatus = { web: boolean, authenticated: boolean, configured: boolean, rules?: Rules }
export let webMode = false

export async function access(action: string, input: object = {}) {
  const res = await fetch('/auth/' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Fealdhord': '1' },
    body: JSON.stringify(input), cache: 'no-store',
  })
  if (!res.ok) {
    throw new AccessError(res.status)
  }
  return res
}

export async function status(): Promise<AccessStatus> {
  const info: AccessStatus = await (await access('status')).json()
  webMode = info.web
  return info
}
