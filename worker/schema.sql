-- KaBahay Family Circle D1 schema (zero plaintext PII: only opaque AES-GCM ciphertext).

CREATE TABLE IF NOT EXISTS circle_members (
  circle_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  ciphertext TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (circle_id, member_id)
);

CREATE INDEX IF NOT EXISTS idx_circle_expires ON circle_members (circle_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_expires_at ON circle_members (expires_at);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_reset ON rate_limits (reset_at);
