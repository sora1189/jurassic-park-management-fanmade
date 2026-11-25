-- Proposed schema; not applied to a live database.
CREATE TABLE users (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE TABLE saves (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, campaign TEXT NOT NULL CHECK(campaign IN ('jurassic-park','site-b','jurassic-world','reconstruction')), slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 10), schema_version INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 1, payload TEXT NOT NULL CHECK(json_valid(payload)), updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,campaign,slot));
