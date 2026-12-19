import { createHmac, timingSafeEqual } from 'crypto'

/**
 * Server-side admin authentication.
 *
 * The admin password lives ONLY in the ADMIN_API_KEY environment variable
 * (server-side, never NEXT_PUBLIC_*). Clients authenticate via
 * POST /api/admin/login which returns a short-lived HMAC token that must be
 * sent as `Authorization: Bearer <token>` on admin API routes.
 *
 * If ADMIN_API_KEY is unset, ALL admin access is denied (fail closed).
 */

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000 // 12 hours

function adminKey(): string | null {
  const k = process.env.ADMIN_API_KEY
  return k && k.length >= 12 ? k : null
}

export function verifyAdminPassword(password: string): boolean {
  const key = adminKey()
  if (!key || typeof password !== 'string') return false
  const a = Buffer.from(password)
  const b = Buffer.from(key)
  return a.length === b.length && timingSafeEqual(a, b)
}

function sign(payload: string): string {
  return createHmac('sha256', adminKey()!).update(payload).digest('hex')
}

export function createAdminToken(): string | null {
  if (!adminKey()) return null
  const exp = Date.now() + TOKEN_TTL_MS
  const payload = `admin:${exp}`
  return `${exp}.${sign(payload)}`
}

export function verifyAdminToken(token: string | null | undefined): boolean {
  if (!token || !adminKey()) return false
  const [expStr, sig] = token.split('.')
  const exp = Number(expStr)
  if (!exp || !sig || exp < Date.now()) return false
  const expected = sign(`admin:${exp}`)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function tokenFromRequest(request: Request): string | null {
  const auth = request.headers.get('authorization') || ''
  if (auth.startsWith('Bearer ')) return auth.slice(7)
  const url = new URL(request.url)
  return url.searchParams.get('token')
}
