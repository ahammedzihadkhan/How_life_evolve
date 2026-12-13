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
  | 'blog'
  | 'proof'
  | 'gossip'
  | 'auth'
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
  'misinterpretations',
  'field-guide',
]);

const VALID_GOSSIP_TOPICS = new Set<GossipTopicId>(EVOLUTION_GOSSIP_ORDER);

export function parseHashRoute(rawHash: string): ParsedRoute | null {
  const cleaned = rawHash.replace(/^#\/?/, '').trim();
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
    case 'workbench':
      return { viewMode: 'chapter', chapterId: 'bioinfo-ch1' };
    case 'auth':
      return { viewMode: 'auth' };
    case 'write':
      return { viewMode: 'blogger' };
    case 'admin':
      return { viewMode: 'admin' };
    default:
      return null;
  }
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
      return '#/books';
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
    case 'auth':
      return '#/auth';
    case 'blogger':
      return '#/write';
    case 'admin':
      return '#/admin';
  }
}

export function getShareableUrl(route: ParsedRoute): string {
  const hash = buildRouteHash(route);
  if (typeof window === 'undefined') return hash;
  return `${window.location.origin}${window.location.pathname}${hash}`;
}

export function readInitialRoute(): ParsedRoute | null {
  if (typeof window === 'undefined') return null;

  // Support GitHub Pages 404 fallback query (?route=blog/...)
  const params = new URLSearchParams(window.location.search);
  const redirectRoute = params.get('route');
  if (redirectRoute) {
    const parsed = parseHashRoute(redirectRoute);
    if (parsed) {
      window.history.replaceState(null, '', `${window.location.pathname}${buildRouteHash(parsed)}`);
      return parsed;
    }
  }

  return parseHashRoute(window.location.hash);
}
