// ─── Configuration ────────────────────────────────────────────────────────────

export interface DiscordConfig {
  clientId: string
  clientSecret: string
  redirectUri: string
  /** NS Discord server ID */
  guildId: string
  /** Role ID for the ns-member role */
  memberRoleId: string
  /** Role ID for the ns-longtermer role (optional) */
  longtermerRoleId?: string
}

export interface SessionConfig {
  /** Secret used to sign JWTs (HS256) */
  secret: string
  /** JWT expiry, e.g. '7d', '24h' */
  expiresIn: string
}

export interface NSAuthConfig {
  discord: DiscordConfig
  session: SessionConfig
  /**
   * Origin to redirect to after successful sign-in.
   * Needed in dev when API (3001) and client (5173) run on different ports.
   * e.g. 'http://localhost:5173' — the path from redirect_to is appended.
   * Defaults to '' (same-origin redirect, correct for production).
   */
  successOrigin?: string
}

// ─── User / Session ───────────────────────────────────────────────────────────

export interface NSAuthRoles {
  isMember: boolean
  isLongtermer: boolean
}

/** Shape of the JWT payload (also returned by /auth/me) */
export interface NSAuthUser {
  sub: string
  username: string
  /** Discord avatar hash — construct URL as:
   *  https://cdn.discordapp.com/avatars/{sub}/{avatar}.png */
  avatar: string
  roles: NSAuthRoles
  iat: number
  exp: number
}

// ─── Internal Discord API shapes ──────────────────────────────────────────────

export interface DiscordTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
  refresh_token: string
  scope: string
}

export interface DiscordUser {
  id: string
  username: string
  global_name?: string | null
  avatar?: string | null
  discriminator: string
}

export interface DiscordGuildMember {
  roles: string[]
  nick?: string | null
  user?: DiscordUser
}

// ─── Handler primitives ───────────────────────────────────────────────────────

export interface CookieOptions {
  httpOnly?: boolean
  sameSite?: 'strict' | 'lax' | 'none'
  secure?: boolean
  /** Max-Age in seconds */
  maxAge?: number
  path?: string
}

export interface AuthRequest {
  method: string
  /** Path relative to the auth mount point, e.g. '/discord', '/callback' */
  pathname: string
  query: Record<string, string>
  cookies: Record<string, string>
  body?: unknown
}

export interface AuthResponseData {
  status: number
  headers: Record<string, string>
  cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>
  cookiesToClear: string[]
  body?: unknown
  redirect?: string
}

// ─── NSAuth instance ──────────────────────────────────────────────────────────

/** Express/Koa-style middleware signature */
export type NSMiddleware = (
  req: any,
  res: any,
  next: (err?: unknown) => void,
) => void | Promise<void>

export interface NSAuthInstance {
  /** Raw config — passed to adapters */
  config: NSAuthConfig
  /** Allows access if a valid JWT is present and the user holds ns-member */
  requireMember: NSMiddleware
  /** Allows access if a valid JWT is present and the user holds ns-longtermer */
  requireLongtermer: NSMiddleware
  /** Attaches `req.user` if a valid JWT is present; never blocks */
  optional: NSMiddleware
}
