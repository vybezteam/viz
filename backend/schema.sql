// Placeholder for PostgreSQL table creation
// Run these SQL commands in your database to set up initial tables
-- Table for video abuse reports
CREATE TABLE IF NOT EXISTS video_reports (
  id SERIAL PRIMARY KEY,
  video_id INTEGER REFERENCES videos(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  oauth_provider VARCHAR(50),
  oauth_id VARCHAR(255) UNIQUE,
  username VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(255),
  email VARCHAR(255) UNIQUE,
  avatar VARCHAR(255),
  bio TEXT,
  banner VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE videos (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  s3_key VARCHAR(255),
  title VARCHAR(255),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
