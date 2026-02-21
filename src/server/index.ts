import {
  createOptionalMiddleware,
  createRequireLongtermerMiddleware,
  createRequireMemberMiddleware,
  expressAdapter,
} from './middleware/express.js'
import type { NSAuthConfig, NSAuthInstance } from '../types.js'

export { expressAdapter } from './middleware/express.js'
export { nextjsAdapter, getUserFromRequest, requireMemberNS, requireLongtermerNS } from './middleware/nextjs.js'
export type { NSAuthConfig, NSAuthInstance, NSAuthUser, NSAuthRoles, DiscordConfig, SessionConfig } from '../types.js'

// ─── Factory ──────────────────────────────────────────────────────────────────

/**
 * Create an NS auth instance.
 *
 * @example
 * import { createNSAuth, expressAdapter } from 'ns-auth'
 *
 * const nsAuth = createNSAuth({
 *   discord: {
 *     clientId: process.env.DISCORD_CLIENT_ID!,
 *     clientSecret: process.env.DISCORD_CLIENT_SECRET!,
 *     redirectUri: 'https://yourapp.com/auth/callback',
 *     guildId: process.env.NS_GUILD_ID!,
 *     memberRoleId: process.env.NS_MEMBER_ROLE_ID!,
 *     longtermerRoleId: process.env.NS_LONGTERMER_ROLE_ID,
 *   },
 *   session: {
 *     secret: process.env.SESSION_SECRET!,
 *     expiresIn: '7d',
 *   },
 * })
 *
 * app.use('/auth', expressAdapter(nsAuth))
 * app.get('/protected', nsAuth.requireMember, handler)
 */
export function createNSAuth(config: NSAuthConfig): NSAuthInstance {
  // Validate required fields at construction time
  if (!config.discord.clientId) throw new Error('ns-auth: discord.clientId is required')
  if (!config.discord.clientSecret) throw new Error('ns-auth: discord.clientSecret is required')
  if (!config.discord.redirectUri) throw new Error('ns-auth: discord.redirectUri is required')
  if (!config.discord.guildId) throw new Error('ns-auth: discord.guildId is required')
  if (!config.discord.memberRoleId) throw new Error('ns-auth: discord.memberRoleId is required')
  if (!config.session.secret) throw new Error('ns-auth: session.secret is required')

  const instance: NSAuthInstance = {
    config,
    requireMember: createRequireMemberMiddleware(config),
    requireLongtermer: createRequireLongtermerMiddleware(config),
    optional: createOptionalMiddleware(config),
  }

  return instance
}
