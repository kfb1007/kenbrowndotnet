-- Access codes for the private Clement Street card (/clement-street/). Only a hash of
-- each code is stored. `clement_settings` holds the key that decrypts the card's files;
-- it is added by hand and must never be committed to this public repo.
CREATE TABLE IF NOT EXISTS clement_codes (
  id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_opened_at INTEGER,
  revoked_at INTEGER
);
CREATE TABLE IF NOT EXISTS clement_settings (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
