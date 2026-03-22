BEGIN;
CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS user_content (
  id           BIGSERIAL PRIMARY KEY,
  user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL,
  content_id   BIGINT NOT NULL,
  status       TEXT NOT NULL,
  rating       INT,
  review       TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT user_content_content_type_chk CHECK (content_type IN ('movie', 'series')),
  CONSTRAINT user_content_status_chk CHECK (status IN ('planned', 'watching', 'watched', 'dropped')),
  CONSTRAINT user_content_rating_chk CHECK (rating IS NULL OR (rating >= 1 AND rating <= 10))
);
CREATE INDEX IF NOT EXISTS idx_user_content_user_id ON user_content(user_id);
CREATE INDEX IF NOT EXISTS idx_user_content_user_status ON user_content(user_id, status);
COMMIT;
