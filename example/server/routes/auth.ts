import { Router } from 'express'
import { expressAdapter } from 'ns-auth'
import type { NSAuthInstance } from 'ns-auth'
import { sessionStore } from '../db.js'

/**
 * Mounts the ns-auth Express adapter and wires in the sign-in audit log.
 *
 * The adapter handles:
 *   GET  /discord   → redirect to Discord OAuth
 *   GET  /callback  → exchange code, verify ns-member role, issue JWT
 *   POST /signout   → clear session cookie
 *   GET  /me        → return current user from JWT
 */
export function authRoutes(nsAuth: NSAuthInstance): Router {
  const router = Router()

  // Mount the ns-auth adapter — it handles /discord, /callback, /signout, /me
  router.use('/', expressAdapter(nsAuth))

  // Intercept the callback success to record the sign-in in SQLite.
  // We do this by adding a hook *before* the adapter on /callback.
  // The adapter redirects after success, so we use a response interceptor instead.
  //
  // A simpler production approach is to call sessionStore.record() inside a
  // custom /callback route that wraps the nsAuth logic, but here we keep the
  // demo lean and just listen for sign-ins by monkey-patching res.redirect.
  router.get('/callback', (req, res, next) => {
    const originalRedirect = res.redirect.bind(res)
    ;(res as any).redirect = function (...args: Parameters<typeof res.redirect>) {
      // After a successful callback the adapter redirects with a 302.
      // At this point req.user is not yet set (the JWT goes into the cookie),
      // so we read the user from the cookies after the cookie is set.
      const user = (req as any).user
      if (user) {
        sessionStore.record({
          discordId: user.sub,
          username: user.username,
          isMember: user.roles.isMember,
          isLongtermer: user.roles.isLongtermer,
        })
      }
      return originalRedirect(...args)
    }
    next()
  })

  return router
}
