-- Playlists table supports multiple types: Series, Mixtape, The Stack, List
CREATE TABLE IF NOT EXISTS playlists (
    id SERIAL PRIMARY KEY,
    owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(32) NOT NULL, -- 'series', 'mixtape', 'stack', 'list'
    description TEXT,
    tags TEXT[], -- for mixtape
    notes TEXT,  -- for list
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Playlist videos (ordered for series, stack, list)
CREATE TABLE IF NOT EXISTS playlist_videos (
    id SERIAL PRIMARY KEY,
    playlist_id INTEGER REFERENCES playlists(id) ON DELETE CASCADE,
    video_id INTEGER REFERENCES videos(id) ON DELETE CASCADE,
    position INTEGER, -- for ordering (series, stack, list)
    added_by INTEGER REFERENCES users(id),
    added_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(playlist_id, video_id)
);

-- Index for fast lookup
CREATE INDEX IF NOT EXISTS idx_playlist_owner ON playlists(owner_id);
CREATE INDEX IF NOT EXISTS idx_playlist_type ON playlists(type);
CREATE INDEX IF NOT EXISTS idx_playlist_videos_playlist ON playlist_videos(playlist_id);
