import 'dotenv/config'
import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import { createNSAuth } from 'ns-auth'
import { authRoutes } from './routes/auth.js'
import { apiRoutes } from './routes/api.js'

const PORT = Number(process.env.PORT ?? 3001)
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173'

// ─── Validate env ─────────────────────────────────────────────────────────────

const required = [
  'DISCORD_CLIENT_ID',
  'DISCORD_CLIENT_SECRET',
  'NS_GUILD_ID',
  'NS_MEMBER_ROLE_ID',
  'SESSION_SECRET',
] as const

for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required env var: ${key}`)
    console.error('Copy .env.example → .env and fill in your credentials.')
    process.exit(1)
  }
}

// ─── Create NS auth instance ──────────────────────────────────────────────────

const nsAuth = createNSAuth({
  discord: {
    clientId: process.env.DISCORD_CLIENT_ID!,
    clientSecret: process.env.DISCORD_CLIENT_SECRET!,
    redirectUri:
      process.env.DISCORD_REDIRECT_URI ?? `http://localhost:${PORT}/auth/callback`,
    guildId: process.env.NS_GUILD_ID!,
    memberRoleId: process.env.NS_MEMBER_ROLE_ID!,
    longtermerRoleId: process.env.NS_LONGTERMER_ROLE_ID,
  },
  session: {
    secret: process.env.SESSION_SECRET!,
    expiresIn: '7d',
  },
  // In dev the API (3001) and client (5173) are on different ports.
  // After a successful callback, redirect back to the Vite dev server.
  successOrigin: CLIENT_ORIGIN,
})

// ─── Express app ──────────────────────────────────────────────────────────────

const app = express()

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true, // required for cookies to flow cross-origin in dev
  }),
)
app.use(cookieParser())
app.use(express.json())

// Auth routes — /auth/discord, /auth/callback, /auth/signout, /auth/me
app.use('/auth', authRoutes(nsAuth))

// Protected API routes
app.use('/api', apiRoutes(nsAuth))

app.listen(PORT, () => {
  console.log(`ns-auth example server running at http://localhost:${PORT}`)
  console.log(`Expecting client at ${CLIENT_ORIGIN}`)
})
