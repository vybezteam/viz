-- Votes table for upvotes/downvotes on videos and comments
CREATE TABLE IF NOT EXISTS votes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_type VARCHAR(16) NOT NULL, -- 'video' or 'comment'
    target_id INTEGER NOT NULL,
    value INTEGER NOT NULL CHECK (value IN (1, -1)),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, target_type, target_id)
);

-- Index for fast lookup
CREATE INDEX IF NOT EXISTS idx_votes_target_type_id ON votes(target_type, target_id);
