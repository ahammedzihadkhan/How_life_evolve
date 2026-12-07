import type { ProofSectionTab } from '../components/EvolutionProofView';

export type AppViewMode =
  | 'home'
  | 'chapter'
  | 'map'
  | 'workbench'
  | 'blog'
  | 'proof'
  | 'auth'
  | 'blogger'
  | 'admin';

export interface ParsedRoute {
  viewMode: AppViewMode;
  chapterId?: string;
  blogId?: string | null;
  proofTab?: ProofSectionTab;
}

const VALID_PROOF_TABS = new Set<ProofSectionTab>([
  'stage0',
  'experiments',
  'evidence',
  'myths',
  'glossary',
]);

export function parseHashRoute(rawHash: string): ParsedRoute | null {
  const cleaned = rawHash.replace(/^#\/?/, '').trim();
  if (!cleaned) return null;

  const [segment, ...rest] = cleaned.split('/').filter(Boolean);
  const arg = rest.join('/');

  switch (segment) {
    case 'home':
      return { viewMode: 'home' };
    case 'chapter':
      return arg ? { viewMode: 'chapter', chapterId: decodeURIComponent(arg) } : { viewMode: 'chapter' };
    case 'blog':
      return { viewMode: 'blog', blogId: arg ? decodeURIComponent(arg) : null };
    case 'proof':
      return {
        viewMode: 'proof',
        proofTab: VALID_PROOF_TABS.has(arg as ProofSectionTab) ? (arg as ProofSectionTab) : 'stage0',
      };
    case 'roadmap':
      return { viewMode: 'map' };
    case 'workbench':
      return { viewMode: 'workbench' };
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
    case 'chapter':
      return route.chapterId ? `#/chapter/${encodeURIComponent(route.chapterId)}` : '#/chapter';
    case 'blog':
      return route.blogId ? `#/blog/${encodeURIComponent(route.blogId)}` : '#/blog';
    case 'proof':
      return `#/proof/${route.proofTab ?? 'stage0'}`;
    case 'map':
      return '#/roadmap';
    case 'workbench':
      return '#/workbench';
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
