-- Email sign-in for the Oregon trip page: an invite list, accounts, one-time sign-in
-- links and sessions. Only hashes of tokens and session ids are stored.
CREATE TABLE IF NOT EXISTS trip_invites (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  invited_by TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS trip_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  watch_user_id TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS trip_login_tokens (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS trip_login_tokens_email_idx ON trip_login_tokens (email, created_at);
CREATE TABLE IF NOT EXISTS trip_sessions (
  id_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS trip_sessions_user_idx ON trip_sessions (user_id);
