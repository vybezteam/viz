// Edit video details (title, description, thumbnail, visibility)
app.patch('/api/videos/:id', ensureAuthenticated, async (req, res) => {
  try {
    const user = req.user;
    const { id } = req.params;
    const { title, description, thumbnail, visibility } = req.body;
    const videoResult = await pool.query('SELECT * FROM videos WHERE id = $1', [id]);
    if (videoResult.rows.length === 0) return res.status(404).json({ error: 'Video not found' });
    const video = videoResult.rows[0];
    if (video.user_id !== user.id) return res.status(403).json({ error: 'Forbidden' });
    await pool.query(
      'UPDATE videos SET title = $1, description = $2, thumbnail = $3, visibility = $4 WHERE id = $5',
      [title ?? video.title, description ?? video.description, thumbnail ?? video.thumbnail, visibility ?? video.visibility, id]
    );
    res.json({ message: 'Video updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update video' });
  }
});

// Report video for abuse
app.post('/api/videos/:id/report', ensureAuthenticated, async (req, res) => {
  try {
    const user = req.user;
    const { id } = req.params;
    const { reason } = req.body;
    if (!reason || !reason.trim()) return res.status(400).json({ error: 'Reason required' });
    await pool.query(
      'INSERT INTO video_reports (video_id, user_id, reason, created_at) VALUES ($1, $2, $3, NOW())',
      [id, user.id, reason]
    );
    res.json({ message: 'Report submitted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to report video' });
  }
});
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
// Entry point for the Express backend
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const { Pool } = require('pg');
const AWS = require('aws-sdk');
require('dotenv').config();

const app = express();
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());

// PostgreSQL setup
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    require: true,
    rejectUnauthorized: false,
  },
});

// AWS S3 setup
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

// OAuth setup (Google example)
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: '/auth/google/callback',
}, async (accessToken, refreshToken, profile, done) => {
  try {
    // Find or create user in DB
    const { id, displayName, emails, provider } = profile;
    const email = emails && emails[0] ? emails[0].value : null;
    let user = null;
    const result = await pool.query(
      'SELECT * FROM users WHERE oauth_provider = $1 AND oauth_id = $2',
      [provider, id]
    );
    if (result.rows.length > 0) {
      user = result.rows[0];
    } else {
      // Always create user with a unique placeholder username
      const placeholder = `user_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      const insert = await pool.query(
        'INSERT INTO users (oauth_provider, oauth_id, name, email, username) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [provider, id, displayName, email, placeholder]
      );
      user = insert.rows[0];
      // Automatically create 'The Stack' playlist for new user
      await pool.query(
        `INSERT INTO playlists (owner_id, name, type, description) VALUES ($1, $2, $3, $4)`,
        [user.id, 'The Stack', 'stack', 'Your personal Watch Later playlist (max 50 videos)']
      );
    }
    return done(null, user);
  } catch (err) {
    return done(err);
  }
}));

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

app.use(session({ secret: 'vizbyvybez', resave: false, saveUninitialized: true }));
app.use(passport.initialize());
app.use(passport.session());
// Middleware to check authentication
function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) return next();
  res.status(401).json({ error: 'Unauthorized' });
}
app.get('/api/profile/:username', async (req, res) => {
  try {
    const { username } = req.params;
  const userResult = await pool.query('SELECT id, username, name, email, avatar, bio, banner FROM users WHERE username = $1', [username]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const user = userResult.rows[0];
    const videosResult = await pool.query(
      'SELECT id, title, description, s3_key, created_at, thumbnail, visibility, scheduled_at, status FROM videos WHERE user_id = $1 ORDER BY created_at DESC',
      [user.id]
    );
    res.json({ user, videos: videosResult.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});
// Endpoint to get current user info (for frontend handle check)
app.get('/api/me', ensureAuthenticated, (req, res) => {
  // Only return safe user info
  const { id, username, name, email, avatar, bio, banner } = req.user;
  res.json({ id, username, name, email, avatar, bio, banner });
});

// Endpoint to set username (handle) after OAuth login
app.post('/api/set-username', ensureAuthenticated, async (req, res) => {
  try {
    const user = req.user;
    const { username } = req.body;
    if (!username || !/^\w{3,32}$/.test(username)) {
      return res.status(400).json({ error: 'Invalid username. Use 3-32 alphanumeric or underscore characters.' });
    }
    // Check if username is taken
    const exists = await pool.query('SELECT 1 FROM users WHERE username = $1', [username]);
    if (exists.rows.length > 0) {
      return res.status(409).json({ error: 'Username already taken.' });
    }
    // Set username for user
    await pool.query('UPDATE users SET username = $1 WHERE id = $2', [username, user.id]);
    res.json({ message: 'Username set successfully', username });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to set username' });
  }
});

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

app.use(session({ secret: 'vizbyvybez', resave: false, saveUninitialized: true }));
app.use(passport.initialize());
app.use(passport.session());

// Auth routes
app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
app.get('/auth/google/callback', passport.authenticate('google', { failureRedirect: '/' }), (req, res) => {
  res.redirect('http://localhost:3000/');
});

// --- Playlist Endpoints ---
// Create playlist
app.post('/api/playlists', ensureAuthenticated, async (req, res) => {
  try {
    const { name, type, description, tags, notes } = req.body;
    if (!['series', 'mixtape', 'stack', 'list'].includes(type)) {
      return res.status(400).json({ error: 'Invalid playlist type' });
    }
    const result = await pool.query(
      `INSERT INTO playlists (owner_id, name, type, description, tags, notes) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.user.id, name, type, description || '', tags || null, notes || null]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create playlist' });
  }
});

// Get all playlists for user
app.get('/api/playlists', ensureAuthenticated, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM playlists WHERE owner_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch playlists' });
  }
});

// Get a single playlist (with videos)
app.get('/api/playlists/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const playlistResult = await pool.query('SELECT * FROM playlists WHERE id = $1', [id]);
    if (playlistResult.rows.length === 0) return res.status(404).json({ error: 'Playlist not found' });
    const playlist = playlistResult.rows[0];
    const videosResult = await pool.query(
      `SELECT pv.*, v.title, v.thumbnail, v.s3_key, v.created_at FROM playlist_videos pv JOIN videos v ON pv.video_id = v.id WHERE pv.playlist_id = $1 ORDER BY pv.position ASC NULLS LAST, pv.added_at ASC`,
      [id]
    );
    res.json({ ...playlist, videos: videosResult.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch playlist' });
  }
});

// Add video to playlist
app.post('/api/playlists/:id/videos', ensureAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;
    const { video_id, position } = req.body;
    // Check playlist ownership for stack/list/series, allow collaborative for mixtape
    const playlist = await pool.query('SELECT * FROM playlists WHERE id = $1', [id]);
    if (playlist.rows.length === 0) return res.status(404).json({ error: 'Playlist not found' });
    if (playlist.rows[0].type !== 'mixtape' && playlist.rows[0].owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    await pool.query(
      `INSERT INTO playlist_videos (playlist_id, video_id, position, added_by) VALUES ($1, $2, $3, $4) ON CONFLICT (playlist_id, video_id) DO NOTHING`,
      [id, video_id, position || null, req.user.id]
    );
    res.json({ message: 'Video added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add video' });
  }
});

// Remove video from playlist
app.delete('/api/playlists/:id/videos/:video_id', ensureAuthenticated, async (req, res) => {
  try {
    const { id, video_id } = req.params;
    const playlist = await pool.query('SELECT * FROM playlists WHERE id = $1', [id]);
    if (playlist.rows.length === 0) return res.status(404).json({ error: 'Playlist not found' });
    if (playlist.rows[0].type !== 'mixtape' && playlist.rows[0].owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    await pool.query('DELETE FROM playlist_videos WHERE playlist_id = $1 AND video_id = $2', [id, video_id]);
    res.json({ message: 'Video removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove video' });
  }
});

// Reorder videos in playlist
app.patch('/api/playlists/:id/reorder', ensureAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;
    const { order } = req.body; // order: array of video_id in new order
    if (!Array.isArray(order)) return res.status(400).json({ error: 'Order must be an array of video IDs' });
    const playlist = await pool.query('SELECT * FROM playlists WHERE id = $1', [id]);
    if (playlist.rows.length === 0) return res.status(404).json({ error: 'Playlist not found' });
    if (playlist.rows[0].type !== 'mixtape' && playlist.rows[0].owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    // Update position for each video in the playlist
    for (let i = 0; i < order.length; i++) {
      await pool.query(
        'UPDATE playlist_videos SET position = $1 WHERE playlist_id = $2 AND video_id = $3',
        [i, id, order[i]]
      );
    }
    res.json({ message: 'Playlist reordered' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to reorder playlist' });
  }
});

// Update playlist (name, description, tags, notes)
app.put('/api/playlists/:id', ensureAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, tags, notes } = req.body;
    const playlist = await pool.query('SELECT * FROM playlists WHERE id = $1', [id]);
    if (playlist.rows.length === 0) return res.status(404).json({ error: 'Playlist not found' });
    if (playlist.rows[0].owner_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    await pool.query(
      `UPDATE playlists SET name = $1, description = $2, tags = $3, notes = $4, updated_at = NOW() WHERE id = $5`,
      [name, description, tags, notes, id]
    );
    res.json({ message: 'Playlist updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update playlist' });
  }
});

// Delete playlist
app.delete('/api/playlists/:id', ensureAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;
    const playlist = await pool.query('SELECT * FROM playlists WHERE id = $1', [id]);
    if (playlist.rows.length === 0) return res.status(404).json({ error: 'Playlist not found' });
    if (playlist.rows[0].owner_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    await pool.query('DELETE FROM playlists WHERE id = $1', [id]);
    res.json({ message: 'Playlist deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete playlist' });
  }
});
// --- Discover Shelves Endpoints ---
// Top Upvoted
app.get('/api/discover/top-upvoted', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name as user_name, u.username as user_username,
        COALESCE(SUM(CASE WHEN vt.vote = 1 THEN 1 WHEN vt.vote = -1 THEN -1 ELSE 0 END), 0) as vote_score,
        COUNT(DISTINCT vw.id) as views
       FROM videos v
       JOIN users u ON v.user_id = u.id
       LEFT JOIN votes vt ON vt.target_type = 'video' AND vt.target_id = v.id
       LEFT JOIN views vw ON vw.video_id = v.id
       GROUP BY v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name, u.username
       ORDER BY vote_score DESC, v.created_at DESC
       LIMIT 10`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch top upvoted' });
  }
});

// What my friends are doing (recent videos by friends)
app.get('/api/discover/friends', ensureAuthenticated, async (req, res) => {
  try {
    const user_id = req.user.id;
    const result = await pool.query(
      `SELECT v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name as user_name, u.username as user_username,
        COALESCE(SUM(CASE WHEN vt.vote = 1 THEN 1 WHEN vt.vote = -1 THEN -1 ELSE 0 END), 0) as vote_score,
        COUNT(DISTINCT vw.id) as views
       FROM videos v
       JOIN users u ON v.user_id = u.id
       JOIN friends f ON f.friend_id = v.user_id AND f.user_id = $1
       LEFT JOIN votes vt ON vt.target_type = 'video' AND vt.target_id = v.id
       LEFT JOIN views vw ON vw.video_id = v.id
       GROUP BY v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name, u.username
       ORDER BY v.created_at DESC
       LIMIT 10`, [user_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch friends shelf' });
  }
});

// Random
app.get('/api/discover/random', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name as user_name, u.username as user_username,
        COALESCE(SUM(CASE WHEN vt.vote = 1 THEN 1 WHEN vt.vote = -1 THEN -1 ELSE 0 END), 0) as vote_score,
        COUNT(DISTINCT vw.id) as views
       FROM videos v
       JOIN users u ON v.user_id = u.id
       LEFT JOIN votes vt ON vt.target_type = 'video' AND vt.target_id = v.id
       LEFT JOIN views vw ON vw.video_id = v.id
       GROUP BY v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name, u.username
       ORDER BY RANDOM()
       LIMIT 10`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch random shelf' });
  }
});

// Curated (for now, just most viewed)
app.get('/api/discover/curated', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name as user_name, u.username as user_username,
        COALESCE(SUM(CASE WHEN vt.vote = 1 THEN 1 WHEN vt.vote = -1 THEN -1 ELSE 0 END), 0) as vote_score,
        COUNT(DISTINCT vw.id) as views
       FROM videos v
       JOIN users u ON v.user_id = u.id
       LEFT JOIN votes vt ON vt.target_type = 'video' AND vt.target_id = v.id
       LEFT JOIN views vw ON vw.video_id = v.id
       GROUP BY v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name, u.username
       ORDER BY views DESC, v.created_at DESC
       LIMIT 10`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch curated shelf' });
  }
});

// Fresh (latest videos)
app.get('/api/discover/fresh', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name as user_name, u.username as user_username,
        COALESCE(SUM(CASE WHEN vt.vote = 1 THEN 1 WHEN vt.vote = -1 THEN -1 ELSE 0 END), 0) as vote_score,
        COUNT(DISTINCT vw.id) as views
       FROM videos v
       JOIN users u ON v.user_id = u.id
       LEFT JOIN votes vt ON vt.target_type = 'video' AND vt.target_id = v.id
       LEFT JOIN views vw ON vw.video_id = v.id
       GROUP BY v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name, u.username
       ORDER BY v.created_at DESC
       LIMIT 10`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch fresh shelf' });
  }
});

// --- Friends & Chat Endpoints ---
// Send a friend request
app.post('/api/friends/request', ensureAuthenticated, async (req, res) => {
  try {
    const sender_id = req.user.id;
    const { receiver_id } = req.body;
    if (!receiver_id) return res.status(400).json({ error: 'Missing receiver_id' });
    // Prevent duplicate or self requests
    if (receiver_id === sender_id) return res.status(400).json({ error: 'Cannot friend yourself' });
    const exists = await pool.query('SELECT 1 FROM friend_requests WHERE sender_id = $1 AND receiver_id = $2', [sender_id, receiver_id]);
    if (exists.rows.length > 0) return res.status(409).json({ error: 'Request already sent' });
    await pool.query('INSERT INTO friend_requests (sender_id, receiver_id) VALUES ($1, $2)', [sender_id, receiver_id]);
    res.json({ message: 'Friend request sent' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to send request' });
  }
});

// Accept a friend request
app.post('/api/friends/accept', ensureAuthenticated, async (req, res) => {
  try {
    const receiver_id = req.user.id;
    const { sender_id } = req.body;
    if (!sender_id) return res.status(400).json({ error: 'Missing sender_id' });
    // Update request status
    const result = await pool.query('UPDATE friend_requests SET status = $1 WHERE sender_id = $2 AND receiver_id = $3 RETURNING *', ['accepted', sender_id, receiver_id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Request not found' });
    // Add to friends table (bidirectional)
    await pool.query('INSERT INTO friends (user_id, friend_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [receiver_id, sender_id]);
    await pool.query('INSERT INTO friends (user_id, friend_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [sender_id, receiver_id]);
    res.json({ message: 'Friend request accepted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to accept request' });
  }
});

// Decline a friend request
app.post('/api/friends/decline', ensureAuthenticated, async (req, res) => {
  try {
    const receiver_id = req.user.id;
    const { sender_id } = req.body;
    if (!sender_id) return res.status(400).json({ error: 'Missing sender_id' });
    const result = await pool.query('UPDATE friend_requests SET status = $1 WHERE sender_id = $2 AND receiver_id = $3 RETURNING *', ['declined', sender_id, receiver_id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Request not found' });
    res.json({ message: 'Friend request declined' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to decline request' });
  }
});

// List current user's friends
app.get('/api/friends', ensureAuthenticated, async (req, res) => {
  try {
    const user_id = req.user.id;
    const result = await pool.query(
      `SELECT u.id, u.username, u.name FROM friends f JOIN users u ON f.friend_id = u.id WHERE f.user_id = $1`,
      [user_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch friends' });
  }
});

// List friend requests for current user
app.get('/api/friends/requests', ensureAuthenticated, async (req, res) => {
  try {
    const user_id = req.user.id;
    const result = await pool.query(
      `SELECT fr.id, fr.sender_id, u.username as sender_username, fr.status, fr.created_at
       FROM friend_requests fr JOIN users u ON fr.sender_id = u.id
       WHERE fr.receiver_id = $1 AND fr.status = 'pending'`,
      [user_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch requests' });
  }
});

// Send a chat message
app.post('/api/messages', ensureAuthenticated, async (req, res) => {
  try {
    const sender_id = req.user.id;
    const { receiver_id, content } = req.body;
    if (!receiver_id || !content) return res.status(400).json({ error: 'Missing receiver_id or content' });
    // Only allow messaging friends
    const isFriend = await pool.query('SELECT 1 FROM friends WHERE user_id = $1 AND friend_id = $2', [sender_id, receiver_id]);
    if (isFriend.rows.length === 0) return res.status(403).json({ error: 'Not friends' });
    await pool.query('INSERT INTO messages (sender_id, receiver_id, content) VALUES ($1, $2, $3)', [sender_id, receiver_id, content]);
    res.json({ message: 'Message sent' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Fetch chat messages between current user and a friend
app.get('/api/messages/:friend_id', ensureAuthenticated, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { friend_id } = req.params;
    // Only allow fetching if friends
    const isFriend = await pool.query('SELECT 1 FROM friends WHERE user_id = $1 AND friend_id = $2', [user_id, friend_id]);
    if (isFriend.rows.length === 0) return res.status(403).json({ error: 'Not friends' });
    const result = await pool.query(
      `SELECT * FROM messages WHERE (sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1) ORDER BY created_at ASC`,
      [user_id, friend_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// --- Views Endpoints ---
// Record a view if requirements are met
app.post('/api/views', ensureAuthenticated, async (req, res) => {
  try {
    const user = req.user;
    const { video_id, watched_seconds, video_duration } = req.body;
    if (!video_id || !watched_seconds || !video_duration) {
      return res.status(400).json({ error: 'Missing video_id, watched_seconds, or video_duration' });
    }
    // Only count as a view if:
    // 1. watched_seconds >= 120 (2 min), or
    // 2. video_duration < 180 and watched_seconds >= 0.25 * video_duration
    let isView = false;
    if (watched_seconds >= 120) isView = true;
    else if (video_duration < 180 && watched_seconds >= 0.25 * video_duration) isView = true;
    if (!isView) return res.status(200).json({ counted: false });
    // Only one view per user per video per day
    const today = new Date().toISOString().slice(0, 10);
    const exists = await pool.query(
      `SELECT 1 FROM views WHERE user_id = $1 AND video_id = $2 AND created_at::date = $3`,
      [user.id, video_id, today]
    );
    if (exists.rows.length > 0) return res.status(200).json({ counted: false });
    await pool.query(
      'INSERT INTO views (user_id, video_id, watched_seconds, video_duration, created_at) VALUES ($1, $2, $3, $4, NOW())',
      [user.id, video_id, watched_seconds, video_duration]
    );
    res.json({ counted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to record view' });
  }
});
// --- Comments Endpoints ---
// List comments for a video
app.get('/api/comments', async (req, res) => {
  try {
    const { video_id } = req.query;
    if (!video_id) return res.status(400).json({ error: 'Missing video_id' });
    const result = await pool.query(
      `SELECT c.id, c.text, c.created_at, u.username as user_username,
        COALESCE(SUM(CASE WHEN vt.value = 1 THEN 1 WHEN vt.value = -1 THEN -1 ELSE 0 END), 0) as vote_score
       FROM comments c
       JOIN users u ON c.user_id = u.id
       LEFT JOIN votes vt ON vt.target_type = 'comment' AND vt.target_id = c.id
       WHERE c.video_id = $1
       GROUP BY c.id, u.username, c.created_at, c.text
       ORDER BY c.created_at ASC`
      , [video_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// Add a comment to a video
app.post('/api/comments', ensureAuthenticated, async (req, res) => {
  try {
    const user = req.user;
    const { video_id, text } = req.body;
    if (!video_id || !text || !text.trim()) {
      return res.status(400).json({ error: 'Missing video_id or text' });
    }
    await pool.query(
      'INSERT INTO comments (user_id, video_id, text, created_at) VALUES ($1, $2, $3, NOW())',
      [user.id, video_id, text.trim()]
    );
    res.json({ message: 'Comment added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add comment' });
  }
});

// Update user settings (display name, handle, profile pic)
app.post('/api/settings', ensureAuthenticated, async (req, res) => {
  try {
    const user = req.user;
  const { name, username, profilePic, avatar, bio, banner } = req.body;
    if (!username || !/^\w{3,32}$/.test(username)) {
      return res.status(400).json({ error: 'Invalid username. Use 3-32 alphanumeric or underscore characters.' });
    }
    // Check if username is taken by another user
    const exists = await pool.query('SELECT 1 FROM users WHERE username = $1 AND id != $2', [username, user.id]);
    if (exists.rows.length > 0) {
      return res.status(409).json({ error: 'Username already taken.' });
    }
  await pool.query('UPDATE users SET name = $1, username = $2, profile_pic = $3, avatar = $4, bio = $5, banner = $6 WHERE id = $7', [name, username, profilePic, avatar, bio, banner, user.id]);
    res.json({ message: 'Settings updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Delete user account and all their videos
app.delete('/api/delete-account', ensureAuthenticated, async (req, res) => {
  try {
    const user = req.user;
    // Get all user's videos
    const videos = await pool.query('SELECT s3_key FROM videos WHERE user_id = $1', [user.id]);
    // Delete videos from S3
    for (const v of videos.rows) {
      try {
        await s3.deleteObject({ Bucket: process.env.AWS_S3_BUCKET, Key: v.s3_key }).promise();
      } catch (e) { /* ignore individual errors */ }
    }
    // Delete videos from DB
    await pool.query('DELETE FROM videos WHERE user_id = $1', [user.id]);
    // Delete user
    await pool.query('DELETE FROM users WHERE id = $1', [user.id]);
    if (typeof req.logout === 'function') {
      req.logout(function(err) {
        if (err) {
          console.error(err);
          return res.status(500).json({ error: 'Logout failed' });
        }
        res.json({ message: 'Account deleted' });
      });
    } else {
      res.json({ message: 'Account deleted' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});


// Video upload endpoint (placeholder)
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

// Video upload endpoint with auto-thumbnail
app.post('/api/upload', ensureAuthenticated, upload.single('video'), async (req, res) => {
  try {
    const user = req.user;
    const file = req.file;
    const { title, description, visibility, scheduled_at, status } = req.body;
    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    // Upload video to S3
    const s3Key = `videos/${user.id}/${Date.now()}_${file.originalname}`;
    await s3.upload({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: s3Key,
      Body: file.buffer,
      ContentType: file.mimetype,
    }).promise();

    // Save temp file for ffmpeg
    const tempVideoPath = path.join('/tmp', `${Date.now()}_${file.originalname}`);
    fs.writeFileSync(tempVideoPath, file.buffer);

    // Generate thumbnail using ffmpeg (first frame)
    const tempThumbPath = tempVideoPath + '.jpg';
    await new Promise((resolve, reject) => {
      const ffmpeg = spawn('ffmpeg', ['-y', '-i', tempVideoPath, '-ss', '00:00:01.000', '-vframes', '1', tempThumbPath]);
      ffmpeg.on('close', code => code === 0 ? resolve() : reject(new Error('ffmpeg failed')));
    });

    // Upload thumbnail to S3
    const thumbKey = `thumbnails/${user.id}/${Date.now()}_${file.originalname}.jpg`;
    const thumbBuffer = fs.readFileSync(tempThumbPath);
    await s3.upload({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: thumbKey,
      Body: thumbBuffer,
      ContentType: 'image/jpeg',
    }).promise();

    // Clean up temp files
    fs.unlinkSync(tempVideoPath);
    fs.unlinkSync(tempThumbPath);

    // Save video metadata in DB
    await pool.query(
      `INSERT INTO videos (user_id, s3_key, title, description, thumbnail, visibility, scheduled_at, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [user.id, s3Key, title, description, thumbKey, visibility || 'public', scheduled_at || null, status || 'draft']
    );

    res.json({ message: 'Video uploaded successfully', s3Key, thumbKey });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Upload failed' });
  }
});
// Get a single video by id (for /watch page)
app.get('/api/videos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT v.*, u.name as user_name, u.username as user_username
       FROM videos v
       JOIN users u ON v.user_id = u.id
       WHERE v.id = $1`,
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Video not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch video' });
  }
});

// Get latest videos for feed
app.get('/api/videos', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name as user_name, u.username as user_username
       FROM videos v
       JOIN users u ON v.user_id = u.id
       ORDER BY v.created_at DESC
       LIMIT 20`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

// Delete video endpoint (only owner can delete)
app.delete('/api/videos/:id', ensureAuthenticated, async (req, res) => {
  try {
    const user = req.user;
    const { id } = req.params;
    // Check video ownership
    const videoResult = await pool.query('SELECT * FROM videos WHERE id = $1', [id]);
    if (videoResult.rows.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }
    const video = videoResult.rows[0];
    if (video.user_id !== user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    // Delete from S3
    await s3.deleteObject({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: video.s3_key,
    }).promise();
    // Delete from DB
    await pool.query('DELETE FROM videos WHERE id = $1', [id]);
    res.json({ message: 'Video deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete video' });
  }
});

// Health check

// --- Voting Endpoints ---
// Vote on a video or comment
app.post('/api/vote', ensureAuthenticated, async (req, res) => {
  try {
    const user = req.user;
    const { target_type, target_id, value } = req.body;
    if (!['video', 'comment'].includes(target_type)) {
      return res.status(400).json({ error: 'Invalid target_type' });
    }
    if (![1, -1].includes(value)) {
      return res.status(400).json({ error: 'Invalid vote value' });
    }
    // Upsert vote
    await pool.query(
      `INSERT INTO votes (user_id, target_type, target_id, value)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, target_type, target_id)
       DO UPDATE SET value = $4`,
      [user.id, target_type, target_id, value]
    );
    res.json({ message: 'Vote recorded' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to record vote' });
  }
});

// Remove vote
app.delete('/api/vote', ensureAuthenticated, async (req, res) => {
  try {
    const user = req.user;
    const { target_type, target_id } = req.body;
    if (!['video', 'comment'].includes(target_type)) {
      return res.status(400).json({ error: 'Invalid target_type' });
    }
    await pool.query(
      `DELETE FROM votes WHERE user_id = $1 AND target_type = $2 AND target_id = $3`,
      [user.id, target_type, target_id]
    );
    res.json({ message: 'Vote removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove vote' });
  }
});

// --- Update video feed to include vote counts ---
// (Replace the /api/videos endpoint)
app.get('/api/videos', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT v.id, v.title, v.description, v.s3_key, v.created_at, v.thumbnail, v.visibility, v.scheduled_at, v.status, u.name as user_name, u.username as user_username,
        COALESCE(SUM(CASE WHEN vt.value = 1 THEN 1 WHEN vt.value = -1 THEN -1 ELSE 0 END), 0) as vote_score,
        COUNT(DISTINCT vw.id) as views
       FROM videos v
       JOIN users u ON v.user_id = u.id
       LEFT JOIN votes vt ON vt.target_type = 'video' AND vt.target_id = v.id
       LEFT JOIN views vw ON vw.video_id = v.id
       GROUP BY v.id, u.name, u.username
       ORDER BY v.created_at DESC
       LIMIT 20`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

// Get current user's vote for a video or comment
app.get('/api/vote', ensureAuthenticated, async (req, res) => {
  try {
    const user = req.user;
    const { target_type, target_id } = req.query;
    if (!['video', 'comment'].includes(target_type)) {
      return res.status(400).json({ error: 'Invalid target_type' });
    }
    const result = await pool.query(
      `SELECT value FROM votes WHERE user_id = $1 AND target_type = $2 AND target_id = $3`,
      [user.id, target_type, target_id]
    );
    if (result.rows.length === 0) {
      return res.json({ value: 0 });
    }
    res.json({ value: result.rows[0].value });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch vote' });
  }
});

app.get('/', (req, res) => res.send('Viz by Vybez backend running'));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
