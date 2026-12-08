import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { createDb, DB_PATH, hashPassword } from './db.mjs';

const __filename = fileURLToPath(import.meta.url);
const projectRoot = fs.realpathSync.native(path.resolve(path.dirname(__filename), '..'));
const require = createRequire(path.join(projectRoot, 'package.json'));
const forceSeed = process.argv.includes('--force');

const STARTER_PROFILES = [
  {
    id: 'admin-1',
    name: 'Site Admin',
    handle: '@site_admin',
    bio: 'Managing open biology publishing and community review.',
    avatarColor: '#0f766e',
    email: 'admin@howlifeevolves.org',
    password: 'admin123',
    role: 'admin',
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'blogger-1',
    name: 'Tariq Hasan (Blogger)',
    handle: '@tariq_essays',
    bio: 'Long-form essays on molecular evolution and bioinformatics.',
    avatarColor: '#0284c7',
    email: 'blogger@howlifeevolves.org',
    password: 'blogger123',
    role: 'blogger',
    createdAt: '2026-12-02T09:00:00.000Z',
  },
  {
    id: 'student-1',
    name: 'Amina Rahman',
    handle: '@amina_bio',
    bio: 'Genetics undergrad turning lab papers into bite-sized visual memes.',
    avatarColor: '#059669',
    email: 'student@howlifeevolves.org',
    password: 'student123',
    role: 'member',
    createdAt: '2026-12-02T10:00:00.000Z',
  },
  {
    id: 'member-2',
    name: 'Rafiul Islam',
    handle: '@rafi_curious',
    bio: 'CS student learning evolutionary trees and natural selection via reels.',
    avatarColor: '#d97706',
    email: 'rafi@howlifeevolves.org',
    password: 'member123',
    role: 'member',
    createdAt: '2026-12-04T09:00:00.000Z',
  },
  {
    id: 'member-3',
    name: 'Nabila Chowdhury',
    handle: '@nabila_med',
    bio: 'Medical student tracking bacterial resistance & Lenski LTEE data.',
    avatarColor: '#e11d48',
    email: 'nabila@howlifeevolves.org',
    password: 'member123',
    role: 'member',
    createdAt: '2026-12-05T09:00:00.000Z',
  },
  {
    id: 'member-4',
    name: 'Sohan Ahmed',
    handle: '@sohan_fossils',
    bio: 'Fossil nerd debunking classic evolution myths with dry humor.',
    avatarColor: '#4f46e5',
    email: 'sohan@howlifeevolves.org',
    password: 'member123',
    role: 'member',
    createdAt: '2026-12-06T09:00:00.000Z',
  },
];

export async function runSeed({ force = forceSeed } = {}) {
  const db = createDb();
  const { createServer } = await import(pathToFileURL(require.resolve('vite')).href);
  const vite = await createServer({
    root: projectRoot,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });

  try {
    const [{ TRACKS }, { ALL_CHAPTERS }, { BLOG_POSTS }, { getLocalizedTrack }, { getLocalizedChapter }] =
      await Promise.all([
        vite.ssrLoadModule('/src/data/tracks.ts'),
        vite.ssrLoadModule('/src/data/chapters.ts'),
        vite.ssrLoadModule('/src/data/blogPosts.ts'),
        vite.ssrLoadModule('/src/data/bn/tracks.ts'),
        vite.ssrLoadModule('/src/data/bn/index.ts'),
      ]);

    const memeEn = JSON.parse(fs.readFileSync(path.join(projectRoot, 'content/en/meme-commons.json'), 'utf8'));
    const memeBn = JSON.parse(fs.readFileSync(path.join(projectRoot, 'content/bn/meme-commons.json'), 'utf8'));
    const bnMemeById = new Map((memeBn.posts ?? []).map((p) => [p.id, p]));

    db.exec('BEGIN');
    try {
      // 1. Seed Tracks
      const trackCount = db.prepare('SELECT count(*) as c FROM tracks').get().c;
      if (force || trackCount === 0) {
        const upsertTrack = db.prepare(`
          INSERT INTO tracks (id, volume_label, title_en, title_bn, description_en, description_bn, badge, sort_order, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            volume_label = excluded.volume_label,
            title_en = excluded.title_en,
            title_bn = excluded.title_bn,
            description_en = excluded.description_en,
            description_bn = excluded.description_bn,
            badge = excluded.badge,
            sort_order = excluded.sort_order,
            updated_at = datetime('now')
        `);
        TRACKS.forEach((t, idx) => {
          const bn = getLocalizedTrack(t, 'bn');
          upsertTrack.run(
            t.id,
            t.volumeLabel,
            t.title,
            bn.title,
            t.description,
            bn.description,
            t.badge,
            idx + 1
          );
        });
      }

      // 2. Seed All 33 Bilingual Chapters
      const chapterCount = db.prepare('SELECT count(*) as c FROM chapters').get().c;
      if (force || chapterCount === 0) {
        const upsertChapter = db.prepare(`
          INSERT INTO chapters (id, track_id, number, level, estimated_minutes, data_en_json, data_bn_json, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            track_id = excluded.track_id,
            number = excluded.number,
            level = excluded.level,
            estimated_minutes = excluded.estimated_minutes,
            data_en_json = excluded.data_en_json,
            data_bn_json = excluded.data_bn_json,
            updated_at = datetime('now')
        `);
        for (const ch of ALL_CHAPTERS) {
          const bnCh = getLocalizedChapter(ch, 'bn');
          upsertChapter.run(
            ch.id,
            ch.trackId,
            ch.number,
            ch.level,
            ch.estimatedMinutes,
            JSON.stringify(ch),
            JSON.stringify(bnCh)
          );
        }
      }

      // 3. Seed Profiles + Preferences
      const profileCount = db.prepare('SELECT count(*) as c FROM profiles').get().c;
      if (force || profileCount === 0) {
        const upsertProfile = db.prepare(`
          INSERT INTO profiles (id, email, password_hash, handle, display_name, bio, avatar_color, role, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO NOTHING
        `);
        const upsertPrefs = db.prepare(`
          INSERT INTO user_preferences (user_id) VALUES (?) ON CONFLICT(user_id) DO NOTHING
        `);
        for (const acc of STARTER_PROFILES) {
          upsertProfile.run(
            acc.id,
            acc.email,
            hashPassword(acc.password),
            acc.handle,
            acc.name,
            acc.bio,
            acc.avatarColor,
            acc.role,
            acc.createdAt
          );
          upsertPrefs.run(acc.id);
        }
      }

      // 4. Seed Blog Posts
      const blogCount = db.prepare('SELECT count(*) as c FROM blog_posts').get().c;
      if (force || blogCount === 0) {
        const upsertBlog = db.prepare(`
          INSERT INTO blog_posts (
            slug, author_id, author_name, category, series, status, read_minutes,
            title_en, title_bn, excerpt_en, excerpt_bn,
            paragraphs_en_json, paragraphs_bn_json, html_en, html_bn, blocks_json,
            references_json, reference_urls_json, related_chapter_id, related_label_en, related_label_bn,
            tags_en_json, tags_bn_json, published_at, created_at
          )
          VALUES (?, ?, ?, ?, ?, 'approved', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(slug) DO NOTHING
        `);
        for (const post of BLOG_POSTS) {
          upsertBlog.run(
            post.id,
            'blogger-1',
            post.authorName ?? 'Editorial Team',
            post.category,
            post.series ?? null,
            post.readMinutes,
            post.title,
            post.titleBn,
            post.excerpt,
            post.excerptBn,
            JSON.stringify(post.paragraphs ?? []),
            JSON.stringify(post.paragraphsBn ?? []),
            post.htmlEn ?? null,
            post.htmlBn ?? null,
            JSON.stringify(post.blocks ?? []),
            JSON.stringify(post.references ?? []),
            JSON.stringify(post.referenceUrls ?? []),
            post.relatedChapterId,
            post.relatedLabel,
            post.relatedLabelBn,
            JSON.stringify(post.tags ?? []),
            JSON.stringify(post.tagsBn ?? []),
            `${post.date}T09:00:00.000Z`,
            `${post.date}T09:00:00.000Z`
          );
        }
      }

      // 5. Seed EvoCommons Memes, Reels & Thoughts
      const commonsCount = db.prepare('SELECT count(*) as c FROM commons_posts').get().c;
      if (force || commonsCount === 0) {
        const upsertCommons = db.prepare(`
          INSERT INTO commons_posts (
            id, author_id, author_name, author_handle, avatar_color,
            kind, tag, media_url, is_full_meme_image, source_credit, source_url,
            video_embed_url, top_text, bottom_text,
            caption_en, caption_bn, science_breakdown_en, science_breakdown_bn,
            reel_slides_json, chapter_id, like_seed, brain_seed, created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO NOTHING
        `);
        const list = memeEn.posts ?? [];
        const baseTs = Date.UTC(2026, 11, 7, 12, 0, 0);
        list.forEach((p, idx) => {
          const bn = bnMemeById.get(p.id);
          const authorExists = db.prepare('SELECT 1 FROM profiles WHERE id = ?').get(p.authorId);
          const safeAuthorId = authorExists ? p.authorId : 'student-1';
          const createdIso = new Date(baseTs - idx * 3600_000).toISOString();
          upsertCommons.run(
            p.id,
            safeAuthorId,
            p.authorName,
            p.authorHandle,
            p.avatarColor ?? '#0f766e',
            p.kind,
            p.tag,
            p.image ?? null,
            p.isFullMemeImage ? 1 : 0,
            p.sourceCredit ?? null,
            p.sourceUrl ?? null,
            p.videoEmbedUrl ?? null,
            p.topText ?? null,
            p.bottomText ?? null,
            p.caption,
            bn?.caption ?? null,
            p.scienceBreakdown ?? null,
            bn?.scienceBreakdown ?? null,
            p.reelSlides ? JSON.stringify(p.reelSlides) : null,
            p.chapterId ?? null,
            p.likeSeed ?? 10,
            p.brainSeed ?? 4,
            createdIso
          );
        });
      }

      // 6. Seed starter comment on blind-watchmaker-habitats if empty
      const cmtCount = db.prepare('SELECT count(*) as c FROM comments').get().c;
      if (force || cmtCount === 0) {
        db.prepare(`
          INSERT INTO comments (author_id, target_type, target_id, body, created_at)
          VALUES ('student-1', 'blog', 'blind-watchmaker-habitats', 'Switching from Green Leaf to Volcanic Rock made camouflage selection click immediately!', '2026-12-03T10:00:00.000Z')
        `).run();
      }

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const summary = {
      dbPath: DB_PATH,
      tracks: db.prepare('SELECT count(*) as c FROM tracks').get().c,
      chapters: db.prepare('SELECT count(*) as c FROM chapters').get().c,
      profiles: db.prepare('SELECT count(*) as c FROM profiles').get().c,
      blogs: db.prepare('SELECT count(*) as c FROM blog_posts').get().c,
      commons: db.prepare('SELECT count(*) as c FROM commons_posts').get().c,
    };
    return summary;
  } finally {
    await vite.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  runSeed()
    .then((summary) => {
      console.log('[seed] SQLite database seeded cleanly:', JSON.stringify(summary));
      process.exit(0);
    })
    .catch((err) => {
      console.error('[seed] Failed:', err);
      process.exit(1);
    });
}
