import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDb, hashPassword, signToken, UPLOADS_DIR, verifyPassword, verifyToken } from './db.mjs';
import { runSeed } from './seed.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.join(projectRoot, 'dist');

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.PORT ? '0.0.0.0' : '127.0.0.1';
const MAX_BODY_BYTES = 22 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

const MIME_BY_EXT = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon',
};

const ALLOWED_UPLOAD_MIMES = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

const DEMO_ACCOUNT_IDS = new Set([
  'admin-1',
  'blogger-1',
  'student-1',
  'member-2',
  'member-3',
  'member-4',
]);

const db = createDb();

// Automatically seed database on first launch if empty
const existingTracks = db.prepare('SELECT count(*) as c FROM tracks').get().c;
if (existingTracks === 0) {
  await runSeed();
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getAuthProfile(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) return null;
  const row = db
    .prepare('SELECT id, email, handle, display_name, bio, avatar_url, avatar_color, role, created_at FROM profiles WHERE id = ?')
    .get(payload.userId);
  return row ?? null;
}

function profileToActor(row) {
  return {
    id: row.id,
    name: row.display_name,
    handle: row.handle,
    bio: row.bio,
    avatarColor: row.avatar_color,
    email: row.email,
    role: row.role,
  };
}

function profileToPublicAccount(row) {
  return {
    id: row.id,
    name: row.display_name,
    handle: row.handle,
    bio: row.bio,
    avatarColor: row.avatar_color,
    email: row.email,
    password: '',
    role: row.role,
    createdAt: String(row.created_at).slice(0, 10),
  };
}

function parseJsonSafe(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function mapTrackRow(row, lang) {
  const isBn = lang === 'bn';
  return {
    id: row.id,
    volumeLabel: row.volume_label,
    title: isBn ? row.title_bn : row.title_en,
    englishTitle: row.title_en,
    description: isBn ? row.description_bn : row.description_en,
    badge: row.badge,
  };
}

function mapChapterRow(row, lang) {
  const raw = lang === 'bn' ? row.data_bn_json : row.data_en_json;
  const parsed = parseJsonSafe(raw, null) ?? parseJsonSafe(row.data_en_json, {});
  return {
    ...parsed,
    id: row.id,
    trackId: row.track_id,
    number: row.number,
    level: row.level,
    estimatedMinutes: row.estimated_minutes,
  };
}

function mapBlogRow(row) {
  return {
    id: row.slug,
    date: String(row.published_at || row.created_at).slice(0, 10),
    readMinutes: row.read_minutes,
    category: row.category === 'bioinformetrics' ? 'bioinformatics' : row.category,
    series: row.series ?? undefined,
    title: row.title_en,
    titleBn: row.title_bn,
    excerpt: row.excerpt_en,
    excerptBn: row.excerpt_bn,
    paragraphs: parseJsonSafe(row.paragraphs_en_json, []),
    paragraphsBn: parseJsonSafe(row.paragraphs_bn_json, []),
    htmlEn: row.html_en ?? undefined,
    htmlBn: row.html_bn ?? undefined,
    blocks: parseJsonSafe(row.blocks_json, []),
    authorId: row.author_id,
    authorName: row.author_name,
    status: row.status,
    reviewNote: row.review_note ?? undefined,
    references: parseJsonSafe(row.references_json, []),
    referenceUrls: parseJsonSafe(row.reference_urls_json, []),
    relatedChapterId: row.related_chapter_id,
    relatedLabel: row.related_label_en || row.related_chapter_id,
    relatedLabelBn: row.related_label_bn || row.related_chapter_id,
    tags: parseJsonSafe(row.tags_en_json, []),
    tagsBn: parseJsonSafe(row.tags_bn_json, []),
  };
}

function mapCommonsRow(row, lang) {
  const isBn = lang === 'bn';
  const caption = (isBn && row.caption_bn) || row.caption_en;
  const scienceBreakdown =
    (isBn && row.science_breakdown_bn) || row.science_breakdown_en || undefined;
  return {
    id: row.id,
    kind: row.kind,
    authorId: row.author_id,
    authorName: row.author_name,
    authorHandle: row.author_handle,
    avatarColor: row.avatar_color,
    createdAt: String(row.created_at).slice(0, 10),
    tag: row.tag,
    image: row.media_url ?? undefined,
    isFullMemeImage: row.is_full_meme_image === 1,
    sourceCredit: row.source_credit ?? undefined,
    sourceUrl: row.source_url ?? undefined,
    videoEmbedUrl: row.video_embed_url ?? undefined,
    topText: row.top_text ?? undefined,
    bottomText: row.bottom_text ?? undefined,
    caption,
    scienceBreakdown,
    chapterId: row.chapter_id ?? undefined,
    likeSeed: row.like_seed,
    brainSeed: row.brain_seed,
    reelSlides: parseJsonSafe(row.reel_slides_json, undefined),
    isUserCreated: true,
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    });
    res.end();
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
  const pathname = reqUrl.pathname;
  const method = req.method || 'GET';

  try {
    // ------------------------------------------------------------------
    // 1. HEALTH CHECK
    // ------------------------------------------------------------------
    if (pathname === '/api/health' && method === 'GET') {
      const counts = {
        tracks: db.prepare('SELECT count(*) as c FROM tracks').get().c,
        chapters: db.prepare('SELECT count(*) as c FROM chapters').get().c,
        profiles: db.prepare('SELECT count(*) as c FROM profiles').get().c,
        blogs: db.prepare('SELECT count(*) as c FROM blog_posts').get().c,
        commons: db.prepare('SELECT count(*) as c FROM commons_posts WHERE deleted_at IS NULL').get().c,
      };
      return sendJson(res, 200, { ok: true, engine: 'sqlite', counts });
    }

    // ------------------------------------------------------------------
    // 2. AUTH & PROFILES
    // ------------------------------------------------------------------
    if (pathname === '/api/auth/register' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const role = body.role === 'blogger' ? 'blogger' : 'member';
      if (!name || !email || password.length < 4) {
        return sendJson(res, 400, { ok: false, error: 'Name, email, and 4+ char password required.' });
      }
      const existingEmail = db.prepare('SELECT id FROM profiles WHERE lower(email) = ?').get(email);
      if (existingEmail) {
        return sendJson(res, 409, { ok: false, error: 'An account with this email already exists.' });
      }
      const rawHandle = String(body.handle || '').trim().replace(/^@+/, '');
      let cleanHandle = `@${(rawHandle || name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'member')}`;
      const existingHandle = db.prepare('SELECT id FROM profiles WHERE lower(handle) = ?').get(cleanHandle.toLowerCase());
      if (existingHandle) {
        cleanHandle = `${cleanHandle}_${crypto.randomBytes(2).toString('hex')}`;
      }
      const id = `user-${crypto.randomUUID().slice(0, 12)}`;
      const bio = String(body.bio || '').trim() || 'Learning evolution through interactive memes & simulations.';
      const palette = ['#0f766e', '#0284c7', '#d97706', '#e11d48', '#4f46e5'];
      const profileCount = db.prepare('SELECT count(*) as c FROM profiles').get().c;
      const avatarColor = palette[profileCount % palette.length];

      db.prepare(`
        INSERT INTO profiles (id, email, password_hash, handle, display_name, bio, avatar_color, role)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, email, hashPassword(password), cleanHandle, name, bio, avatarColor, role);
      db.prepare('INSERT INTO user_preferences (user_id) VALUES (?)').run(id);

      const created = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id);
      const token = signToken({ userId: id, role });
      return sendJson(res, 201, {
        ok: true,
        token,
        actor: profileToActor(created),
        account: profileToPublicAccount(created),
      });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const row = db.prepare('SELECT * FROM profiles WHERE lower(email) = ?').get(email);
      if (!row || !verifyPassword(password, row.password_hash)) {
        return sendJson(res, 401, { ok: false, error: 'Invalid email or password.' });
      }
      const token = signToken({ userId: row.id, role: row.role });
      return sendJson(res, 200, { ok: true, token, actor: profileToActor(row) });
    }

    if (pathname === '/api/auth/demo' && method === 'POST') {
      if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SWITCH !== 'true') {
        return sendJson(res, 403, { ok: false, error: 'Demo switch disabled in production.' });
      }
      const body = await readJsonBody(req);
      let row = null;
      if (body.userId && DEMO_ACCOUNT_IDS.has(String(body.userId))) {
        row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(String(body.userId));
      } else if (body.role) {
        row = db
          .prepare("SELECT * FROM profiles WHERE role = ? AND id IN ('admin-1','blogger-1','student-1','member-2','member-3','member-4') LIMIT 1")
          .get(String(body.role));
      }
      if (!row) {
        return sendJson(res, 404, { ok: false, error: 'Starter demo profile not found.' });
      }
      const token = signToken({ userId: row.id, role: row.role });
      return sendJson(res, 200, { ok: true, token, actor: profileToActor(row) });
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Not signed in.' });
      return sendJson(res, 200, { ok: true, actor: profileToActor(me) });
    }

    if (pathname === '/api/profiles' && method === 'GET') {
      const rows = db
        .prepare('SELECT id, email, handle, display_name, bio, avatar_url, avatar_color, role, created_at FROM profiles ORDER BY created_at ASC')
        .all();
      return sendJson(res, 200, { ok: true, accounts: rows.map(profileToPublicAccount) });
    }

    // ------------------------------------------------------------------
    // 3. DYNAMIC TEXTBOOK CURRICULUM & ADMIN CHAPTER CMS
    // ------------------------------------------------------------------
    if (pathname === '/api/curriculum' && method === 'GET') {
      const lang = reqUrl.searchParams.get('lang') === 'bn' ? 'bn' : 'en';
      const trackRows = db.prepare('SELECT * FROM tracks ORDER BY sort_order ASC').all();
      const chapterRows = db.prepare('SELECT * FROM chapters ORDER BY number ASC').all();
      return sendJson(res, 200, {
        ok: true,
        tracks: trackRows.map((t) => mapTrackRow(t, lang)),
        chapters: chapterRows.map((c) => mapChapterRow(c, lang)),
      });
    }

    if (pathname.startsWith('/api/chapters/') && method === 'GET') {
      const id = decodeURIComponent(pathname.slice('/api/chapters/'.length));
      const lang = reqUrl.searchParams.get('lang') === 'bn' ? 'bn' : 'en';
      const row = db.prepare('SELECT * FROM chapters WHERE id = ?').get(id);
      if (!row) return sendJson(res, 404, { ok: false, error: 'Chapter not found.' });
      return sendJson(res, 200, { ok: true, chapter: mapChapterRow(row, lang) });
    }

    if (pathname.startsWith('/api/chapters/') && method === 'PUT') {
      const me = getAuthProfile(req);
      if (!me || me.role !== 'admin') {
        return sendJson(res, 403, { ok: false, error: 'Admin access required to edit chapters.' });
      }
      const id = decodeURIComponent(pathname.slice('/api/chapters/'.length));
      const row = db.prepare('SELECT * FROM chapters WHERE id = ?').get(id);
      if (!row) return sendJson(res, 404, { ok: false, error: 'Chapter not found.' });

      const body = await readJsonBody(req);
      const targetLang = body.lang === 'bn' ? 'bn' : 'en';
      const currentJson = parseJsonSafe(
        targetLang === 'bn' ? row.data_bn_json : row.data_en_json,
        {}
      );

      const updatedChapter = {
        ...currentJson,
        title: body.title !== undefined ? String(body.title) : currentJson.title,
        shortTitle: body.shortTitle !== undefined ? String(body.shortTitle) : currentJson.shortTitle,
        subtitle: body.subtitle !== undefined ? String(body.subtitle) : currentJson.subtitle,
        analogy: {
          ...(currentJson.analogy ?? {}),
          ...(body.analogyTitle !== undefined ? { title: String(body.analogyTitle) } : {}),
          ...(body.analogyStory !== undefined ? { story: String(body.analogyStory) } : {}),
          ...(body.analogyKeyTakeaway !== undefined
            ? { keyTakeaway: String(body.analogyKeyTakeaway) }
            : {}),
        },
        coreConcept: {
          ...(currentJson.coreConcept ?? {}),
          ...(body.coreSummary !== undefined ? { summary: String(body.coreSummary) } : {}),
        },
      };

      const nextLevel =
        body.level && ['beginner', 'intermediate', 'advanced'].includes(String(body.level))
          ? String(body.level)
          : row.level;
      const nextMinutes =
        typeof body.estimatedMinutes === 'number' && body.estimatedMinutes > 0
          ? Math.round(body.estimatedMinutes)
          : row.estimated_minutes;

      updatedChapter.level = nextLevel;
      updatedChapter.estimatedMinutes = nextMinutes;

      if (targetLang === 'bn') {
        db.prepare(
          "UPDATE chapters SET level = ?, estimated_minutes = ?, data_bn_json = ?, updated_at = datetime('now') WHERE id = ?"
        ).run(nextLevel, nextMinutes, JSON.stringify(updatedChapter), id);
      } else {
        db.prepare(
          "UPDATE chapters SET level = ?, estimated_minutes = ?, data_en_json = ?, updated_at = datetime('now') WHERE id = ?"
        ).run(nextLevel, nextMinutes, JSON.stringify(updatedChapter), id);
      }

      db.prepare(
        "INSERT INTO moderation_logs (actor_id, target_type, target_id, action, note) VALUES (?, 'chapter', ?, ?, ?)"
      ).run(me.id, id, `update:${targetLang}`, `Updated ${updatedChapter.title}`);

      const fresh = db.prepare('SELECT * FROM chapters WHERE id = ?').get(id);
      return sendJson(res, 200, { ok: true, chapter: mapChapterRow(fresh, targetLang) });
    }

    // ------------------------------------------------------------------
    // 4. PROGRESS, PREFERENCES & READING TIME
    // ------------------------------------------------------------------
    if (pathname === '/api/progress' && method === 'GET') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in required.' });
      const prefs = db.prepare('SELECT * FROM user_preferences WHERE user_id = ?').get(me.id);
      const chRows = db.prepare('SELECT * FROM chapter_progress WHERE user_id = ?').all(me.id);
      const quizRows = db.prepare('SELECT * FROM quiz_attempts WHERE user_id = ?').all(me.id);

      const completedChapters = chRows.filter((r) => r.is_completed === 1).map((r) => r.chapter_id);
      const bookmarks = chRows.filter((r) => r.is_bookmarked === 1).map((r) => r.chapter_id);
      const quizScores = {};
      for (const q of quizRows) {
        quizScores[q.chapter_id] = {
          score: q.score,
          total: q.total,
          selectedAnswers: parseJsonSafe(q.selected_answers, {}),
        };
      }
      const byItemSeconds = {};
      let totalSeconds = 0;
      for (const r of chRows) {
        if (r.reading_seconds > 0) {
          byItemSeconds[r.chapter_id] = r.reading_seconds;
          totalSeconds += r.reading_seconds;
        }
      }

      return sendJson(res, 200, {
        ok: true,
        progress: {
          completedChapters,
          bookmarks,
          quizScores,
          activeTrack: prefs?.active_track ?? 'molbio',
          activeChapterId: prefs?.active_chapter_id ?? 'molbio-ch1',
          theme: prefs?.theme === 'dark' ? 'dark' : 'light',
          fontSize: prefs?.font_size ?? 15,
          graphicsScale: prefs?.graphics_scale ?? 0.85,
          language: prefs?.language === 'bn' ? 'bn' : 'en',
          depthMode: prefs?.depth_mode ?? 'student',
        },
        readingStats: { totalSeconds, byItemSeconds },
      });
    }

    if (pathname === '/api/progress' && method === 'PUT') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in required.' });
      const body = await readJsonBody(req);
      const prog = body.progress || {};

      db.prepare(`
        INSERT INTO user_preferences (user_id, theme, language, font_size, graphics_scale, depth_mode, active_track, active_chapter_id, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(user_id) DO UPDATE SET
          theme = excluded.theme,
          language = excluded.language,
          font_size = excluded.font_size,
          graphics_scale = excluded.graphics_scale,
          depth_mode = excluded.depth_mode,
          active_track = excluded.active_track,
          active_chapter_id = excluded.active_chapter_id,
          updated_at = datetime('now')
      `).run(
        me.id,
        prog.theme === 'dark' ? 'dark' : 'light',
        prog.language === 'bn' ? 'bn' : 'en',
        Math.max(12, Math.min(22, Number(prog.fontSize || 15))),
        Math.max(0.65, Math.min(1.2, Number(prog.graphicsScale || 0.85))),
        ['beginner', 'student', 'researcher'].includes(prog.depthMode) ? prog.depthMode : 'student',
        prog.activeTrack || 'molbio',
        prog.activeChapterId || 'molbio-ch1'
      );

      const completed = Array.isArray(prog.completedChapters) ? prog.completedChapters : [];
      const bookmarks = Array.isArray(prog.bookmarks) ? prog.bookmarks : [];
      const allChapterIds = Array.from(new Set([...completed, ...bookmarks, prog.activeChapterId])).filter(Boolean);

      const upsertChap = db.prepare(`
        INSERT INTO chapter_progress (user_id, chapter_id, is_completed, is_bookmarked, completed_at, last_read_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(user_id, chapter_id) DO UPDATE SET
          is_completed = excluded.is_completed,
          is_bookmarked = excluded.is_bookmarked,
          completed_at = COALESCE(chapter_progress.completed_at, excluded.completed_at),
          last_read_at = datetime('now')
      `);
      for (const chId of allChapterIds) {
        const isDone = completed.includes(chId) ? 1 : 0;
        const isBook = bookmarks.includes(chId) ? 1 : 0;
        upsertChap.run(me.id, chId, isDone, isBook, isDone ? new Date().toISOString() : null);
      }

      const quizEntries = Object.entries(prog.quizScores || {});
      const upsertQuiz = db.prepare(`
        INSERT INTO quiz_attempts (user_id, chapter_id, score, total, selected_answers, updated_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(user_id, chapter_id) DO UPDATE SET
          score = excluded.score,
          total = excluded.total,
          selected_answers = excluded.selected_answers,
          updated_at = datetime('now')
      `);
      for (const [chId, q] of quizEntries) {
        const total = Math.max(1, Number(q.total || 4));
        const score = Math.max(0, Math.min(total, Number(q.score || 0)));
        upsertQuiz.run(me.id, chId, score, total, JSON.stringify(q.selectedAnswers || {}));
      }

      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/reading-time' && method === 'POST') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in required.' });
      const body = await readJsonBody(req);
      const chapterId = String(body.chapterId || '');
      const readingSeconds = Math.max(0, Math.floor(Number(body.readingSeconds || 0)));
      if (!chapterId) return sendJson(res, 400, { ok: false, error: 'chapterId required.' });
      db.prepare(`
        INSERT INTO chapter_progress (user_id, chapter_id, reading_seconds, last_read_at)
        VALUES (?, ?, ?, datetime('now'))
        ON CONFLICT(user_id, chapter_id) DO UPDATE SET
          reading_seconds = MAX(chapter_progress.reading_seconds, excluded.reading_seconds),
          last_read_at = datetime('now')
      `).run(me.id, chapterId, readingSeconds);
      return sendJson(res, 200, { ok: true });
    }

    // ------------------------------------------------------------------
    // 5. BLOG POSTS & MODERATION
    // ------------------------------------------------------------------
    if (pathname === '/api/blogs' && method === 'GET') {
      const me = getAuthProfile(req);
      let rows;
      if (me?.role === 'admin') {
        rows = db.prepare('SELECT * FROM blog_posts ORDER BY COALESCE(published_at, created_at) DESC').all();
      } else if (me) {
        rows = db
          .prepare("SELECT * FROM blog_posts WHERE status = 'approved' OR author_id = ? ORDER BY COALESCE(published_at, created_at) DESC")
          .all(me.id);
      } else {
        rows = db
          .prepare("SELECT * FROM blog_posts WHERE status = 'approved' ORDER BY COALESCE(published_at, created_at) DESC")
          .all();
      }
      return sendJson(res, 200, { ok: true, posts: rows.map(mapBlogRow) });
    }

    if (pathname === '/api/blogs' && method === 'POST') {
      const me = getAuthProfile(req);
      if (!me || (me.role !== 'blogger' && me.role !== 'admin')) {
        return sendJson(res, 403, { ok: false, error: 'Blogger or admin role required.' });
      }
      const post = await readJsonBody(req);
      if (!post.id || !post.title) {
        return sendJson(res, 400, { ok: false, error: 'Post slug id and title required.' });
      }
      const status = me.role === 'admin' ? post.status || 'approved' : post.status || 'pending';
      db.prepare(`
        INSERT INTO blog_posts (
          slug, author_id, author_name, category, series, status, review_note, read_minutes,
          title_en, title_bn, excerpt_en, excerpt_bn, paragraphs_en_json, paragraphs_bn_json,
          html_en, html_bn, blocks_json, references_json, reference_urls_json,
          related_chapter_id, related_label_en, related_label_bn, tags_en_json, tags_bn_json,
          published_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(slug) DO UPDATE SET
          category = excluded.category,
          series = excluded.series,
          status = excluded.status,
          review_note = excluded.review_note,
          read_minutes = excluded.read_minutes,
          title_en = excluded.title_en,
          title_bn = excluded.title_bn,
          excerpt_en = excluded.excerpt_en,
          excerpt_bn = excluded.excerpt_bn,
          paragraphs_en_json = excluded.paragraphs_en_json,
          paragraphs_bn_json = excluded.paragraphs_bn_json,
          html_en = excluded.html_en,
          html_bn = excluded.html_bn,
          blocks_json = excluded.blocks_json,
          references_json = excluded.references_json,
          reference_urls_json = excluded.reference_urls_json,
          related_chapter_id = excluded.related_chapter_id,
          related_label_en = excluded.related_label_en,
          related_label_bn = excluded.related_label_bn,
          tags_en_json = excluded.tags_en_json,
          tags_bn_json = excluded.tags_bn_json,
          published_at = COALESCE(blog_posts.published_at, excluded.published_at),
          updated_at = datetime('now')
      `).run(
        String(post.id),
        me.id,
        post.authorName || me.display_name,
        post.category === 'bioinformatics' || post.category === 'bioinformetrics'
          ? 'bioinformatics'
          : 'evolution',
        post.series ?? null,
        status,
        post.reviewNote ?? null,
        Math.max(1, Number(post.readMinutes || 4)),
        String(post.title),
        String(post.titleBn || post.title),
        String(post.excerpt || ''),
        String(post.excerptBn || post.excerpt || ''),
        JSON.stringify(post.paragraphs || []),
        JSON.stringify(post.paragraphsBn || []),
        post.htmlEn ?? null,
        post.htmlBn ?? null,
        JSON.stringify(post.blocks || []),
        JSON.stringify(post.references || []),
        JSON.stringify(post.referenceUrls || []),
        String(post.relatedChapterId || 'molbio-ch1'),
        String(post.relatedLabel || post.relatedChapterId || 'Chapter'),
        String(post.relatedLabelBn || post.relatedChapterId || 'অধ্যায়'),
        JSON.stringify(post.tags || []),
        JSON.stringify(post.tagsBn || []),
        status === 'approved' ? new Date().toISOString() : null
      );

      const saved = db.prepare('SELECT * FROM blog_posts WHERE slug = ?').get(String(post.id));
      return sendJson(res, 200, { ok: true, post: mapBlogRow(saved) });
    }

    if (pathname.startsWith('/api/blogs/') && pathname.endsWith('/status') && method === 'PATCH') {
      const me = getAuthProfile(req);
      if (!me || me.role !== 'admin') {
        return sendJson(res, 403, { ok: false, error: 'Admin access required.' });
      }
      const slug = decodeURIComponent(pathname.slice('/api/blogs/'.length, -'/status'.length));
      const body = await readJsonBody(req);
      const status = String(body.status || 'pending');
      if (!['approved', 'pending', 'revision_requested', 'rejected'].includes(status)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid status.' });
      }
      const reviewNote = body.reviewNote !== undefined ? String(body.reviewNote) : null;
      db.prepare(`
        UPDATE blog_posts SET
          status = ?,
          review_note = COALESCE(?, review_note),
          published_at = CASE WHEN ? = 'approved' AND published_at IS NULL THEN datetime('now') ELSE published_at END,
          updated_at = datetime('now')
        WHERE slug = ?
      `).run(status, reviewNote, status, slug);

      db.prepare(
        "INSERT INTO moderation_logs (actor_id, target_type, target_id, action, note) VALUES (?, 'blog', ?, ?, ?)"
      ).run(me.id, slug, `status:${status}`, reviewNote);

      return sendJson(res, 200, { ok: true });
    }

    if (pathname.startsWith('/api/blogs/') && method === 'DELETE') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in required.' });
      const slug = decodeURIComponent(pathname.slice('/api/blogs/'.length));
      const existing = db.prepare('SELECT author_id FROM blog_posts WHERE slug = ?').get(slug);
      if (!existing) return sendJson(res, 404, { ok: false, error: 'Post not found.' });
      if (me.role !== 'admin' && existing.author_id !== me.id) {
        return sendJson(res, 403, { ok: false, error: 'Not allowed.' });
      }
      db.prepare('DELETE FROM blog_posts WHERE slug = ?').run(slug);
      return sendJson(res, 200, { ok: true });
    }

    // ------------------------------------------------------------------
    // 6. EVOCOMMONS (MEMES, REELS, THOUGHTS) & FILE UPLOADS
    // ------------------------------------------------------------------
    if (pathname === '/api/commons' && method === 'GET') {
      const lang = reqUrl.searchParams.get('lang') === 'bn' ? 'bn' : 'en';
      const rows = db
        .prepare('SELECT * FROM commons_posts WHERE deleted_at IS NULL ORDER BY created_at DESC, rowid DESC LIMIT 120')
        .all();
      return sendJson(res, 200, { ok: true, posts: rows.map((r) => mapCommonsRow(r, lang)) });
    }

    if (pathname === '/api/commons' && method === 'POST') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in to post to EvoCommons.' });
      const body = await readJsonBody(req);
      const id = `post-${crypto.randomUUID().slice(0, 10)}`;
      const lang = body.lang === 'bn' ? 'bn' : 'en';
      const kind = ['meme', 'reel', 'thought'].includes(body.kind) ? body.kind : 'meme';
      const caption = String(body.caption || '').trim();
      if (!caption) return sendJson(res, 400, { ok: false, error: 'Caption required.' });

      db.prepare(`
        INSERT INTO commons_posts (
          id, author_id, author_name, author_handle, avatar_color, kind, tag,
          media_url, is_full_meme_image, source_credit, source_url, video_embed_url,
          top_text, bottom_text, caption_en, caption_bn, science_breakdown_en, science_breakdown_bn,
          reel_slides_json, chapter_id, like_seed, brain_seed
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
      `).run(
        id,
        me.id,
        me.display_name,
        me.handle,
        me.avatar_color,
        kind,
        String(body.tag || '#NaturalSelection'),
        body.image ?? null,
        body.isFullMemeImage ? 1 : 0,
        body.sourceCredit ?? null,
        body.sourceUrl ?? null,
        body.videoEmbedUrl ?? null,
        body.topText ?? null,
        body.bottomText ?? null,
        caption,
        lang === 'bn' ? caption : null,
        body.scienceBreakdown ?? null,
        lang === 'bn' ? (body.scienceBreakdown ?? null) : null,
        body.reelSlides ? JSON.stringify(body.reelSlides) : null,
        body.chapterId ?? 'evo-ch1'
      );

      const saved = db.prepare('SELECT * FROM commons_posts WHERE id = ?').get(id);
      return sendJson(res, 201, { ok: true, post: mapCommonsRow(saved, lang) });
    }

    if (pathname.startsWith('/api/commons/') && method === 'DELETE') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in required.' });
      const id = decodeURIComponent(pathname.slice('/api/commons/'.length));
      const existing = db.prepare('SELECT author_id FROM commons_posts WHERE id = ? AND deleted_at IS NULL').get(id);
      if (!existing) return sendJson(res, 404, { ok: false, error: 'Post not found.' });
      if (me.role !== 'admin' && existing.author_id !== me.id) {
        return sendJson(res, 403, { ok: false, error: 'Not allowed.' });
      }
      db.prepare("UPDATE commons_posts SET deleted_at = datetime('now') WHERE id = ?").run(id);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/uploads' && method === 'POST') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in to upload files.' });
      const body = await readJsonBody(req);
      const dataUrl = String(body.dataUrl || '');
      const match = dataUrl.match(/^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        return sendJson(res, 400, { ok: false, error: 'Invalid base64 data URL.' });
      }
      const mime = match[1].toLowerCase();
      const ext = ALLOWED_UPLOAD_MIMES[mime];
      if (!ext) {
        return sendJson(res, 415, { ok: false, error: 'Unsupported media file type.' });
      }
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length > MAX_UPLOAD_BYTES) {
        return sendJson(res, 413, { ok: false, error: 'File exceeds 15 MB limit.' });
      }
      const filename = `${me.id.slice(0, 12)}-${crypto.randomUUID().slice(0, 10)}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
      return sendJson(res, 201, { ok: true, url: `/uploads/${filename}` });
    }

    if (pathname.startsWith('/uploads/') && method === 'GET') {
      const safeName = path.basename(decodeURIComponent(pathname.slice('/uploads/'.length)));
      const fullPath = path.join(UPLOADS_DIR, safeName);
      if (!fs.existsSync(fullPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(safeName).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_BY_EXT[ext] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000',
      });
      fs.createReadStream(fullPath).pipe(res);
      return;
    }

    // ------------------------------------------------------------------
    // 7. ENGAGEMENTS (REACTIONS, COMMENTS, FOLLOWS, POLLS, STORIES)
    // ------------------------------------------------------------------
    if (pathname === '/api/engagements' && method === 'GET') {
      const reactRows = db.prepare('SELECT user_id, target_id, reaction_type FROM post_reactions').all();
      const cmtRows = db
        .prepare(`
          SELECT c.id, c.target_id, c.body, c.created_at, p.display_name, p.role
          FROM comments c
          JOIN profiles p ON p.id = c.author_id
          WHERE c.deleted_at IS NULL
          ORDER BY c.created_at DESC, c.id DESC
        `)
        .all();

      const map = {};
      const ensure = (id) => {
        if (!map[id]) {
          map[id] = { likes: 0, stars: 0, likedByUserIds: [], starredByUserIds: [], comments: [] };
        }
        return map[id];
      };

      for (const r of reactRows) {
        const b = ensure(r.target_id);
        if (r.reaction_type === 'like') {
          b.likes += 1;
          b.likedByUserIds.push(r.user_id);
        } else if (r.reaction_type === 'star') {
          b.stars += 1;
          b.starredByUserIds.push(r.user_id);
        }
      }

      for (const c of cmtRows) {
        ensure(c.target_id).comments.push({
          id: `cmt-${c.id}`,
          authorName: c.display_name,
          authorRole: c.role,
          text: c.body,
          createdAt: String(c.created_at).slice(0, 10),
        });
      }

      return sendJson(res, 200, { ok: true, engagements: map });
    }

    if (pathname === '/api/reactions/toggle' && method === 'POST') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in required.' });
      const body = await readJsonBody(req);
      const targetType = ['blog', 'commons', 'visual'].includes(body.targetType) ? body.targetType : 'commons';
      const targetId = String(body.targetId || '');
      const reactionType = ['like', 'star', 'brain'].includes(body.reactionType) ? body.reactionType : 'like';
      if (!targetId) return sendJson(res, 400, { ok: false, error: 'targetId required.' });

      const existing = db
        .prepare('SELECT id FROM post_reactions WHERE user_id = ? AND target_type = ? AND target_id = ? AND reaction_type = ?')
        .get(me.id, targetType, targetId, reactionType);
      if (existing) {
        db.prepare('DELETE FROM post_reactions WHERE id = ?').run(existing.id);
        return sendJson(res, 200, { ok: true, active: false });
      }
      db.prepare('INSERT INTO post_reactions (user_id, target_type, target_id, reaction_type) VALUES (?, ?, ?, ?)')
        .run(me.id, targetType, targetId, reactionType);
      return sendJson(res, 200, { ok: true, active: true });
    }

    if (pathname === '/api/comments' && method === 'POST') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in to comment.' });
      const body = await readJsonBody(req);
      const targetType = ['blog', 'commons', 'visual'].includes(body.targetType) ? body.targetType : 'blog';
      const targetId = String(body.targetId || '');
      const text = String(body.body || '').trim();
      if (!targetId || !text) {
        return sendJson(res, 400, { ok: false, error: 'targetId and body required.' });
      }
      const resInsert = db
        .prepare('INSERT INTO comments (author_id, target_type, target_id, body) VALUES (?, ?, ?, ?)')
        .run(me.id, targetType, targetId, text);
      return sendJson(res, 201, {
        ok: true,
        comment: {
          id: `cmt-${resInsert.lastInsertRowid}`,
          authorName: me.display_name,
          authorRole: me.role,
          text,
          createdAt: new Date().toISOString().slice(0, 10),
        },
      });
    }

    if (pathname === '/api/follows' && method === 'GET') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 200, { ok: true, followingIds: [] });
      const rows = db.prepare('SELECT following_id FROM follows WHERE follower_id = ?').all(me.id);
      return sendJson(res, 200, { ok: true, followingIds: rows.map((r) => r.following_id) });
    }

    if (pathname === '/api/follows/toggle' && method === 'POST') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in required.' });
      const body = await readJsonBody(req);
      const targetUserId = String(body.followingId || '');
      if (!targetUserId || targetUserId === me.id) {
        return sendJson(res, 400, { ok: false, error: 'Valid followingId required.' });
      }
      const existing = db
        .prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?')
        .get(me.id, targetUserId);
      if (existing) {
        db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(me.id, targetUserId);
        return sendJson(res, 200, { ok: true, following: false });
      }
      db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(me.id, targetUserId);
      return sendJson(res, 200, { ok: true, following: true });
    }

    if (pathname === '/api/reactions/brain' && method === 'GET') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 200, { ok: true, postIds: [] });
      const rows = db
        .prepare("SELECT target_id FROM post_reactions WHERE user_id = ? AND target_type = 'commons' AND reaction_type = 'brain'")
        .all(me.id);
      return sendJson(res, 200, { ok: true, postIds: rows.map((r) => r.target_id) });
    }

    if (pathname === '/api/polls' && method === 'GET') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 200, { ok: true, votes: {} });
      const rows = db.prepare('SELECT poll_id, option_id FROM poll_votes WHERE user_id = ?').all(me.id);
      const votes = {};
      for (const r of rows) votes[r.poll_id] = r.option_id;
      return sendJson(res, 200, { ok: true, votes });
    }

    if (pathname === '/api/polls/vote' && method === 'POST') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in required.' });
      const body = await readJsonBody(req);
      const pollId = String(body.pollId || '');
      const optionId = String(body.optionId || '');
      if (!pollId || !optionId) return sendJson(res, 400, { ok: false, error: 'pollId and optionId required.' });
      db.prepare(`
        INSERT INTO poll_votes (user_id, poll_id, option_id, created_at)
        VALUES (?, ?, ?, datetime('now'))
        ON CONFLICT(user_id, poll_id) DO UPDATE SET option_id = excluded.option_id, created_at = datetime('now')
      `).run(me.id, pollId, optionId);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/stories/seen' && method === 'GET') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 200, { ok: true, storyIds: [] });
      const rows = db.prepare('SELECT story_id FROM story_views WHERE user_id = ?').all(me.id);
      return sendJson(res, 200, { ok: true, storyIds: rows.map((r) => r.story_id) });
    }

    if (pathname === '/api/stories/seen' && method === 'POST') {
      const me = getAuthProfile(req);
      if (!me) return sendJson(res, 401, { ok: false, error: 'Sign in required.' });
      const body = await readJsonBody(req);
      const storyId = String(body.storyId || '');
      if (!storyId) return sendJson(res, 400, { ok: false, error: 'storyId required.' });
      db.prepare('INSERT INTO story_views (user_id, story_id) VALUES (?, ?) ON CONFLICT(user_id, story_id) DO NOTHING')
        .run(me.id, storyId);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { ok: false, error: 'API route not found.' });
    }

    // ------------------------------------------------------------------
    // 8. PRODUCTION SPA SERVING FROM dist/
    // ------------------------------------------------------------------
    if (fs.existsSync(distDir) && method === 'GET') {
      const cleanRel = path.normalize(pathname === '/' ? 'index.html' : pathname.slice(1)).replace(/^(\.\.(\/|\\|$))+/, '');
      let targetFile = path.join(distDir, cleanRel);
      if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
        targetFile = path.join(distDir, 'index.html');
      }
      const ext = path.extname(targetFile).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_BY_EXT[ext] || 'application/octet-stream',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      });
      fs.createReadStream(targetFile).pipe(res);
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('How Life Evolves Dynamic API Server running. Use Vite dev server (:5173) or run `npm run build` for production serving.');
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return sendJson(res, 413, { ok: false, error: 'Request payload too large.' });
    }
    if (err instanceof Error && err.message === 'INVALID_JSON') {
      return sendJson(res, 400, { ok: false, error: 'Malformed JSON body.' });
    }
    console.error('[server] Error handling', method, pathname, err);
    return sendJson(res, 500, { ok: false, error: 'Internal server error.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[server] Dynamic API + SQLite listening at http://${HOST}:${PORT}`);
});
