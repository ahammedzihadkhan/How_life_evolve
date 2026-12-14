# How Life Evolves — Database Design

Portable MongoDB primary backend design (Python FastAPI) and PostgreSQL (Supabase-ready) reference schema, Entity-Relationship diagram, attribute dictionary, indexes/RLS policies, object storage, and `localStorage` migration mapping for **How Life Evolves**.

> **Architecture Split:** All **25 static bilingual textbook chapters across 4 volumes**, tracks, interactive labs, SVG diagrams, and gossip story modules (`src/data/`, `content/en/`, `content/bn/`) remain versioned static files in Git for instant offline load times and SSR compatibility. Dynamic **user accounts, learning progress, quizzes, custom essays, EvoCommons memes/reels, reactions, comments, follows, polls, story views, and moderation audit logs** live in **MongoDB** (primary portable backend in `backend/`) or optional **Supabase PostgreSQL**.

---

## 0. Primary MongoDB Schema & Indexes (`backend/app/db/mongo.py`)

The Python FastAPI backend (`backend/`) uses MongoDB (`pymongo`) in production/Docker (`docker-compose.yml`) and automatically supports an in-memory `mongomock://` mode (`USE_MOCK_DB=true`) for zero-dependency local/CI test runs (`pytest backend/tests`).

Initial curriculum tracks, chapters, demo accounts, essays, and commons posts are idempotently seeded on startup from `backend/seed_data/snapshot.json` via `backend/app/db/seed.py`.

| Collection | Purpose | Unique / Query Indexes (`ensure_indexes`) |
| --- | --- | --- |
| `tracks` | Textbook track metadata (4 volumes) | `(sort_order ASC)` |
| `chapters` | Optional CMS chapter override records (25 chapters) | `(track_id ASC, number ASC)` |
| `users` | Auth accounts (Argon2id passwords, JWT roles) | `email` (unique), `handle_lower` (unique) |
| `user_progress` | Theme, language, font scale, completed & bookmarked chapters, quiz scores | `(user_id ASC, chapter_id ASC)` (unique) |
| `blog_posts` | User-authored & approved bilingual essays + lab embeds | `(status ASC, published_at DESC)` |
| `commons_posts` | EvoCommons memes, 9:16 reels & science takes (soft-deleted via `deleted_at`) | `(deleted_at ASC, created_at DESC)` |
| `reactions` | Likes, stars & brain reactions across blogs/commons | `(user_id, target_type, target_id, reaction_type)` (unique), `(target_type, target_id)` |
| `comments` | Threaded discussion comments across posts | `(target_type ASC, target_id ASC)` |
| `follows` | User-to-user creator follow graph | `(follower_id ASC, following_id ASC)` (unique) |
| `poll_votes` | One-vote-per-user scientific poll ballots | `(user_id ASC, poll_id ASC)` (unique) |
| `story_views` | Per-user viewed state for story bar pills | `(user_id ASC, story_id ASC)` (unique) |
| `moderation_logs` | Admin approval/rejection/deletion audit log | `(created_at DESC)` |

In addition, **10 stateless compute endpoints** (`/api/compute/evolution/*` and `/api/compute/bioinfo/*` in `backend/app/routers/compute.py`) run scientific simulations (Wright-Fisher, Kingman Coalescent, LTEE, Phylo Clock, NW/SW Alignment, BLAST seeding, HMM Viterbi, De Bruijn graphs, BWT/FM-Index, NJ/UPGMA trees) without mutating database state.

---

## 1. PostgreSQL Reference ER Diagram (Optional Supabase Cloud)

```mermaid
erDiagram
    PROFILES {
        uuid id PK
        text handle UK
        text display_name
        text bio
        text avatar_url
        text avatar_color
        text role
        timestamptz created_at
        timestamptz updated_at
    }

    USER_PREFERENCES {
        uuid user_id PK,FK
        text theme
        text language
        smallint font_size
        numeric graphics_scale
        text depth_mode
        text active_track
        text active_chapter_id
        timestamptz updated_at
    }

    CHAPTER_PROGRESS {
        bigint id PK
        uuid user_id FK
        text chapter_id UK
        boolean is_completed
        boolean is_bookmarked
        integer reading_seconds
        timestamptz completed_at
        timestamptz last_read_at
    }

    QUIZ_ATTEMPTS {
        bigint id PK
        uuid user_id FK
        text chapter_id UK
        smallint score
        smallint total
        jsonb selected_answers
        timestamptz updated_at
    }

    BLOG_POSTS {
        bigint id PK
        text slug UK
        uuid author_id FK
        text category
        text series
        text status
        text review_note
        smallint read_minutes
        text title_en
        text title_bn
        text excerpt_en
        text excerpt_bn
        text html_en
        text html_bn
        jsonb blocks
        jsonb references_list
        text related_chapter_id
        text_array tags_en
        text_array tags_bn
        timestamptz published_at
        timestamptz created_at
        timestamptz updated_at
    }

    COMMONS_POSTS {
        bigint id PK
        uuid author_id FK
        text kind
        text tag
        text media_url
        boolean is_full_meme_image
        text source_credit
        text source_url
        text video_embed_url
        text top_text
        text bottom_text
        text caption_en
        text caption_bn
        text science_breakdown_en
        text science_breakdown_bn
        jsonb reel_slides
        text chapter_id
        integer like_count
        integer brain_count
        integer comment_count
        timestamptz created_at
        timestamptz deleted_at
    }

    POST_REACTIONS {
        bigint id PK
        uuid user_id FK
        text target_type
        text target_id
        text reaction_type
        timestamptz created_at
    }

    COMMENTS {
        bigint id PK
        uuid author_id FK
        text target_type
        text target_id
        bigint parent_id FK
        text body
        timestamptz created_at
        timestamptz deleted_at
    }

    FOLLOWS {
        uuid follower_id PK,FK
        uuid following_id PK,FK
        timestamptz created_at
    }

    POLL_VOTES {
        uuid user_id PK,FK
        text poll_id PK
        text option_id
        timestamptz created_at
    }

    STORY_VIEWS {
        uuid user_id PK,FK
        text story_id PK
        timestamptz viewed_at
    }

    MODERATION_LOGS {
        bigint id PK
        uuid actor_id FK
        text target_type
        text target_id
        text action
        text note
        timestamptz created_at
    }

    PROFILES ||--|| USER_PREFERENCES : "configures"
    PROFILES ||--o{ CHAPTER_PROGRESS : "tracks"
    PROFILES ||--o{ QUIZ_ATTEMPTS : "scores"
    PROFILES ||--o{ BLOG_POSTS : "authors"
    PROFILES ||--o{ COMMONS_POSTS : "publishes"
    PROFILES ||--o{ POST_REACTIONS : "reacts"
    PROFILES ||--o{ COMMENTS : "writes"
    PROFILES ||--o{ FOLLOWS : "follows"
    PROFILES ||--o{ POLL_VOTES : "votes"
    PROFILES ||--o{ STORY_VIEWS : "views"
    PROFILES ||--o{ MODERATION_LOGS : "audits"
    COMMENTS ||--o{ COMMENTS : "replies_to"
```

---

## 2. Full Attribute Dictionary

### 2.1 `profiles` — User Identity & Roles
| Attribute | Type | Key / Constraint | Description & Example |
|---|---|---|---|
| `id` | `uuid` | `PK`, `FK -> auth.users(id)` | Authenticated user UUID |
| `handle` | `text` | `UK (lower)`, `NOT NULL` | Unique public ID (e.g. `@amina_bio`) |
| `display_name` | `text` | `NOT NULL` | Display name (`Amina Rahman`) |
| `bio` | `text` | `NOT NULL DEFAULT ''` | Short profile bio |
| `avatar_url` | `text` | Nullable | URL in `avatars` bucket |
| `avatar_color` | `text` | `NOT NULL DEFAULT '#0f766e'` | Fallback badge hex color |
| `role` | `text` | `CHECK ('member','blogger','admin')` | Access permission tier |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Account creation timestamp |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Last profile edit timestamp |

### 2.2 `user_preferences` — Reader UI & Personalization
| Attribute | Type | Key / Constraint | Description & Example |
|---|---|---|---|
| `user_id` | `uuid` | `PK`, `FK -> profiles(id)` | 1-to-1 owner |
| `theme` | `text` | `CHECK ('light','dark')` | Daylight or dark mode |
| `language` | `text` | `CHECK ('en','bn')` | Active language (`en` or `bn`) |
| `font_size` | `smallint` | `CHECK (12..22)` | Custom reader text size (`15`) |
| `graphics_scale` | `numeric(3,2)` | `CHECK (0.65..1.20)` | Lab/diagram zoom scale (`0.85`) |
| `depth_mode` | `text` | `CHECK ('beginner','student','researcher')` | Reading depth level |
| `active_track` | `text` | `CHECK ('molbio','evolution','cellbio','bioinformatics','bioinformetrics')` | Last opened volume |
| `active_chapter_id` | `text` | `NOT NULL DEFAULT 'molbio-ch1'` | Last opened chapter |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Last sync timestamp |

### 2.3 `chapter_progress` — Reading Progress, Bookmarks & Study Time
| Attribute | Type | Key / Constraint | Description & Example |
|---|---|---|---|
| `id` | `bigint` | `PK (IDENTITY)` | Surrogate row ID |
| `user_id` | `uuid` | `FK -> profiles(id)`, `UK (user_id, chapter_id)` | Learner ID |
| `chapter_id` | `text` | `NOT NULL`, `UK (user_id, chapter_id)` | Chapter slug (`evo-ch1`, `bioinfo-ch3`) |
| `is_completed` | `boolean` | `NOT NULL DEFAULT false` | Completion state |
| `is_bookmarked` | `boolean` | `NOT NULL DEFAULT false` | Saved chapter flag |
| `reading_seconds` | `integer` | `NOT NULL CHECK (>= 0)` | Accumulated study seconds |
| `completed_at` | `timestamptz` | Nullable | Timestamp when completed |
| `last_read_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Most recent reading activity |

### 2.4 `quiz_attempts` — Chapter Concept Checks
| Attribute | Type | Key / Constraint | Description & Example |
|---|---|---|---|
| `id` | `bigint` | `PK (IDENTITY)` | Surrogate row ID |
| `user_id` | `uuid` | `FK -> profiles(id)`, `UK (user_id, chapter_id)` | Learner ID |
| `chapter_id` | `text` | `NOT NULL`, `UK (user_id, chapter_id)` | Chapter slug |
| `score` | `smallint` | `NOT NULL CHECK (>= 0)` | Correct answers (`3`) |
| `total` | `smallint` | `NOT NULL CHECK (> 0 AND score <= total)` | Total questions (`4`) |
| `selected_answers` | `jsonb` | `NOT NULL DEFAULT '{}'` | Map `{ questionId: chosenOptionIndex }` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Last attempt timestamp |

### 2.5 `blog_posts` — Evo News & Bilingual Essays
| Attribute | Type | Key / Constraint | Description & Example |
|---|---|---|---|
| `id` | `bigint` | `PK (IDENTITY)` | Post ID |
| `slug` | `text` | `UK`, `NOT NULL` | URL slug (`blind-watchmaker-habitats`) |
| `author_id` | `uuid` | `FK -> profiles(id)` | Blogger/Admin author |
| `category` | `text` | `CHECK ('evolution','bioinformetrics')` | Topic bucket |
| `series` | `text` | `CHECK ('myth-vs-science','evolution-in-real-life','cs-meets-biology','paper-breakdowns')` | Editorial series tag |
| `status` | `text` | `CHECK ('approved','pending','revision_requested','rejected')` | Moderation state |
| `review_note` | `text` | Nullable | Admin review feedback |
| `read_minutes` | `smallint` | `NOT NULL DEFAULT 4 CHECK (> 0)` | Estimated reading minutes |
| `title_en` | `text` | `NOT NULL` | English headline |
| `title_bn` | `text` | `NOT NULL` | Bangla headline |
| `excerpt_en` | `text` | `NOT NULL` | English summary |
| `excerpt_bn` | `text` | `NOT NULL` | Bangla summary |
| `html_en` | `text` | Nullable | Rich English HTML body |
| `html_bn` | `text` | Nullable | Rich Bangla HTML body |
| `blocks` | `jsonb` | `NOT NULL DEFAULT '[]'` | Structured `BlogBlock[]` payload |
| `references_list` | `jsonb` | `NOT NULL DEFAULT '[]'` | Scholarly citations and URLs |
| `related_chapter_id` | `text` | `NOT NULL` | Linked textbook chapter |
| `tags_en` | `text[]` | `NOT NULL DEFAULT '{}'` | English tags (GIN-indexed) |
| `tags_bn` | `text[]` | `NOT NULL DEFAULT '{}'` | Bangla tags |
| `published_at` | `timestamptz` | Nullable | Publish timestamp |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Created timestamp |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Updated timestamp |

### 2.6 `commons_posts` — EvoCommons Memes, 9:16 Reels & Thoughts
| Attribute | Type | Key / Constraint | Description & Example |
|---|---|---|---|
| `id` | `bigint` | `PK (IDENTITY)` | Post ID |
| `author_id` | `uuid` | `FK -> profiles(id)` | Authoring member |
| `kind` | `text` | `CHECK ('meme','reel','thought')` | Post format |
| `tag` | `text` | `NOT NULL` | Topic chip (`#Phylogenetics`, `#CValueParadox`) |
| `media_url` | `text` | Nullable | Uploaded image/video URL in `commons-media` |
| `is_full_meme_image` | `boolean` | `NOT NULL DEFAULT false` | True = render uncropped `object-contain` |
| `source_credit` | `text` | Nullable | Attribution (`r/biologymemes · u/riateare`) |
| `source_url` | `text` | Nullable | Original source link |
| `video_embed_url` | `text` | Nullable | Optional 9:16 video embed URL |
| `top_text` | `text` | Nullable | Meme Maker top caption line |
| `bottom_text` | `text` | Nullable | Meme Maker bottom caption line |
| `caption_en` | `text` | `NOT NULL` | English caption |
| `caption_bn` | `text` | Nullable | Bangla caption |
| `science_breakdown_en` | `text` | Nullable | Expandable **Real Science** summary (EN) |
| `science_breakdown_bn` | `text` | Nullable | Expandable **Real Science** summary (BN) |
| `reel_slides` | `jsonb` | Nullable | Array of `{ headline, body, image }` slides |
| `chapter_id` | `text` | Nullable | Linked textbook chapter |
| `like_count` | `integer` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Denormalized like count |
| `brain_count` | `integer` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Denormalized brain-blown count |
| `comment_count` | `integer` | `NOT NULL DEFAULT 0 CHECK (>= 0)` | Denormalized comment count |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Feed sort timestamp |
| `deleted_at` | `timestamptz` | Nullable | Soft-delete timestamp |

### 2.7 `post_reactions` — Likes, Stars & Brain-Blown
| Attribute | Type | Key / Constraint | Description & Example |
|---|---|---|---|
| `id` | `bigint` | `PK (IDENTITY)` | Row ID |
| `user_id` | `uuid` | `FK -> profiles(id)` | Reacting user |
| `target_type` | `text` | `CHECK ('blog','commons','visual')` | Polymorphic content type |
| `target_id` | `text` | `NOT NULL` | Post slug or ID |
| `reaction_type` | `text` | `CHECK ('like','star','brain')`, `UK (user_id, target_type, target_id, reaction_type)` | Reaction kind |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Reaction timestamp |

### 2.8 `comments` — Threaded Discussions
| Attribute | Type | Key / Constraint | Description & Example |
|---|---|---|---|
| `id` | `bigint` | `PK (IDENTITY)` | Comment ID |
| `author_id` | `uuid` | `FK -> profiles(id)` | Commenter |
| `target_type` | `text` | `CHECK ('blog','commons','visual')` | Target post group |
| `target_id` | `text` | `NOT NULL` | Target post ID/slug |
| `parent_id` | `bigint` | `FK -> comments(id)` (Nullable) | Parent comment for nested replies |
| `body` | `text` | `NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 2000)` | Comment text |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Created timestamp |
| `deleted_at` | `timestamptz` | Nullable | Soft-delete timestamp |

### 2.9 `follows`, `poll_votes`, `story_views`, `moderation_logs`
| Table | Attributes | Purpose |
|---|---|---|
| `follows` | `follower_id uuid PK,FK`, `following_id uuid PK,FK`, `created_at timestamptz` (`CHECK follower_id <> following_id`) | Social graph between EvoCommons members |
| `poll_votes` | `user_id uuid PK,FK`, `poll_id text PK`, `option_id text NOT NULL`, `created_at timestamptz` | 1 vote per user per Myth Poll (+20 XP) |
| `story_views` | `user_id uuid PK,FK`, `story_id text PK`, `viewed_at timestamptz` | Tracks viewed Evolution Stories (+15 XP) |
| `moderation_logs` | `id bigint PK`, `actor_id uuid FK`, `target_type text`, `target_id text`, `action text`, `note text`, `created_at timestamptz` | Admin/editorial audit trail |

---

## 3. PostgreSQL Schema DDL & Indexes

```sql
-- ============================================================
-- 1. USERS, PROFILES & PREFERENCES
-- ============================================================
CREATE TABLE public.profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  handle       text NOT NULL,
  display_name text NOT NULL,
  bio          text NOT NULL DEFAULT '',
  avatar_url   text,
  avatar_color text NOT NULL DEFAULT '#0f766e',
  role         text NOT NULL DEFAULT 'member'
               CHECK (role IN ('member', 'blogger', 'admin')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_profiles_handle_lower ON public.profiles (lower(handle));

CREATE TABLE public.user_preferences (
  user_id           uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  theme             text NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  language          text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'bn')),
  font_size         smallint NOT NULL DEFAULT 15 CHECK (font_size BETWEEN 12 AND 22),
  graphics_scale    numeric(3,2) NOT NULL DEFAULT 0.85 CHECK (graphics_scale BETWEEN 0.65 AND 1.20),
  depth_mode        text NOT NULL DEFAULT 'student'
                    CHECK (depth_mode IN ('beginner', 'student', 'researcher')),
  active_track      text NOT NULL DEFAULT 'molbio'
                    CHECK (active_track IN ('molbio', 'evolution', 'cellbio', 'bioinformatics', 'bioinformetrics')),
  active_chapter_id text NOT NULL DEFAULT 'molbio-ch1',
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 2. LEARNING PROGRESS, BOOKMARKS, READING TIME & QUIZZES
-- ============================================================
CREATE TABLE public.chapter_progress (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  chapter_id      text NOT NULL,
  is_completed    boolean NOT NULL DEFAULT false,
  is_bookmarked   boolean NOT NULL DEFAULT false,
  reading_seconds integer NOT NULL DEFAULT 0 CHECK (reading_seconds >= 0),
  completed_at    timestamptz,
  last_read_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, chapter_id)
);

CREATE INDEX idx_chapter_progress_user ON public.chapter_progress (user_id, last_read_at DESC);

CREATE TABLE public.quiz_attempts (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  chapter_id       text NOT NULL,
  score            smallint NOT NULL CHECK (score >= 0),
  total            smallint NOT NULL CHECK (total > 0 AND score <= total),
  selected_answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, chapter_id)
);

-- ============================================================
-- 3. BILINGUAL BLOG & EDITORIAL PUBLISHING WORKFLOW
-- ============================================================
CREATE TABLE public.blog_posts (
  id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug               text NOT NULL UNIQUE,
  author_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  category           text NOT NULL CHECK (category IN ('evolution', 'bioinformetrics')),
  series             text CHECK (series IN (
                       'myth-vs-science',
                       'evolution-in-real-life',
                       'cs-meets-biology',
                       'paper-breakdowns'
                     )),
  status             text NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('approved', 'pending', 'revision_requested', 'rejected')),
  review_note        text,
  read_minutes       smallint NOT NULL DEFAULT 4 CHECK (read_minutes > 0),
  title_en           text NOT NULL,
  title_bn           text NOT NULL,
  excerpt_en         text NOT NULL,
  excerpt_bn         text NOT NULL,
  html_en            text,
  html_bn            text,
  blocks             jsonb NOT NULL DEFAULT '[]'::jsonb,
  references_list    jsonb NOT NULL DEFAULT '[]'::jsonb,
  related_chapter_id text NOT NULL,
  tags_en            text[] NOT NULL DEFAULT '{}',
  tags_bn            text[] NOT NULL DEFAULT '{}',
  published_at       timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_blog_posts_status_pub ON public.blog_posts (status, published_at DESC);
CREATE INDEX idx_blog_posts_author ON public.blog_posts (author_id, created_at DESC);
CREATE INDEX idx_blog_posts_tags_en ON public.blog_posts USING gin (tags_en);

-- ============================================================
-- 4. EVOCOMMONS SOCIAL FEED (MEMES, 9:16 REELS & THOUGHTS)
-- ============================================================
CREATE TABLE public.commons_posts (
  id                   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  author_id            uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind                 text NOT NULL CHECK (kind IN ('meme', 'reel', 'thought')),
  tag                  text NOT NULL,
  media_url            text,
  is_full_meme_image   boolean NOT NULL DEFAULT false,
  source_credit        text,
  source_url           text,
  video_embed_url      text,
  top_text             text,
  bottom_text          text,
  caption_en           text NOT NULL,
  caption_bn           text,
  science_breakdown_en text,
  science_breakdown_bn text,
  reel_slides          jsonb,
  chapter_id           text,
  like_count           integer NOT NULL DEFAULT 0 CHECK (like_count >= 0),
  brain_count          integer NOT NULL DEFAULT 0 CHECK (brain_count >= 0),
  comment_count        integer NOT NULL DEFAULT 0 CHECK (comment_count >= 0),
  created_at           timestamptz NOT NULL DEFAULT now(),
  deleted_at           timestamptz
);

CREATE INDEX idx_commons_active_feed
  ON public.commons_posts (created_at DESC, id DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_commons_kind_feed
  ON public.commons_posts (kind, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_commons_author
  ON public.commons_posts (author_id, created_at DESC)
  WHERE deleted_at IS NULL;

-- ============================================================
-- 5. REACTIONS, COMMENTS, FOLLOWS, POLLS, STORIES & MODERATION
-- ============================================================
CREATE TABLE public.post_reactions (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id       uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type   text NOT NULL CHECK (target_type IN ('blog', 'commons', 'visual')),
  target_id     text NOT NULL,
  reaction_type text NOT NULL CHECK (reaction_type IN ('like', 'star', 'brain')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, target_type, target_id, reaction_type)
);

CREATE INDEX idx_reactions_target ON public.post_reactions (target_type, target_id, reaction_type);

CREATE TABLE public.comments (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  author_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('blog', 'commons', 'visual')),
  target_id   text NOT NULL,
  parent_id   bigint REFERENCES public.comments(id) ON DELETE CASCADE,
  body        text NOT NULL CHECK (length(trim(body)) > 0 AND length(body) <= 2000),
  created_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz
);

CREATE INDEX idx_comments_target
  ON public.comments (target_type, target_id, created_at ASC)
  WHERE deleted_at IS NULL;

CREATE TABLE public.follows (
  follower_id  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX idx_follows_following ON public.follows (following_id);

CREATE TABLE public.poll_votes (
  user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  poll_id    text NOT NULL,
  option_id  text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, poll_id)
);

CREATE INDEX idx_poll_votes_poll_option ON public.poll_votes (poll_id, option_id);

CREATE TABLE public.story_views (
  user_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  story_id  text NOT NULL,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, story_id)
);

CREATE TABLE public.moderation_logs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  target_type text NOT NULL CHECK (target_type IN ('blog', 'commons', 'comment', 'profile')),
  target_id   text NOT NULL,
  action      text NOT NULL,
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_moderation_logs_recent ON public.moderation_logs (created_at DESC);
```

---

## 4. Row Level Security (RLS) Policies

```sql
ALTER TABLE public.profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapter_progress  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commons_posts     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_reactions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_views       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_logs   ENABLE ROW LEVEL SECURITY;

-- Profiles: public read, self update (cannot self-promote role)
CREATE POLICY "profiles_public_read" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE USING ((SELECT auth.uid()) = id)
  WITH CHECK (
    (SELECT auth.uid()) = id
    AND role = (SELECT role FROM public.profiles WHERE id = (SELECT auth.uid()))
  );

-- Private user state (preferences, progress, quizzes, stories, polls)
CREATE POLICY "prefs_owner_all" ON public.user_preferences
  FOR ALL USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "progress_owner_all" ON public.chapter_progress
  FOR ALL USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "quiz_owner_all" ON public.quiz_attempts
  FOR ALL USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "story_views_owner_all" ON public.story_views
  FOR ALL USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "poll_votes_public_read" ON public.poll_votes
  FOR SELECT USING (true);
CREATE POLICY "poll_votes_owner_write" ON public.poll_votes
  FOR ALL USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- EvoCommons posts: public reads active posts; authenticated members insert; owner/admin updates or soft-deletes
CREATE POLICY "commons_public_read" ON public.commons_posts
  FOR SELECT USING (deleted_at IS NULL);

CREATE POLICY "commons_member_insert" ON public.commons_posts
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = author_id);

CREATE POLICY "commons_owner_or_admin_update" ON public.commons_posts
  FOR UPDATE USING (
    (SELECT auth.uid()) = author_id
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin')
  );

-- Blog posts: public sees approved; authors see own drafts; admins review all
CREATE POLICY "blogs_read_approved_or_own" ON public.blog_posts
  FOR SELECT USING (
    status = 'approved'
    OR (SELECT auth.uid()) = author_id
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin')
  );

CREATE POLICY "blogs_blogger_insert" ON public.blog_posts
  FOR INSERT WITH CHECK (
    (SELECT auth.uid()) = author_id
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid()) AND p.role IN ('blogger', 'admin')
    )
  );

CREATE POLICY "blogs_owner_or_admin_update" ON public.blog_posts
  FOR UPDATE USING (
    (SELECT auth.uid()) = author_id
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin')
  );

-- Reactions, Comments, Follows
CREATE POLICY "reactions_public_read" ON public.post_reactions FOR SELECT USING (true);
CREATE POLICY "reactions_owner_write" ON public.post_reactions
  FOR ALL USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "comments_public_read" ON public.comments FOR SELECT USING (deleted_at IS NULL);
CREATE POLICY "comments_owner_insert" ON public.comments
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = author_id);
CREATE POLICY "comments_owner_or_admin_update" ON public.comments
  FOR UPDATE USING (
    (SELECT auth.uid()) = author_id
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin')
  );

CREATE POLICY "follows_public_read" ON public.follows FOR SELECT USING (true);
CREATE POLICY "follows_owner_write" ON public.follows
  FOR ALL USING ((SELECT auth.uid()) = follower_id) WITH CHECK ((SELECT auth.uid()) = follower_id);

-- Moderation Logs: admin only
CREATE POLICY "moderation_admin_only" ON public.moderation_logs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin')
  );
```

---

## 5. Object Storage Buckets

| Bucket | Access | Allowed MIME Types | Max File Size | Path Pattern |
|---|---|---|---|---|
| `commons-media` | Public read, auth upload | `image/png`, `image/jpeg`, `image/webp`, `video/mp4`, `video/webm` | 15 MB | `{user_id}/{post_id}.{ext}` |
| `avatars` | Public read, owner write | `image/png`, `image/jpeg`, `image/webp` | 2 MB | `{user_id}/avatar.{ext}` |

---

## 6. Current `localStorage` Keys to PostgreSQL Mapping

| Current Source / Key | Target PostgreSQL Table(s) |
|---|---|
| `hle_accounts_v1`, `hle_active_user_id_v1` (`src/utils/authStorage.ts`) | `auth.users` + `public.profiles` |
| `bangla_bio_textbook_progress_v1` (`src/utils/storage.ts`) | `public.user_preferences` + `public.chapter_progress` + `public.quiz_attempts` |
| `hle_user_progress_v1_*`, `hle_user_reading_v1_*` (`src/utils/authStorage.ts`) | `public.user_preferences` + `public.chapter_progress` + `public.quiz_attempts` |
| `hle_custom_blog_posts_v1` (`src/utils/authStorage.ts`) | `public.blog_posts` |
| `hle_post_engagements_v1` (`src/utils/authStorage.ts`) | `public.post_reactions` + `public.comments` |
| `COMMONS_POSTS_KEY`, `COMMONS_BRAIN_KEY`, `COMMONS_FOLLOWING_KEY` (`EvolutionCommonsView.tsx`) | `public.commons_posts` + `public.post_reactions` + `public.follows` |
| `POLL_VOTES_KEY` (`SocialDiscoveryFeed.tsx`) | `public.poll_votes` |
| `SEEN_STORAGE_KEY` (`EvolutionStoriesBar.tsx`) | `public.story_views` |
