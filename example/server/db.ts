import Database from 'better-sqlite3'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_PATH = path.join(__dirname, '../../ns-auth-example.db')

const db = new Database(DB_PATH)

// ns-auth itself needs no database — this table is purely for the example app
// to demonstrate a real-world audit log of sign-ins.
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    discord_id     TEXT    NOT NULL,
    username       TEXT    NOT NULL,
    is_member      INTEGER NOT NULL DEFAULT 0,
    is_longtermer  INTEGER NOT NULL DEFAULT 0,
    signed_in_at   TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`)

export interface SessionRow {
  id: number
  discord_id: string
  username: string
  is_member: number
  is_longtermer: number
  signed_in_at: string
}

const insertSession = db.prepare<{
  discord_id: string
  username: string
  is_member: number
  is_longtermer: number
}>(`
  INSERT INTO sessions (discord_id, username, is_member, is_longtermer)
  VALUES (@discord_id, @username, @is_member, @is_longtermer)
`)

const listSessions = db.prepare<[], SessionRow>(`
  SELECT * FROM sessions ORDER BY signed_in_at DESC LIMIT 50
`)

export const sessionStore = {
  record(params: {
    discordId: string
    username: string
    isMember: boolean
    isLongtermer: boolean
  }) {
    insertSession.run({
      discord_id: params.discordId,
      username: params.username,
      is_member: params.isMember ? 1 : 0,
      is_longtermer: params.isLongtermer ? 1 : 0,
    })
  },

  recent(): SessionRow[] {
    return listSessions.all()
  },
}

export { db }
