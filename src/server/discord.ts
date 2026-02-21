import type {
  DiscordConfig,
  DiscordGuildMember,
  DiscordTokenResponse,
  DiscordUser,
  NSAuthRoles,
} from '../types.js'

const DISCORD_BASE = 'https://discord.com/api/v10'
const OAUTH_AUTHORIZE = 'https://discord.com/oauth2/authorize'
const OAUTH_TOKEN = 'https://discord.com/api/oauth2/token'

// ─── Custom error ─────────────────────────────────────────────────────────────

export class NSAuthError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'NSAuthError'
  }
}

// ─── OAuth URL ────────────────────────────────────────────────────────────────

/**
 * Build the Discord OAuth2 authorization URL.
 * `state` is a CSRF token that must be validated on callback.
 */
export function getAuthorizationUrl(config: DiscordConfig, state: string): string {
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    // guilds.members.read lets us fetch the member's roles without a bot token
    scope: 'identify guilds.members.read',
    state,
  })
  return `${OAUTH_AUTHORIZE}?${params.toString()}`
}

// ─── Token exchange ───────────────────────────────────────────────────────────

/** Exchange an OAuth2 authorization code for an access token. */
export async function exchangeCodeForToken(
  config: DiscordConfig,
  code: string,
): Promise<string> {
  const response = await fetch(OAUTH_TOKEN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.redirectUri,
    }),
  })

  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new NSAuthError(
      'TOKEN_EXCHANGE_FAILED',
      `Failed to exchange code for token (${response.status}): ${text}`,
    )
  }

  const data = (await response.json()) as DiscordTokenResponse
  return data.access_token
}

// ─── User info ────────────────────────────────────────────────────────────────

/** Fetch the authenticated Discord user's profile. */
export async function fetchDiscordUser(accessToken: string): Promise<DiscordUser> {
  const response = await fetch(`${DISCORD_BASE}/users/@me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!response.ok) {
    throw new NSAuthError(
      'USER_FETCH_FAILED',
      `Failed to fetch Discord user (${response.status})`,
    )
  }

  return response.json() as Promise<DiscordUser>
}

// ─── Guild member ─────────────────────────────────────────────────────────────

/**
 * Fetch the authenticated user's guild membership.
 * Throws NSAuthError with code 'NOT_IN_GUILD' if the user is not in the guild.
 */
export async function fetchGuildMember(
  config: DiscordConfig,
  accessToken: string,
): Promise<DiscordGuildMember> {
  const response = await fetch(
    `${DISCORD_BASE}/users/@me/guilds/${config.guildId}/member`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )

  if (response.status === 404) {
    throw new NSAuthError(
      'NOT_IN_GUILD',
      'You are not a member of the NS Discord server.',
    )
  }

  if (!response.ok) {
    throw new NSAuthError(
      'GUILD_FETCH_FAILED',
      `Failed to fetch guild member (${response.status})`,
    )
  }

  return response.json() as Promise<DiscordGuildMember>
}

// ─── Role detection ───────────────────────────────────────────────────────────

/**
 * Check which NS roles a guild member holds.
 * Roles are read live from Discord on every sign-in — no caching.
 */
export function detectRoles(member: DiscordGuildMember, config: DiscordConfig): NSAuthRoles {
  const roleIds = member.roles
  return {
    isMember: roleIds.includes(config.memberRoleId),
    isLongtermer: config.longtermerRoleId
      ? roleIds.includes(config.longtermerRoleId)
      : false,
  }
}

// ─── Avatar URL helper ────────────────────────────────────────────────────────

export function avatarUrl(userId: string, avatarHash: string | null | undefined): string {
  if (!avatarHash) return `https://cdn.discordapp.com/embed/avatars/0.png`
  return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.png`
}
