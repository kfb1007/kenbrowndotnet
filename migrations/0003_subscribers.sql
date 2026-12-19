-- Optional email notifications. An address is stored only if the person adds one,
-- is never returned by the API, and can be removed by them or with the unsubscribe link.
CREATE TABLE IF NOT EXISTS subscribers (
  voter_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
