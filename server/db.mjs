import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SERVER_DIR = __dirname;
export const DATA_DIR = path.join(__dirname, 'data');
export const UPLOADS_DIR = path.join(__dirname, 'uploads');
export const DB_PATH = path.join(DATA_DIR, 'howlifeevolves.db');
const SECRET_PATH = path.join(DATA_DIR, '.session-secret');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function getSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  try {
    if (fs.existsSync(SECRET_PATH)) {
      const existing = fs.readFileSync(SECRET_PATH, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_PATH, generated, 'utf8');
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = getSessionSecret();

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

export function signToken(payload) {
  const body = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 14, // 14 days
  };
  const encoded = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  try {
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.userId !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createDb() {
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);
  initSchema(db);
  return db;
}

export function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tracks (
      id             TEXT PRIMARY KEY,
      volume_label   TEXT NOT NULL,
      title_en       TEXT NOT NULL,
      title_bn       TEXT NOT NULL,
      description_en TEXT NOT NULL,
      description_bn TEXT NOT NULL,
      badge          TEXT NOT NULL,
      sort_order     INTEGER NOT NULL DEFAULT 0,
      updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chapters (
      id                TEXT PRIMARY KEY,
      track_id          TEXT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
      number            INTEGER NOT NULL,
      level             TEXT NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
      estimated_minutes INTEGER NOT NULL CHECK (estimated_minutes > 0),
      data_en_json      TEXT NOT NULL,
      data_bn_json      TEXT NOT NULL,
      updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_chapters_track_num ON chapters (track_id, number);

    CREATE TABLE IF NOT EXISTS profiles (
      id            TEXT PRIMARY KEY,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      handle        TEXT NOT NULL UNIQUE,
      display_name  TEXT NOT NULL,
      bio           TEXT NOT NULL DEFAULT '',
      avatar_url    TEXT,
      avatar_color  TEXT NOT NULL DEFAULT '#0f766e',
      role          TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'blogger', 'admin')),
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id           TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
      theme             TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
      language          TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'bn')),
      font_size         INTEGER NOT NULL DEFAULT 15 CHECK (font_size BETWEEN 12 AND 22),
      graphics_scale    REAL NOT NULL DEFAULT 0.85 CHECK (graphics_scale BETWEEN 0.65 AND 1.20),
      depth_mode        TEXT NOT NULL DEFAULT 'student' CHECK (depth_mode IN ('beginner', 'student', 'researcher')),
      active_track      TEXT NOT NULL DEFAULT 'molbio',
      active_chapter_id TEXT NOT NULL DEFAULT 'molbio-ch1',
      updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chapter_progress (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id         TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      chapter_id      TEXT NOT NULL,
      is_completed    INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
      is_bookmarked   INTEGER NOT NULL DEFAULT 0 CHECK (is_bookmarked IN (0, 1)),
      reading_seconds INTEGER NOT NULL DEFAULT 0 CHECK (reading_seconds >= 0),
      completed_at    TEXT,
      last_read_at    TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, chapter_id)
    );

    CREATE INDEX IF NOT EXISTS idx_chapter_progress_user ON chapter_progress (user_id, last_read_at DESC);

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id          TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      chapter_id       TEXT NOT NULL,
      score            INTEGER NOT NULL CHECK (score >= 0),
      total            INTEGER NOT NULL CHECK (total > 0 AND score <= total),
      selected_answers TEXT NOT NULL DEFAULT '{}',
      updated_at       TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, chapter_id)
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      slug               TEXT PRIMARY KEY,
      author_id          TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      author_name        TEXT NOT NULL,
      category           TEXT NOT NULL CHECK (category IN ('evolution', 'bioinformatics')),
      series             TEXT,
      status             TEXT NOT NULL DEFAULT 'pending'
                         CHECK (status IN ('approved', 'pending', 'revision_requested', 'rejected')),
      review_note        TEXT,
      read_minutes       INTEGER NOT NULL DEFAULT 4 CHECK (read_minutes > 0),
      title_en           TEXT NOT NULL,
      title_bn           TEXT NOT NULL,
      excerpt_en         TEXT NOT NULL,
      excerpt_bn         TEXT NOT NULL,
      paragraphs_en_json TEXT NOT NULL DEFAULT '[]',
      paragraphs_bn_json TEXT NOT NULL DEFAULT '[]',
      html_en            TEXT,
      html_bn            TEXT,
      blocks_json        TEXT NOT NULL DEFAULT '[]',
      references_json    TEXT NOT NULL DEFAULT '[]',
      reference_urls_json TEXT NOT NULL DEFAULT '[]',
      related_chapter_id TEXT NOT NULL,
      related_label_en   TEXT NOT NULL DEFAULT '',
      related_label_bn   TEXT NOT NULL DEFAULT '',
      tags_en_json       TEXT NOT NULL DEFAULT '[]',
      tags_bn_json       TEXT NOT NULL DEFAULT '[]',
      published_at       TEXT,
      created_at         TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at         TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_blog_posts_status ON blog_posts (status, published_at DESC);

    CREATE TABLE IF NOT EXISTS commons_posts (
      id                   TEXT PRIMARY KEY,
      author_id            TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      author_name          TEXT NOT NULL,
      author_handle        TEXT NOT NULL,
      avatar_color         TEXT NOT NULL DEFAULT '#0f766e',
      kind                 TEXT NOT NULL CHECK (kind IN ('meme', 'reel', 'thought')),
      tag                  TEXT NOT NULL,
      media_url            TEXT,
      is_full_meme_image   INTEGER NOT NULL DEFAULT 0 CHECK (is_full_meme_image IN (0, 1)),
      source_credit        TEXT,
      source_url           TEXT,
      video_embed_url      TEXT,
      top_text             TEXT,
      bottom_text          TEXT,
      caption_en           TEXT NOT NULL,
      caption_bn           TEXT,
      science_breakdown_en TEXT,
      science_breakdown_bn TEXT,
      reel_slides_json     TEXT,
      chapter_id           TEXT,
      like_seed            INTEGER NOT NULL DEFAULT 1,
      brain_seed           INTEGER NOT NULL DEFAULT 1,
      created_at           TEXT NOT NULL DEFAULT (datetime('now')),
      deleted_at           TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_commons_active ON commons_posts (created_at DESC) WHERE deleted_at IS NULL;

    CREATE TABLE IF NOT EXISTS post_reactions (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id       TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      target_type   TEXT NOT NULL CHECK (target_type IN ('blog', 'commons', 'visual')),
      target_id     TEXT NOT NULL,
      reaction_type TEXT NOT NULL CHECK (reaction_type IN ('like', 'star', 'brain')),
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, target_type, target_id, reaction_type)
    );

    CREATE INDEX IF NOT EXISTS idx_reactions_target ON post_reactions (target_type, target_id);

    CREATE TABLE IF NOT EXISTS comments (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      author_id   TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL CHECK (target_type IN ('blog', 'commons', 'visual')),
      target_id   TEXT NOT NULL,
      parent_id   INTEGER REFERENCES comments(id) ON DELETE CASCADE,
      body        TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      deleted_at  TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_comments_target ON comments (target_type, target_id, created_at DESC) WHERE deleted_at IS NULL;

    CREATE TABLE IF NOT EXISTS follows (
      follower_id  TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      following_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (follower_id, following_id),
      CHECK (follower_id <> following_id)
    );

    CREATE TABLE IF NOT EXISTS poll_votes (
      user_id    TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      poll_id    TEXT NOT NULL,
      option_id  TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, poll_id)
    );

    CREATE TABLE IF NOT EXISTS story_views (
      user_id   TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      story_id  TEXT NOT NULL,
      viewed_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, story_id)
    );

    CREATE TABLE IF NOT EXISTS moderation_logs (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id    TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL CHECK (target_type IN ('blog', 'commons', 'comment', 'profile', 'chapter')),
      target_id   TEXT NOT NULL,
      action      TEXT NOT NULL,
      note        TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Migrate legacy SQLite DBs that still have the old category CHECK constraint or removed Volume 5 rows.
  const blogSchema = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'blog_posts'")
    .get();
  if (blogSchema?.sql && !blogSchema.sql.includes("'bioinformatics'")) {
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec(`
      CREATE TABLE blog_posts_migrated (
        slug                TEXT PRIMARY KEY,
        author_id           TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        author_name         TEXT NOT NULL,
        category            TEXT NOT NULL CHECK (category IN ('evolution', 'bioinformatics')),
        series              TEXT,
        status              TEXT NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('approved', 'pending', 'revision_requested', 'rejected')),
        review_note         TEXT,
        read_minutes        INTEGER NOT NULL DEFAULT 4 CHECK (read_minutes > 0),
        title_en            TEXT NOT NULL,
        title_bn            TEXT NOT NULL,
        excerpt_en          TEXT NOT NULL,
        excerpt_bn          TEXT NOT NULL,
        paragraphs_en_json  TEXT NOT NULL DEFAULT '[]',
        paragraphs_bn_json  TEXT NOT NULL DEFAULT '[]',
        html_en             TEXT,
        html_bn             TEXT,
        blocks_json         TEXT NOT NULL DEFAULT '[]',
        references_json     TEXT NOT NULL DEFAULT '[]',
        reference_urls_json TEXT NOT NULL DEFAULT '[]',
        related_chapter_id  TEXT NOT NULL,
        related_label_en    TEXT NOT NULL DEFAULT '',
        related_label_bn    TEXT NOT NULL DEFAULT '',
        tags_en_json        TEXT NOT NULL DEFAULT '[]',
        tags_bn_json        TEXT NOT NULL DEFAULT '[]',
        published_at        TEXT,
        created_at          TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO blog_posts_migrated (
        slug, author_id, author_name, category, series, status, review_note, read_minutes,
        title_en, title_bn, excerpt_en, excerpt_bn, paragraphs_en_json, paragraphs_bn_json,
        html_en, html_bn, blocks_json, references_json, reference_urls_json,
        related_chapter_id, related_label_en, related_label_bn, tags_en_json, tags_bn_json,
        published_at, created_at, updated_at
      )
      SELECT
        slug, author_id, author_name,
        CASE WHEN category = 'bioinformetrics' THEN 'bioinformatics' ELSE category END,
        series, status, review_note, read_minutes,
        title_en, title_bn, excerpt_en, excerpt_bn, paragraphs_en_json, paragraphs_bn_json,
        html_en, html_bn, blocks_json, references_json, reference_urls_json,
        related_chapter_id, related_label_en, related_label_bn, tags_en_json, tags_bn_json,
        published_at, created_at, updated_at
      FROM blog_posts;
      DROP TABLE blog_posts;
      ALTER TABLE blog_posts_migrated RENAME TO blog_posts;
      CREATE INDEX IF NOT EXISTS idx_blog_posts_status ON blog_posts (status, published_at DESC);
    `);
    db.exec('PRAGMA foreign_keys = ON;');
  }

  db.exec(`
    DELETE FROM chapters WHERE track_id = 'bioinformetrics' OR id LIKE 'bioinfm-%';
    DELETE FROM tracks WHERE id = 'bioinformetrics';
    DELETE FROM blog_posts WHERE slug = 'bioinformetrics-knowledge-evolution';
    UPDATE user_preferences SET active_track = 'bioinformatics' WHERE active_track = 'bioinformetrics';
    UPDATE user_preferences SET active_chapter_id = 'bioinfo-ch1' WHERE active_chapter_id LIKE 'bioinfm-%';
  `);
}
