import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const projectRoot = fs.realpathSync.native(path.resolve(path.dirname(__filename), '..'));
const require = createRequire(path.join(projectRoot, 'package.json'));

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

  const memeEn = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'content/en/meme-commons.json'), 'utf8')
  );
  const memeBn = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'content/bn/meme-commons.json'), 'utf8')
  );
  const bnMemeById = new Map((memeBn.posts ?? []).map((p) => [p.id, p]));
  const profileIds = new Set(STARTER_PROFILES.map((p) => p.id));

  const tracks = TRACKS.map((t, idx) => {
    const bn = getLocalizedTrack(t, 'bn');
    return {
      _id: t.id,
      volume_label: t.volumeLabel,
      title_en: t.title,
      title_bn: bn.title,
      english_title: t.englishTitle,
      description_en: t.description,
      description_bn: bn.description,
      badge: t.badge,
      sort_order: idx + 1,
    };
  });

  const chapters = ALL_CHAPTERS.map((ch) => ({
    _id: ch.id,
    track_id: ch.trackId,
    number: ch.number,
    level: ch.level,
    estimated_minutes: ch.estimatedMinutes,
    data_en: ch,
    data_bn: getLocalizedChapter(ch, 'bn'),
  }));

  const blogs = BLOG_POSTS.map((post) => ({
    _id: post.id,
    author_id: 'blogger-1',
    author_name: post.authorName ?? 'Editorial Team',
    category: post.category === 'bioinformatics' ? 'bioinformatics' : 'evolution',
    series: post.series ?? null,
    status: 'approved',
    review_note: null,
    read_minutes: post.readMinutes,
    title_en: post.title,
    title_bn: post.titleBn,
    excerpt_en: post.excerpt,
    excerpt_bn: post.excerptBn,
    paragraphs_en: post.paragraphs ?? [],
    paragraphs_bn: post.paragraphsBn ?? [],
    html_en: post.htmlEn ?? null,
    html_bn: post.htmlBn ?? null,
    blocks: post.blocks ?? [],
    references: post.references ?? [],
    reference_urls: post.referenceUrls ?? [],
    related_chapter_id: post.relatedChapterId,
    related_label_en: post.relatedLabel,
    related_label_bn: post.relatedLabelBn,
    tags_en: post.tags ?? [],
    tags_bn: post.tagsBn ?? [],
    published_at: `${post.date}T09:00:00.000Z`,
    created_at: `${post.date}T09:00:00.000Z`,
    updated_at: `${post.date}T09:00:00.000Z`,
  }));

  const baseTs = Date.UTC(2026, 11, 7, 12, 0, 0);
  const commons = (memeEn.posts ?? []).map((p, idx) => {
    const bn = bnMemeById.get(p.id);
    const createdIso = new Date(baseTs - idx * 3600_000).toISOString();
    return {
      _id: p.id,
      author_id: profileIds.has(p.authorId) ? p.authorId : 'student-1',
      author_name: p.authorName,
      author_handle: p.authorHandle,
      avatar_color: p.avatarColor ?? '#0f766e',
      kind: p.kind,
      tag: p.tag,
      media_url: p.image ?? null,
      is_full_meme_image: Boolean(p.isFullMemeImage),
      source_credit: p.sourceCredit ?? null,
      source_url: p.sourceUrl ?? null,
      video_embed_url: p.videoEmbedUrl ?? null,
      top_text: p.topText ?? null,
      bottom_text: p.bottomText ?? null,
      caption_en: p.caption,
      caption_bn: bn?.caption ?? null,
      science_breakdown_en: p.scienceBreakdown ?? null,
      science_breakdown_bn: bn?.scienceBreakdown ?? null,
      reel_slides: p.reelSlides ?? null,
      chapter_id: p.chapterId ?? null,
      like_seed: p.likeSeed ?? 10,
      brain_seed: p.brainSeed ?? 4,
      created_at: createdIso,
      deleted_at: null,
    };
  });

  const comments = [
    {
      _id: 'cmt-seed-1',
      author_id: 'student-1',
      target_type: 'blog',
      target_id: 'blind-watchmaker-habitats',
      parent_id: null,
      body: 'Switching from Green Leaf to Volcanic Rock made camouflage selection click immediately!',
      created_at: '2026-12-03T10:00:00.000Z',
      deleted_at: null,
    },
  ];

  const outDir = path.join(projectRoot, 'backend', 'seed_data');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'snapshot.json');
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        tracks,
        chapters,
        profiles: STARTER_PROFILES,
        blogs,
        commons,
        comments,
      },
      null,
      2
    ),
    'utf8'
  );

  console.log(
    JSON.stringify({
      ok: true,
      outPath,
      counts: {
        tracks: tracks.length,
        chapters: chapters.length,
        profiles: STARTER_PROFILES.length,
        blogs: blogs.length,
        commons: commons.length,
        comments: comments.length,
      },
    })
  );
} finally {
  await vite.close();
}
