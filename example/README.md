# ns-auth — Example App

A complete reference integration showing how to use `ns-auth` in a real application.

**Stack:** Express (server) · React + Vite (client) · SQLite (audit log)

---

## What it demonstrates

| Page | Auth required |
|------|---------------|
| `/` Home | Public — shows sign-in state and decoded JWT |
| `/dashboard` | ns-member only |
| `/longtermer` | ns-longtermer only |

API routes exercised:
- `GET /api/member-area` — ns-member guard
- `POST /api/endorse` — ns-longtermer guard
- `GET /api/sign-in-log` — audit log (member only)

---

## Prerequisites

1. **Node.js ≥ 18**
2. A **Discord OAuth2 application** (create one below)
3. Access to the NS Discord server to grab role IDs

---

## Step 1 — Create a Discord OAuth2 app

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications)
2. Click **New Application** → give it a name (e.g. "NS Auth Dev")
3. Go to **OAuth2** in the left sidebar
4. Copy the **Client ID** and **Client Secret**
5. Under **Redirects**, add: `http://localhost:3001/auth/callback`
6. Save changes

---

## Step 2 — Find the NS guild and role IDs

In Discord:

1. Open **User Settings → Advanced** and enable **Developer Mode**
2. Right-click the NS Discord server icon → **Copy Server ID** — this is `NS_GUILD_ID`
3. Go to **Server Settings → Roles**, right-click **ns-member** → **Copy Role ID**
4. Optionally do the same for **ns-longtermer** → `NS_LONGTERMER_ROLE_ID`

---

## Step 3 — Configure and run

```bash
cd example
cp .env.example .env
```

Edit `.env` and fill in your values:

```
DISCORD_CLIENT_ID=123456789012345678
DISCORD_CLIENT_SECRET=abc...xyz
NS_GUILD_ID=987654321098765432
NS_MEMBER_ROLE_ID=111222333444555666
NS_LONGTERMER_ROLE_ID=777888999000111222   # optional
SESSION_SECRET=<run: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
```

Install dependencies and start:

```bash
npm install
npm run dev
```

- Server: [http://localhost:3001](http://localhost:3001)
- Client: [http://localhost:5173](http://localhost:5173)

Open [http://localhost:5173](http://localhost:5173) and click "Sign in with NS Discord".

---

## Project structure

```
example/
├── server/
│   ├── index.ts          # Express app — creates nsAuth, mounts routes
│   ├── db.ts             # SQLite audit log (ns-auth needs no DB)
│   └── routes/
│       ├── auth.ts       # Mounts expressAdapter(nsAuth) at /auth
│       └── api.ts        # Protected API routes
├── client/
│   ├── index.html
│   ├── vite.config.ts    # Proxies /auth and /api to Express in dev
│   └── src/
│       ├── main.tsx
│       ├── App.tsx       # Wraps app in NSAuthProvider
│       ├── Router.tsx    # Minimal client-side router
│       └── pages/
│           ├── Home.tsx
│           ├── Dashboard.tsx
│           └── Longtermer.tsx
├── .env.example
└── README.md             # This file
```

---

## How the auth flow works

```
Browser                  Express (port 3001)          Discord API
  |                            |                           |
  |── GET /auth/discord ──────>|                           |
  |                            |── OAuth redirect ────────>|
  |                            |                           |
  |<─── 302 to discord.com ────|                           |
  |──────────────────────── user authorises ──────────────>|
  |<─── redirect with ?code ───────────────────────────────|
  |                            |                           |
  |── GET /auth/callback ──────|── exchange code ─────────>|
  |        ?code=...           |<── access_token ──────────|
  |                            |── GET /users/@me ─────────>|
  |                            |── GET /guilds/:id/member ─>|
  |                            |<── roles list ─────────────|
  |                            |                           |
  |               [role check: ns-member?]
  |               YES → sign JWT → set httpOnly cookie
  |                NO → 403 Not an NS member
  |                            |
  |<── 302 to / ───────────────|
  |── GET / ───────────────────|
  |                            |
  |── GET /auth/me ────────────|  ← NSAuthProvider fetches on mount
  |<── { sub, username, ... } ─|
```

---

## SQLite audit log

`ns-auth` itself needs no database — the JWT cookie is the entire session.

The example app adds a `sessions` table (in `ns-auth-example.db`) purely as a
demonstration that you can layer persistence on top. Each successful sign-in is
recorded. Inspect it with:

```bash
sqlite3 ns-auth-example.db "select * from sessions;"
```
