import jwt from 'jsonwebtoken'
import type { CookieOptions, NSAuthUser, SessionConfig } from '../types.js'

const COOKIE_NAME = 'ns-auth-token'
const STATE_COOKIE = 'ns-auth-state'
const REDIRECT_COOKIE = 'ns-auth-redirect'

// ─── JWT ──────────────────────────────────────────────────────────────────────

/** Sign a JWT containing the NS auth user payload. */
export function signToken(
  payload: Omit<NSAuthUser, 'iat' | 'exp'>,
  config: SessionConfig,
): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return jwt.sign(payload, config.secret, {
    expiresIn: config.expiresIn as any,
    algorithm: 'HS256',
  })
}

/** Verify and decode an NS auth JWT. Returns null on any failure. */
export function verifyToken(token: string, secret: string): NSAuthUser | null {
  try {
    return jwt.verify(token, secret, { algorithms: ['HS256'] }) as NSAuthUser
  } catch {
    return null
  }
}

// ─── Cookie helpers ───────────────────────────────────────────────────────────

const isProduction = process.env.NODE_ENV === 'production'

/** Cookie options for the session JWT — httpOnly, SameSite=Strict */
export function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: isProduction,
    path: '/',
  }
}

/** Short-lived cookie options for OAuth state (CSRF token) — SameSite=Lax so it
 *  survives the cross-site redirect back from Discord. */
export function stateCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    path: '/',
    maxAge: 600, // 10 minutes
  }
}

/** Serialize a cookie string for use in Set-Cookie headers (Next.js / generic). */
export function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions,
): string {
  const parts = [`${name}=${encodeURIComponent(value)}`]
  if (options.httpOnly) parts.push('HttpOnly')
  if (options.secure) parts.push('Secure')
  if (options.path) parts.push(`Path=${options.path}`)
  if (options.sameSite) parts.push(`SameSite=${capitalize(options.sameSite)}`)
  if (options.maxAge !== undefined) parts.push(`Max-Age=${options.maxAge}`)
  return parts.join('; ')
}

/** Parse a Cookie header string into a key-value map. */
export function parseCookieHeader(header: string): Record<string, string> {
  if (!header) return {}
  return Object.fromEntries(
    header
      .split(';')
      .map((c) => {
        const eqIdx = c.indexOf('=')
        if (eqIdx === -1) return null
        const key = c.slice(0, eqIdx).trim()
        const val = c.slice(eqIdx + 1).trim()
        return [key, decodeURIComponent(val)] as [string, string]
      })
      .filter((entry): entry is [string, string] => entry !== null && entry[0] !== ''),
  )
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// ─── Named exports so adapters don't need to re-declare cookie names ──────────
export { COOKIE_NAME, STATE_COOKIE, REDIRECT_COOKIE }
