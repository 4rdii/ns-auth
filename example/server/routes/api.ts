import { Router } from 'express'
import type { NSAuthInstance } from 'ns-auth'
import { sessionStore } from '../db.js'

/**
 * Example API routes that demonstrate ns-auth middleware usage.
 *
 * nsAuth.requireMember  — returns 401 if no session, 403 if not ns-member
 * nsAuth.requireLongtermer — returns 401/403 if not ns-longtermer
 * nsAuth.optional       — attaches req.user if a session exists, never blocks
 */
export function apiRoutes(nsAuth: NSAuthInstance): Router {
  const router = Router()

  // ── Public ──────────────────────────────────────────────────────────────────
  router.get('/status', (_req, res) => {
    res.json({ ok: true, service: 'ns-auth-example' })
  })

  // ── Optional auth — public but user-aware ───────────────────────────────────
  router.get('/home-info', nsAuth.optional, (req, res) => {
    const user = (req as any).user
    res.json({
      message: 'Welcome to the NS Auth example.',
      authenticated: !!user,
      username: user?.username ?? null,
    })
  })

  // ── Member-only ──────────────────────────────────────────────────────────────
  router.get('/member-area', nsAuth.requireMember, (req, res) => {
    const user = (req as any).user
    res.json({
      message: `Welcome to the member area, ${user.username}!`,
      user,
    })
  })

  // ── Long-termer-only ─────────────────────────────────────────────────────────
  router.post('/endorse', nsAuth.requireLongtermer, (req, res) => {
    const user = (req as any).user
    res.json({
      message: `Endorsement recorded by ${user.username}.`,
      recordedAt: new Date().toISOString(),
    })
  })

  router.get('/longtermer-dashboard', nsAuth.requireLongtermer, (req, res) => {
    const user = (req as any).user
    res.json({
      message: `Long-termer dashboard for ${user.username}`,
      user,
    })
  })

  // ── Audit log (member-only, for demo purposes) ──────────────────────────────
  router.get('/sign-in-log', nsAuth.requireMember, (_req, res) => {
    res.json({ sessions: sessionStore.recent() })
  })

  return router
}
