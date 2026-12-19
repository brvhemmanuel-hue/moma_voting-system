import { sql } from "./db";

// Same tables as database/schema.sql, as individual statements so the setup
// route can create them without you running anything by hand. Every statement
// is "IF NOT EXISTS", so running it again is always safe.
const STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS admins (
     id         SERIAL PRIMARY KEY,
     username   TEXT NOT NULL UNIQUE,
     password   TEXT NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS positions (
     id            SERIAL PRIMARY KEY,
     position_name TEXT NOT NULL,
     sort_order    INTEGER NOT NULL DEFAULT 0,
     created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS candidates (
     id           SERIAL PRIMARY KEY,
     fullname     TEXT NOT NULL,
     photo        TEXT,
     position_id  INTEGER NOT NULL REFERENCES positions(id) ON DELETE CASCADE,
     manifesto    TEXT,
     created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS passkeys (
     id          SERIAL PRIMARY KEY,
     code        TEXT NOT NULL UNIQUE,
     batch_label TEXT NOT NULL DEFAULT 'General',
     used        BOOLEAN NOT NULL DEFAULT FALSE,
     used_at     TIMESTAMPTZ,
     created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS votes (
     id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
     position_id  INTEGER NOT NULL REFERENCES positions(id) ON DELETE CASCADE,
     vote_type    TEXT NOT NULL DEFAULT 'standard' CHECK (vote_type IN ('standard', 'yes', 'no'))
   )`,
  `CREATE TABLE IF NOT EXISTS login_attempts (
     id           BIGSERIAL PRIMARY KEY,
     scope        TEXT NOT NULL,
     ip           TEXT NOT NULL,
     attempted_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS idx_candidates_position ON candidates(position_id)`,
  `CREATE INDEX IF NOT EXISTS idx_votes_position      ON votes(position_id)`,
  `CREATE INDEX IF NOT EXISTS idx_votes_candidate     ON votes(candidate_id)`,
  `CREATE INDEX IF NOT EXISTS idx_passkeys_used       ON passkeys(used)`,
  `CREATE INDEX IF NOT EXISTS idx_passkeys_batch      ON passkeys(batch_label)`,
  `CREATE INDEX IF NOT EXISTS idx_login_attempts      ON login_attempts(scope, ip, attempted_at)`,
];

/** Creates any missing tables/indexes. Safe to run any number of times. */
export async function ensureSchema(): Promise<void> {
  for (const statement of STATEMENTS) {
    await sql(statement);
  }
}
