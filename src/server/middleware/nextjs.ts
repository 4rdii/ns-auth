import { COOKIE_NAME, handleAuth, serializeCookie, verifyToken } from '../handler.js'
import { parseCookieHeader } from '../session.js'
import type { AuthRequest, CookieOptions, NSAuthConfig, NSAuthInstance, NSAuthUser } from '../../types.js'

// ─── Next.js App Router adapter ──────────────────────────────────────────────

/**
 * Returns Next.js App Router route handlers for all four NS auth endpoints.
 *
 * Usage in app/api/auth/[...ns]/route.ts:
 *   import { createNSAuth, nextjsAdapter } from 'ns-auth'
 *   const nsAuth = createNSAuth({ ...config })
 *   export const { GET, POST } = nextjsAdapter(nsAuth)
 *
 * The [...ns] catch-all covers:
 *   /api/auth/discord   — redirect to Discord OAuth
 *   /api/auth/callback  — handle callback, issue JWT
 *   /api/auth/me        — return current user
 *   POST /api/auth/signout
 */
export function nextjsAdapter(nsAuth: NSAuthInstance) {
  const ctx = { config: nsAuth.config }

  const handler = async (request: Request): Promise<Response> => {
    const url = new URL(request.url)

    // Extract the last path segment to determine the route.
    // /api/auth/discord → /discord
    const segments = url.pathname.split('/').filter(Boolean)
    const pathname = '/' + (segments[segments.length - 1] ?? '')

    const cookieHeader = request.headers.get('cookie') ?? ''

    const authReq: AuthRequest = {
      method: request.method,
      pathname,
      query: Object.fromEntries(url.searchParams.entries()),
      cookies: parseCookieHeader(cookieHeader),
      body:
        request.method !== 'GET'
          ? await request.json().catch(() => ({}))
          : undefined,
    }

    const result = await handleAuth(authReq, ctx)

    const headers = new Headers(result.headers)

    // Apply cookies via Set-Cookie header
    for (const { name, value, options } of result.cookiesToSet) {
      headers.append('Set-Cookie', serializeCookie(name, value, options))
    }
    for (const name of result.cookiesToClear) {
      headers.append('Set-Cookie', `${name}=; Max-Age=0; Path=/`)
    }

    if (result.redirect) {
      headers.set('Location', result.redirect)
      return new Response(null, { status: result.status, headers })
    }

    headers.set('Content-Type', 'application/json')
    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers,
    })
  }

  return { GET: handler, POST: handler }
}

// ─── Next.js route guard helpers ──────────────────────────────────────────────

/** Resolve the current user from a Next.js Request (reads the httpOnly cookie). */
export function getUserFromRequest(
  request: Request,
  config: NSAuthConfig,
): NSAuthUser | null {
  const cookieHeader = request.headers.get('cookie') ?? ''
  const cookies = parseCookieHeader(cookieHeader)
  const token = cookies[COOKIE_NAME]
  if (!token) return null
  return verifyToken(token, config.session.secret)
}

/**
 * Guard helper for Next.js route handlers and Server Components.
 *
 * @example
 * // app/api/member-area/route.ts
 * export async function GET(request: Request) {
 *   const user = requireMemberNS(request, nsAuth.config)
 *   if (user instanceof Response) return user  // 401 / 403
 *   return Response.json({ message: `Hello ${user.username}` })
 * }
 */
export function requireMemberNS(
  request: Request,
  config: NSAuthConfig,
): NSAuthUser | Response {
  const user = getUserFromRequest(request, config)
  if (!user) {
    return Response.json(
      { error: 'UNAUTHENTICATED', message: 'Authentication required.' },
      { status: 401 },
    )
  }
  if (!user.roles.isMember) {
    return Response.json(
      { error: 'FORBIDDEN', message: 'NS member role required.' },
      { status: 403 },
    )
  }
  return user
}

export function requireLongtermerNS(
  request: Request,
  config: NSAuthConfig,
): NSAuthUser | Response {
  const user = getUserFromRequest(request, config)
  if (!user) {
    return Response.json(
      { error: 'UNAUTHENTICATED', message: 'Authentication required.' },
      { status: 401 },
    )
  }
  if (!user.roles.isLongtermer) {
    return Response.json(
      { error: 'FORBIDDEN', message: 'NS long-termer role required.' },
      { status: 403 },
    )
  }
  return user
}
