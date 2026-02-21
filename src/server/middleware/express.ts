import { Router } from 'express'
import type { NextFunction, Request, Response } from 'express'
import { COOKIE_NAME, handleAuth, serializeCookie, verifyToken } from '../handler.js'
import type { AuthRequest, NSAuthConfig, NSAuthInstance, NSMiddleware } from '../../types.js'

// ─── Express router adapter ───────────────────────────────────────────────────

/**
 * Returns an Express Router that handles all four NS auth endpoints:
 *   GET  /discord   — redirect to Discord OAuth
 *   GET  /callback  — exchange code, verify role, issue JWT
 *   POST /signout   — clear session cookie
 *   GET  /me        — return current user from JWT
 *
 * Mount it at '/auth':
 *   app.use('/auth', expressAdapter(nsAuth))
 */
export function expressAdapter(nsAuth: NSAuthInstance): Router {
  const router = Router()
  const ctx = { config: nsAuth.config }

  const dispatch = async (req: Request, res: Response): Promise<void> => {
    const authReq: AuthRequest = {
      method: req.method,
      pathname: req.path,
      query: (req.query as Record<string, string>) ?? {},
      cookies: (req.cookies as Record<string, string>) ?? {},
      body: req.body,
    }

    const result = await handleAuth(authReq, ctx)

    // Apply cookies
    for (const { name, value, options } of result.cookiesToSet) {
      res.cookie(name, value, {
        httpOnly: options.httpOnly,
        sameSite: options.sameSite,
        secure: options.secure,
        maxAge: options.maxAge !== undefined ? options.maxAge * 1000 : undefined,
        path: options.path,
      })
    }
    for (const name of result.cookiesToClear) {
      res.clearCookie(name, { path: '/' })
    }

    if (result.redirect) {
      res.redirect(result.status, result.redirect)
      return
    }

    res.status(result.status).json(result.body)
  }

  router.get('/discord', dispatch)
  router.get('/callback', dispatch)
  router.post('/signout', dispatch)
  router.get('/me', dispatch)

  return router
}

// ─── Middleware factory ───────────────────────────────────────────────────────

function resolveToken(req: Request): string | undefined {
  // Primary: httpOnly cookie
  return (req.cookies as Record<string, string> | undefined)?.[COOKIE_NAME]
}

/** Attach req.user if a valid JWT is present; never blocks. */
export function createOptionalMiddleware(config: NSAuthConfig): NSMiddleware {
  return (req: Request, _res: Response, next: NextFunction) => {
    const token = resolveToken(req)
    if (token) {
      const user = verifyToken(token, config.session.secret)
      if (user) (req as any).user = user
    }
    next()
  }
}

/** Block with 401 if no valid JWT; 403 if user lacks ns-member role. */
export function createRequireMemberMiddleware(config: NSAuthConfig): NSMiddleware {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = resolveToken(req)
    if (!token) {
      res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Authentication required.' })
      return
    }

    const user = verifyToken(token, config.session.secret)
    if (!user) {
      res.clearCookie(COOKIE_NAME, { path: '/' })
      res.status(401).json({ error: 'SESSION_EXPIRED', message: 'Session expired or invalid.' })
      return
    }

    if (!user.roles.isMember) {
      res.status(403).json({ error: 'FORBIDDEN', message: 'NS member role required.' })
      return
    }

    ;(req as any).user = user
    next()
  }
}

/** Block with 401/403 if user lacks ns-longtermer role. */
export function createRequireLongtermerMiddleware(config: NSAuthConfig): NSMiddleware {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = resolveToken(req)
    if (!token) {
      res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Authentication required.' })
      return
    }

    const user = verifyToken(token, config.session.secret)
    if (!user) {
      res.clearCookie(COOKIE_NAME, { path: '/' })
      res.status(401).json({ error: 'SESSION_EXPIRED', message: 'Session expired or invalid.' })
      return
    }

    if (!user.roles.isLongtermer) {
      res
        .status(403)
        .json({ error: 'FORBIDDEN', message: 'NS long-termer role required.' })
      return
    }

    ;(req as any).user = user
    next()
  }
}
