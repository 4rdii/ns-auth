import {
  NSAuthError,
  avatarUrl,
  detectRoles,
  exchangeCodeForToken,
  fetchDiscordUser,
  fetchGuildMember,
  getAuthorizationUrl,
} from './discord.js'
import {
  COOKIE_NAME,
  REDIRECT_COOKIE,
  STATE_COOKIE,
  serializeCookie,
  sessionCookieOptions,
  signToken,
  stateCookieOptions,
  verifyToken,
} from './session.js'
import type { AuthRequest, AuthResponseData, NSAuthConfig } from '../types.js'

// ─── Handler context ──────────────────────────────────────────────────────────

export interface HandlerContext {
  config: NSAuthConfig
}

// ─── Main dispatcher ──────────────────────────────────────────────────────────

/**
 * Framework-agnostic auth handler.
 * Routes the request to the appropriate sub-handler based on method + pathname.
 */
export async function handleAuth(
  req: AuthRequest,
  ctx: HandlerContext,
): Promise<AuthResponseData> {
  try {
    const { method, pathname } = req

    if (method === 'GET' && pathname === '/discord') {
      return handleDiscordRedirect(req, ctx)
    }
    if (method === 'GET' && pathname === '/callback') {
      return await handleCallback(req, ctx)
    }
    if (method === 'POST' && pathname === '/signout') {
      return handleSignOut()
    }
    if (method === 'GET' && pathname === '/me') {
      return handleMe(req, ctx)
    }

    return notFound()
  } catch (err) {
    // Unexpected errors
    const message = err instanceof Error ? err.message : 'Internal server error'
    return errorResponse(500, 'INTERNAL_ERROR', message)
  }
}

// ─── Route handlers ───────────────────────────────────────────────────────────

function handleDiscordRedirect(req: AuthRequest, ctx: HandlerContext): AuthResponseData {
  const state = crypto.randomUUID()
  const authUrl = getAuthorizationUrl(ctx.config.discord, state)

  // Optionally persist a redirect URL so we can send the user back after auth
  const redirectTo = req.query['redirect_to'] ?? '/'

  return {
    status: 302,
    headers: {},
    cookiesToSet: [
      { name: STATE_COOKIE, value: state, options: stateCookieOptions() },
      {
        name: REDIRECT_COOKIE,
        value: redirectTo,
        options: { ...stateCookieOptions(), maxAge: 600 },
      },
    ],
    cookiesToClear: [],
    redirect: authUrl,
  }
}

async function handleCallback(
  req: AuthRequest,
  ctx: HandlerContext,
): Promise<AuthResponseData> {
  const { query, cookies } = req
  const { code, state, error: oauthError } = query

  // Discord returned an error (user denied access, etc.)
  if (oauthError) {
    return errorResponse(400, 'OAUTH_ERROR', `Discord OAuth error: ${oauthError}`)
  }

  // Validate CSRF state
  const storedState = cookies[STATE_COOKIE]
  if (!state || !storedState || state !== storedState) {
    return errorResponse(400, 'INVALID_STATE', 'Invalid or missing OAuth state parameter.')
  }

  if (!code) {
    return errorResponse(400, 'MISSING_CODE', 'No authorization code received.')
  }

  try {
    // 1. Exchange code for access token
    const accessToken = await exchangeCodeForToken(ctx.config.discord, code)

    // 2. Fetch Discord user profile
    const discordUser = await fetchDiscordUser(accessToken)

    // 3. Fetch guild membership (throws if user is not in the guild)
    const guildMember = await fetchGuildMember(ctx.config.discord, accessToken)

    // 4. Detect NS roles (live — never cached)
    const roles = detectRoles(guildMember, ctx.config.discord)

    if (!roles.isMember) {
      return errorResponse(
        403,
        'NOT_NS_MEMBER',
        'You must hold the ns-member role to access this application.',
      )
    }

    // 5. Sign JWT
    const token = signToken(
      {
        sub: discordUser.id,
        username:
          guildMember.nick ??
          discordUser.global_name ??
          discordUser.username,
        avatar: avatarUrl(discordUser.id, discordUser.avatar),
        roles,
      },
      ctx.config.session,
    )

    // 6. Redirect to original page (or /) after clearing the state cookies.
    // Prepend successOrigin so dev setups (API on :3001, client on :5173) work.
    const redirectPath = cookies[REDIRECT_COOKIE] ?? '/'
    const redirectTo = (ctx.config.successOrigin ?? '') + redirectPath

    return {
      status: 302,
      headers: {},
      cookiesToSet: [
        { name: COOKIE_NAME, value: token, options: sessionCookieOptions() },
      ],
      cookiesToClear: [STATE_COOKIE, REDIRECT_COOKIE],
      redirect: redirectTo,
    }
  } catch (err) {
    if (err instanceof NSAuthError) {
      const status = err.code === 'NOT_IN_GUILD' ? 403 : 502
      return errorResponse(status, err.code, err.message)
    }
    throw err
  }
}

function handleSignOut(): AuthResponseData {
  return {
    status: 200,
    headers: {},
    cookiesToSet: [],
    cookiesToClear: [COOKIE_NAME],
    body: { ok: true },
  }
}

function handleMe(req: AuthRequest, ctx: HandlerContext): AuthResponseData {
  const token = req.cookies[COOKIE_NAME]
  if (!token) {
    return errorResponse(401, 'UNAUTHENTICATED', 'No session found.')
  }

  const user = verifyToken(token, ctx.config.session.secret)
  if (!user) {
    return {
      status: 401,
      headers: {},
      cookiesToSet: [],
      cookiesToClear: [COOKIE_NAME], // clear invalid/expired cookie
      body: { error: 'SESSION_EXPIRED', message: 'Session expired or invalid.' },
    }
  }

  return {
    status: 200,
    headers: {},
    cookiesToSet: [],
    cookiesToClear: [],
    body: user,
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function errorResponse(
  status: number,
  code: string,
  message: string,
): AuthResponseData {
  return {
    status,
    headers: {},
    cookiesToSet: [],
    cookiesToClear: [],
    body: { error: code, message },
  }
}

function notFound(): AuthResponseData {
  return errorResponse(404, 'NOT_FOUND', 'Route not found.')
}

// ─── Re-export for use in adapters ───────────────────────────────────────────
export { verifyToken, COOKIE_NAME }
export { serializeCookie }
