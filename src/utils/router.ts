import type { ProofSectionTab } from '../components/EvolutionProofView';
import type { TreeRoomTab } from '../components/TreeRoomView';
import {
  EVOLUTION_GOSSIP_ORDER,
  type GossipTopicId,
} from '../data/evolutionGossipStories';

export type AppViewMode =
  | 'home'
  | 'evo101'
  | 'treeroom'
  | 'teach'
  | 'commons'
  | 'books'
  | 'chapter'
  | 'map'
  | 'roadmaps'
  | 'feed'
  | 'papers'
  | 'saved'
  | 'notifications'
  | 'blog'
  | 'proof'
  | 'gossip'
  | 'auth'
  | 'profile'
  | 'onboarding'
  | 'blogger'
  | 'admin';

export interface ParsedRoute {
  viewMode: AppViewMode;
  chapterId?: string;
  blogId?: string | null;
  proofTab?: ProofSectionTab;
  evo101Unit?: string;
  treeRoomTab?: TreeRoomTab;
  gossipTopicId?: GossipTopicId;
  handle?: string;
  roadmapId?: string;
  paperId?: string | null;
  adminSection?: 'blogs' | 'reports' | 'users';
}

const VALID_PROOF_TABS = new Set<ProofSectionTab>([
  'stage0',
  'experiments',
  'evidence',
  'myths',
  'glossary',
]);

const VALID_TREEROOM_TABS = new Set<TreeRoomTab>([
  'primer',
  'onezoom',
  'misinterpretations',
  'field-guide',
]);

const VALID_GOSSIP_TOPICS = new Set<GossipTopicId>(EVOLUTION_GOSSIP_ORDER);

function parseSegments(raw: string): ParsedRoute | null {
  const cleaned = raw.replace(/^[#/]+/, '').replace(/\/+$/, '').trim();
  if (!cleaned) return null;

  const [segment, ...rest] = cleaned.split('/').filter(Boolean);
  const arg = rest.join('/');

  switch (segment) {
    case 'home':
      return { viewMode: 'home' };
    case 'evo101':
      return {
        viewMode: 'evo101',
        evo101Unit: arg ? decodeURIComponent(arg) : 'intro',
      };
    case 'treeroom':
      return {
        viewMode: 'treeroom',
        treeRoomTab: VALID_TREEROOM_TABS.has(arg as TreeRoomTab)
          ? (arg as TreeRoomTab)
          : 'primer',
      };
    case 'teach':
      return { viewMode: 'teach' };
    case 'commons':
      return { viewMode: 'commons' };
    case 'resources':
    case 'books':
      return { viewMode: 'books' };
    case 'chapter':
      return arg ? { viewMode: 'chapter', chapterId: decodeURIComponent(arg) } : { viewMode: 'chapter' };
    case 'blog':
      return { viewMode: 'blog', blogId: arg ? decodeURIComponent(arg) : null };
    case 'proof':
      return {
        viewMode: 'proof',
        proofTab: VALID_PROOF_TABS.has(arg as ProofSectionTab) ? (arg as ProofSectionTab) : 'stage0',
      };
    case 'gossip':
      return {
        viewMode: 'gossip',
        gossipTopicId: VALID_GOSSIP_TOPICS.has(arg as GossipTopicId)
          ? (arg as GossipTopicId)
          : 'genetic-drift',
      };
    case 'roadmap':
      return { viewMode: 'map' };
    case 'roadmaps':
      return {
        viewMode: 'roadmaps',
        roadmapId: rest[0] ? decodeURIComponent(rest[0]) : undefined,
      };
    case 'feed':
      return { viewMode: 'feed' };
    case 'papers':
      return {
        viewMode: 'papers',
        paperId: rest[0] ? decodeURIComponent(rest[0]) : null,
      };
    case 'saved':
      return { viewMode: 'saved' };
    case 'notifications':
      return { viewMode: 'notifications' };
    case 'workbench':
      return { viewMode: 'chapter', chapterId: 'bioinfo-ch1' };
    case 'auth':
      return { viewMode: 'auth' };
    case 'u':
      if (!arg) return null;
      return {
        viewMode: 'profile',
        handle: decodeURIComponent(rest[0]).replace(/^@+/, '').toLowerCase(),
      };
    case 'onboarding':
      return { viewMode: 'onboarding' };
    case 'write':
      return { viewMode: 'blogger' };
    case 'admin': {
      const sub = rest[0]?.toLowerCase();
      const adminSection =
        sub === 'blogs' || sub === 'reports' || sub === 'users' ? sub : undefined;
      return { viewMode: 'admin', adminSection };
    }
    default:
      return null;
  }
}

export function parseHashRoute(rawHash: string): ParsedRoute | null {
  return parseSegments(rawHash.replace(/^#\/?/, ''));
}

export function parsePathRoute(rawPathname: string): ParsedRoute | null {
  return parseSegments(rawPathname.replace(/^\/+/, ''));
}

export function buildRoutePath(route: ParsedRoute): string | null {
  if (route.viewMode === 'profile') {
    const clean = (route.handle ?? '').trim().replace(/^@+/, '').toLowerCase();
    return clean ? `/u/${encodeURIComponent(clean)}` : '/onboarding';
  }
  if (route.viewMode === 'onboarding') {
    return '/onboarding';
  }
  if (route.viewMode === 'roadmaps') {
    return route.roadmapId
      ? `/roadmaps/${encodeURIComponent(route.roadmapId)}`
      : '/roadmaps';
  }
  if (route.viewMode === 'feed') {
    return '/feed';
  }
  if (route.viewMode === 'papers') {
    return route.paperId ? `/papers/${encodeURIComponent(route.paperId)}` : '/papers';
  }
  if (route.viewMode === 'saved') {
    return '/saved';
  }
  if (route.viewMode === 'notifications') {
    return '/notifications';
  }
  if (route.viewMode === 'admin' && route.adminSection) {
    return `/admin/${route.adminSection}`;
  }
  return null;
}

export function buildRouteHash(route: ParsedRoute): string {
  switch (route.viewMode) {
    case 'home':
      return '#/';
    case 'evo101':
      return `#/evo101/${encodeURIComponent(route.evo101Unit ?? 'intro')}`;
    case 'treeroom':
      return `#/treeroom/${route.treeRoomTab ?? 'primer'}`;
    case 'teach':
      return '#/teach';
    case 'commons':
      return '#/commons';
    case 'books':
      return '#/resources';
    case 'chapter':
      return route.chapterId ? `#/chapter/${encodeURIComponent(route.chapterId)}` : '#/chapter';
    case 'blog':
      return route.blogId ? `#/blog/${encodeURIComponent(route.blogId)}` : '#/blog';
    case 'proof':
      return `#/proof/${route.proofTab ?? 'stage0'}`;
    case 'gossip':
      return `#/gossip/${route.gossipTopicId ?? 'genetic-drift'}`;
    case 'map':
      return '#/roadmap';
    case 'roadmaps':
      return route.roadmapId
        ? `#/roadmaps/${encodeURIComponent(route.roadmapId)}`
        : '#/roadmaps';
    case 'feed':
      return '#/feed';
    case 'papers':
      return route.paperId ? `#/papers/${encodeURIComponent(route.paperId)}` : '#/papers';
    case 'saved':
      return '#/saved';
    case 'notifications':
      return '#/notifications';
    case 'auth':
      return '#/auth';
    case 'profile': {
      const clean = (route.handle ?? '').trim().replace(/^@+/, '').toLowerCase();
      return clean ? `#/u/${encodeURIComponent(clean)}` : '#/onboarding';
    }
    case 'onboarding':
      return '#/onboarding';
    case 'blogger':
      return '#/write';
    case 'admin':
      return route.adminSection ? `#/admin/${route.adminSection}` : '#/admin';
  }
}

export function getShareableUrl(route: ParsedRoute): string {
  const path = buildRoutePath(route);
  if (typeof window === 'undefined') return path ?? buildRouteHash(route);
  if (path) {
    return `${window.location.origin}${path}`;
  }
  const hash = buildRouteHash(route);
  return `${window.location.origin}/${hash}`;
}

export function readInitialRoute(): ParsedRoute | null {
  if (typeof window === 'undefined') return null;

  // Support GitHub Pages 404 fallback query (?route=blog/...)
  const params = new URLSearchParams(window.location.search);
  const redirectRoute = params.get('route');
  if (redirectRoute) {
    const parsed = parseHashRoute(redirectRoute);
    if (parsed) {
      const cleanPath = buildRoutePath(parsed);
      if (cleanPath) {
        window.history.replaceState(null, '', cleanPath);
      } else {
        window.history.replaceState(null, '', `${window.location.pathname}${buildRouteHash(parsed)}`);
      }
      return parsed;
    }
  }

  // Hash compatibility: redirect #/u/:handle and #/onboarding to clean path URLs
  if (window.location.hash) {
    const hashParsed = parseHashRoute(window.location.hash);
    if (hashParsed) {
      const cleanPath = buildRoutePath(hashParsed);
      if (cleanPath) {
        window.history.replaceState(null, '', cleanPath);
      }
      return hashParsed;
    }
  }

  // Path routing support for /u/:handle and /onboarding (and direct route paths)
  if (window.location.pathname && window.location.pathname !== '/') {
    const pathParsed = parsePathRoute(window.location.pathname);
    if (pathParsed) {
      return pathParsed;
    }
  }

  return null;
}
