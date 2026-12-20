import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  FileText,
  FlaskConical,
  HelpCircle,
  Lock,
  Play,
  ShieldAlert,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  buildLocalRoadmapDetail,
  getAllLocalRoadmapSummaries,
  loadGuestNodeProgress,
  saveGuestNodeProgress,
} from '../data/roadmaps';
import {
  apiFetchRoadmapDetail,
  apiFetchRoadmaps,
  apiUpdateNodeProgress,
} from '../db/apiClient';
import { getLearnerLevelLabel } from '../types/profile';
import {
  resolveBilingual,
  type NodeProgressRecord,
  type RoadmapDetailResponse,
  type RoadmapNodeKind,
  type RoadmapNodeWithStatus,
  type RoadmapSummary,
} from '../types/roadmap';
import type { ProofSectionTab } from './EvolutionProofView';
import { MisconceptionPlacementPanel } from './MisconceptionPlacementPanel';
import { ProgressRing } from './ProgressRing';

interface RoadmapViewProps {
  initialRoadmapId?: string;
  onSelectRoadmapId?: (roadmapId: string) => void;
  onGoHome: () => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenProof: (tab?: ProofSectionTab) => void;
  onOpenEvo101?: (unitId?: string) => void;
  onOpenTreeRoom?: (tab?: 'primer' | 'misinterpretations' | 'field-guide') => void;
  onOpenBlog?: (postId?: string) => void;
  onOpenClassicMap?: () => void;
}

const NODE_WIDTH = 210;
const NODE_HEIGHT = 86;

const KIND_META: Record<
  RoadmapNodeKind,
  { icon: typeof BookOpen; en: string; bn: string }
> = {
  chapter: { icon: BookOpen, en: 'Chapter', bn: 'অধ্যায়' },
  lab: { icon: FlaskConical, en: 'Interactive Lab', bn: 'ল্যাব' },
  myth: { icon: ShieldAlert, en: 'Myth Buster', bn: 'মিথ বাস্টার' },
  video: { icon: Video, en: 'Video', bn: 'ভিডিও' },
  paper: { icon: FileText, en: 'Paper / Essay', bn: 'প্রবন্ধ' },
  quiz: { icon: HelpCircle, en: 'Quiz', bn: 'কুইজ' },
};

export function RoadmapView({
  initialRoadmapId,
  onSelectRoadmapId,
  onGoHome,
  onSelectChapter,
  onOpenProof,
  onOpenEvo101,
  onOpenTreeRoom,
  onOpenBlog,
  onOpenClassicMap,
}: RoadmapViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { actor, dbMode } = useAuth();

  const [summaries, setSummaries] = useState<RoadmapSummary[]>(() =>
    getAllLocalRoadmapSummaries(loadGuestNodeProgress())
  );
  const [activeId, setActiveId] = useState<string>(
    initialRoadmapId || 'evolution-from-zero'
  );
  const [detail, setDetail] = useState<RoadmapDetailResponse | null>(() =>
    buildLocalRoadmapDetail(
      initialRoadmapId || 'evolution-from-zero',
      loadGuestNodeProgress()
    )
  );
  const [loading, setLoading] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [savingNode, setSavingNode] = useState(false);
  const [newlyUnlocked, setNewlyUnlocked] = useState<string[]>([]);
  const [showPlacement, setShowPlacement] = useState(false);

  const [guestProgress, setGuestProgress] = useState<Record<string, NodeProgressRecord>>(
    () => loadGuestNodeProgress()
  );

  // Sync external initialRoadmapId changes
  useEffect(() => {
    if (initialRoadmapId && initialRoadmapId !== activeId) {
      setActiveId(initialRoadmapId);
      setSelectedNodeId(null);
      setNewlyUnlocked([]);
    }
  }, [initialRoadmapId]);

  // Load summaries
  useEffect(() => {
    let cancelled = false;
    const loadSummaries = async () => {
      if (dbMode === 'api') {
        const remote = await apiFetchRoadmaps();
        if (!cancelled && remote && remote.length > 0) {
          setSummaries(remote);
          return;
        }
      }
      if (!cancelled) {
        setSummaries(getAllLocalRoadmapSummaries(guestProgress));
      }
    };
    void loadSummaries();
    return () => {
      cancelled = true;
    };
  }, [dbMode, guestProgress, actor.id]);

  // Load active roadmap detail
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const loadDetail = async () => {
      if (dbMode === 'api') {
        const remote = await apiFetchRoadmapDetail(activeId);
        if (!cancelled && remote) {
          setDetail(remote);
          setLoading(false);
          return;
        }
      }
      const local = buildLocalRoadmapDetail(activeId, guestProgress);
      if (!cancelled) {
        setDetail(local);
        setLoading(false);
      }
    };
    void loadDetail();
    return () => {
      cancelled = true;
    };
  }, [activeId, dbMode, guestProgress, actor.id]);

  const handleSelectPath = (roadmapId: string) => {
    setActiveId(roadmapId);
    setSelectedNodeId(null);
    setNewlyUnlocked([]);
    onSelectRoadmapId?.(roadmapId);
  };

  const selectedNode = useMemo<RoadmapNodeWithStatus | null>(() => {
    if (!detail || !selectedNodeId) return null;
    return detail.nodes.find((n) => n.id === selectedNodeId) ?? null;
  }, [detail, selectedNodeId]);

  const nextRecommendedNode = useMemo<RoadmapNodeWithStatus | null>(() => {
    if (!detail) return null;
    return (
      detail.nodes.find((n) => n.unlocked && n.state === 'started') ??
      detail.nodes.find((n) => n.unlocked && n.state !== 'completed') ??
      null
    );
  }, [detail]);

  // Normalize DAG coordinates to a clean SVG canvas
  const layout = useMemo(() => {
    if (!detail || detail.nodes.length === 0) {
      return { width: 820, height: 340, nodeMap: new Map<string, { x: number; y: number }>() };
    }
    const xs = detail.nodes.map((n) => n.position.x);
    const ys = detail.nodes.map((n) => n.position.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);

    const padX = 28;
    const padY = 28;
    const scaleX = maxX - minX < 350 ? 1.65 : 1;
    const scaleY = maxY - minY < 160 ? 1.35 : 1;

    const nodeMap = new Map<string, { x: number; y: number }>();
    for (const node of detail.nodes) {
      nodeMap.set(node.id, {
        x: padX + (node.position.x - minX) * scaleX,
        y: padY + (node.position.y - minY) * scaleY,
      });
    }

    const width = Math.max(760, padX * 2 + (maxX - minX) * scaleX + NODE_WIDTH);
    const height = Math.max(300, padY * 2 + (maxY - minY) * scaleY + NODE_HEIGHT);
    return { width, height, nodeMap };
  }, [detail]);

  const handleSetNodeState = async (
    node: RoadmapNodeWithStatus,
    state: 'started' | 'completed'
  ) => {
    setSavingNode(true);
    setNewlyUnlocked([]);
    try {
      if (dbMode === 'api' && actor.role !== 'visitor') {
        const res = await apiUpdateNodeProgress(node.id, state);
        if (res.ok) {
          setNewlyUnlocked(res.newly_unlocked_node_ids ?? []);
          const refreshed = await apiFetchRoadmapDetail(activeId);
          if (refreshed) setDetail(refreshed);
          const refreshedSummaries = await apiFetchRoadmaps();
          if (refreshedSummaries) setSummaries(refreshedSummaries);
          return;
        }
      }

      // Guest / offline fallback persistence
      const prevUnlocked = new Set(
        (detail?.nodes ?? []).filter((n) => n.unlocked).map((n) => n.id)
      );
      const nextMap: Record<string, NodeProgressRecord> = {
        ...guestProgress,
        [node.id]: {
          node_id: node.id,
          roadmap_id: activeId,
          state,
          started_at: guestProgress[node.id]?.started_at ?? new Date().toISOString(),
          completed_at: state === 'completed' ? new Date().toISOString() : null,
        },
      };
      setGuestProgress(nextMap);
      saveGuestNodeProgress(nextMap);
      const updatedDetail = buildLocalRoadmapDetail(activeId, nextMap);
      if (updatedDetail) {
        setDetail(updatedDetail);
        const freshUnlocked = updatedDetail.nodes
          .filter((n) => n.unlocked && !prevUnlocked.has(n.id))
          .map((n) => n.id);
        setNewlyUnlocked(freshUnlocked);
      }
      setSummaries(getAllLocalRoadmapSummaries(nextMap));
    } finally {
      setSavingNode(false);
    }
  };

  const handleOpenNodeContent = (node: RoadmapNodeWithStatus) => {
    const ref = node.content_ref.trim();
    if (node.kind === 'myth' || ref.startsWith('myth:') || ref.startsWith('proof:')) {
      onOpenProof('myths');
      return;
    }
    const evidenceIds = new Set([
      'transitional-fossils',
      'shared-dna-typos',
      'medicine-survival',
    ]);
    if (evidenceIds.has(ref)) {
      onOpenProof('evidence');
      return;
    }
    const blogIds = new Set([
      'ecoli-long-term-evolution-experiment',
      'kolkata-hotel-mystery-fact-vs-theory',
      'neanderthal-vs-sapiens-3d-skeleton',
      'dna-typos-speciation',
      'blind-watchmaker-habitats',
      'genetic-drift-luck',
      'genetic-drift-evolution-blind-luck-gossip',
    ]);
    if ((node.kind === 'paper' || ref.startsWith('blog:')) && onOpenBlog) {
      const slug = ref.startsWith('blog:') ? ref.slice('blog:'.length) : ref;
      if (blogIds.has(slug) || ref.startsWith('blog:')) {
        onOpenBlog(slug);
        return;
      }
      onOpenProof('evidence');
      return;
    }
    if (ref.startsWith('evo101:') && onOpenEvo101) {
      onOpenEvo101(ref.slice('evo101:'.length) || 'intro');
      return;
    }
    if (ref.startsWith('treeroom:') && onOpenTreeRoom) {
      const tab = ref.slice('treeroom:'.length);
      onOpenTreeRoom(
        tab === 'misinterpretations' || tab === 'field-guide' ? tab : 'primer'
      );
      return;
    }
    if (ref.startsWith('blog:') && onOpenBlog) {
      onOpenBlog(ref.slice('blog:'.length));
      return;
    }
    if (ref === 'proof/evidence') {
      onOpenProof('evidence');
      return;
    }
    if (ref === 'proof/experiments') {
      onOpenProof('experiments');
      return;
    }
    if (ref === 'proof/stage0') {
      onOpenProof('stage0');
      return;
    }
    if (ref === 'proof/glossary') {
      onOpenProof('glossary');
      return;
    }
    // Strip optional prefix like chapter:, lab:, quiz:, video:, paper:
    const stripped = ref.replace(/^(chapter|lab|quiz|video|paper):/, '');
    if (stripped.startsWith('http://') || stripped.startsWith('https://')) {
      window.open(stripped, '_blank', 'noreferrer');
      return;
    }
    onSelectChapter(stripped);
  };

  return (
    <div className="mx-auto w-full max-w-[1200px] px-2.5 py-4 sm:px-6 sm:py-7 space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 hairline-b">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{isBn ? 'হোম পেজে ফিরুন' : 'Back to Home'}</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {isBn ? 'শেখার রোডম্যাপ (Guided Learning Paths)' : 'Learning Roadmaps'}
          </h1>
          <p className="max-w-2xl text-xs sm:text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'তিনটি ধাপে সাজানো পথ থেকে নিজের স্তর বেছে নিন। প্রতিটি ধাপ শেষ করলে পরের ধাপ খুলে যাবে।'
              : 'Follow a structured DAG path from your first myth-buster through bioinformatics pipelines and research skills.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPlacement((v) => !v)}
            className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3.5 text-xs font-medium"
            style={
              showPlacement
                ? {
                    backgroundColor: 'var(--accent)',
                    borderColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                  }
                : {
                    backgroundColor: 'var(--accent-amber-soft)',
                    borderColor: 'rgba(217, 119, 6, 0.35)',
                    color: 'var(--accent-amber)',
                  }
            }
          >
            <Compass className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>{isBn ? 'প্লেসমেন্ট কুইজ' : 'Placement Quiz'}</span>
          </button>

          {onOpenClassicMap && (
            <button
              type="button"
              onClick={onOpenClassicMap}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)]"
            >
              <span>{isBn ? 'পুরো কোর্স ম্যাপ' : 'Classic Course Map'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Placement Quiz Panel (toggleable) */}
      {showPlacement && (
        <MisconceptionPlacementPanel
          onOpenMyths={() => onOpenProof('myths')}
          onSelectRoadmap={(id) => {
            handleSelectPath(id);
            setShowPlacement(false);
          }}
        />
      )}

      {/* 3 Roadmap Switcher Cards */}
      <div className="grid gap-3.5 md:grid-cols-3">
        {summaries.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPath(item.id)}
              className="surface-card btn-transition flex items-center justify-between gap-3 rounded-[16px] p-4 text-left"
              style={
                active
                  ? {
                      borderColor: 'var(--accent)',
                      backgroundColor: 'var(--accent-soft)',
                    }
                  : undefined
              }
            >
              <div className="min-w-0 space-y-1">
                <span className="inline-flex rounded-full bg-[var(--bg-raised)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-muted)] border border-[var(--hairline)]">
                  {getLearnerLevelLabel(item.level, isBn)}
                </span>
                <div className="font-display text-base sm:text-lg text-[var(--ink-primary)] leading-snug">
                  {resolveBilingual(item.title, isBn)}
                </div>
                <div className="text-xs text-[var(--ink-muted)] tabular-nums">
                  {isBn
                    ? `${item.completed_count}/${item.node_count} ধাপ সম্পন্ন`
                    : `${item.completed_count}/${item.node_count} steps completed`}
                </div>
              </div>
              <ProgressRing
                percent={item.completion_pct}
                size={54}
                label={resolveBilingual(item.title, isBn)}
              />
            </button>
          );
        })}
      </div>

      {/* Next Recommended Step Banner */}
      {nextRecommendedNode && (
        <div
          className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-[14px] border p-4"
          style={{
            borderColor: 'var(--accent)',
            backgroundColor: 'var(--accent-soft)',
          }}
        >
          <div className="min-w-0 space-y-0.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-ink)]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>
                {isBn ? 'পরবর্তী প্রস্তাবিত ধাপ' : 'Next Recommended Step'}
              </span>
            </div>
            <div className="font-display text-base sm:text-lg text-[var(--ink-primary)]">
              {resolveBilingual(nextRecommendedNode.title, isBn)}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedNodeId(nextRecommendedNode.id)}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
            >
              <span>{isBn ? 'বিস্তারিত দেখুন' : 'Inspect Step'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenNodeContent(nextRecommendedNode)}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] px-4 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <span>{isBn ? 'এখন শুরু করুন' : 'Start Step'}</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
          </div>
        </div>
      )}

      {/* Interactive DAG Graph + Side Drawer */}
      <div className={`grid gap-4 ${selectedNode ? 'lg:grid-cols-[1fr_340px]' : ''}`}>
        <div className="surface-card rounded-[16px] p-4 space-y-3 min-w-0">
          {detail && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-3">
              <div>
                <h2 className="font-display text-lg text-[var(--ink-primary)]">
                  {resolveBilingual(detail.roadmap.title, isBn)}
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {resolveBilingual(detail.roadmap.description, isBn)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--semantic-pos)]" />
                  <span>{isBn ? 'সম্পন্ন' : 'Completed'}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-amber)]" />
                  <span>{isBn ? 'চলমান' : 'Started'}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-card)]" />
                  <span>{isBn ? 'উন্মুক্ত' : 'Unlocked'}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3 w-3" strokeWidth={1.7} />
                  <span>{isBn ? 'লকড' : 'Locked'}</span>
                </span>
              </div>
            </div>
          )}

          {loading ? (
            <div className="py-16 text-center text-xs text-[var(--ink-muted)]">
              {isBn ? 'রোডম্যাপ লোড হচ্ছে...' : 'Loading roadmap graph...'}
            </div>
          ) : !detail ? (
            <div className="py-16 text-center text-xs text-[var(--ink-muted)]">
              {isBn ? 'রোডম্যাপটি পাওয়া যায়নি।' : 'Roadmap not found.'}
            </div>
          ) : (
            <div className="overflow-x-auto pb-2">
              <div
                className="relative"
                style={{ width: layout.width, height: layout.height }}
              >
                {/* SVG Directed Edges */}
                <svg
                  aria-hidden="true"
                  width={layout.width}
                  height={layout.height}
                  className="pointer-events-none absolute inset-0"
                >
                  <defs>
                    <marker
                      id="roadmap-arrow"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--hairline-strong)" />
                    </marker>
                    <marker
                      id="roadmap-arrow-active"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
                    </marker>
                  </defs>
                  {detail.edges.map((edge, idx) => {
                    const from = layout.nodeMap.get(edge.from_node);
                    const to = layout.nodeMap.get(edge.to_node);
                    if (!from || !to) return null;
                    const fromNode = detail.nodes.find((n) => n.id === edge.from_node);
                    const isActiveEdge = fromNode?.state === 'completed';

                    const x1 = from.x + NODE_WIDTH;
                    const y1 = from.y + NODE_HEIGHT / 2;
                    const x2 = to.x;
                    const y2 = to.y + NODE_HEIGHT / 2;
                    const sameColumn = Math.abs(x2 - x1) < 20;

                    const pathD = sameColumn
                      ? `M ${from.x + NODE_WIDTH / 2} ${from.y + NODE_HEIGHT} L ${to.x + NODE_WIDTH / 2} ${to.y}`
                      : x2 >= x1
                        ? `M ${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}`
                        : `M ${from.x + NODE_WIDTH / 2} ${from.y + NODE_HEIGHT} C ${from.x + NODE_WIDTH / 2} ${Math.max(y1, y2) + 52}, ${to.x + NODE_WIDTH / 2} ${Math.max(y1, y2) + 52}, ${to.x + NODE_WIDTH / 2} ${to.y + NODE_HEIGHT}`;

                    return (
                      <path
                        key={`${edge.from_node}-${edge.to_node}-${idx}`}
                        d={pathD}
                        fill="none"
                        stroke={isActiveEdge ? 'var(--accent)' : 'var(--hairline-strong)'}
                        strokeWidth={isActiveEdge ? 2.4 : 1.7}
                        markerEnd={
                          isActiveEdge
                            ? 'url(#roadmap-arrow-active)'
                            : 'url(#roadmap-arrow)'
                        }
                      />
                    );
                  })}
                </svg>

                {/* DAG Node Cards */}
                {detail.nodes.map((node) => {
                  const pos = layout.nodeMap.get(node.id);
                  if (!pos) return null;
                  const meta = KIND_META[node.kind] ?? KIND_META.chapter;
                  const Icon = meta.icon;
                  const isSelected = selectedNodeId === node.id;

                  const borderColor = isSelected
                    ? 'var(--accent)'
                    : node.state === 'completed'
                      ? 'var(--semantic-pos)'
                      : node.state === 'started'
                        ? 'var(--accent-amber)'
                        : node.unlocked
                          ? 'var(--hairline-strong)'
                          : 'var(--hairline)';

                  const bgColor =
                    node.state === 'completed'
                      ? 'var(--accent-soft)'
                      : node.state === 'started'
                        ? 'var(--accent-amber-soft)'
                        : node.unlocked
                          ? 'var(--bg-card)'
                          : 'var(--bg-raised)';

                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => {
                        setSelectedNodeId(node.id);
                        setNewlyUnlocked([]);
                      }}
                      style={{
                        left: pos.x,
                        top: pos.y,
                        width: NODE_WIDTH,
                        height: NODE_HEIGHT,
                        borderColor,
                        backgroundColor: bgColor,
                        opacity: node.unlocked ? 1 : 0.72,
                        boxShadow: isSelected ? 'var(--shadow-hover)' : 'var(--shadow-sm)',
                      }}
                      className="btn-transition absolute flex flex-col justify-between rounded-[12px] border p-3 text-left hover:border-[var(--accent)]"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Icon className="h-3 w-3 text-[var(--accent)]" strokeWidth={1.8} />
                          <span>{isBn ? meta.bn : meta.en}</span>
                        </span>
                        {node.state === 'completed' ? (
                          <CheckCircle2
                            className="h-4 w-4 text-[var(--semantic-pos)] shrink-0"
                            strokeWidth={2.2}
                          />
                        ) : node.state === 'started' ? (
                          <Play
                            className="h-3.5 w-3.5 text-[var(--accent-amber)] shrink-0"
                            strokeWidth={2.2}
                          />
                        ) : !node.unlocked ? (
                          <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                        ) : null}
                      </div>
                      <div className="line-clamp-2 text-xs font-medium leading-snug text-[var(--ink-primary)]">
                        {resolveBilingual(node.title, isBn)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Node Detail Drawer */}
        {selectedNode && (
          <aside className="surface-card rounded-[16px] p-4 sm:p-5 space-y-4 h-fit">
            <div className="flex items-start justify-between gap-2 border-b border-[var(--hairline)] pb-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-raised)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--ink-muted)] border border-[var(--hairline)]">
                  <span>
                    {isBn
                      ? (KIND_META[selectedNode.kind] ?? KIND_META.chapter).bn
                      : (KIND_META[selectedNode.kind] ?? KIND_META.chapter).en}
                  </span>
                </div>
                <h3 className="font-display text-lg text-[var(--ink-primary)] leading-snug">
                  {resolveBilingual(selectedNode.title, isBn)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNodeId(null)}
                aria-label={isBn ? 'বন্ধ করো' : 'Close drawer'}
                className="btn-transition flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-[var(--ink-muted)] hover:bg-[var(--bg-raised)]"
              >
                <X className="h-4 w-4" strokeWidth={1.7} />
              </button>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
              {resolveBilingual(selectedNode.description, isBn)}
            </p>

            {/* Status chip */}
            <div className="text-xs">
              <span className="text-[var(--ink-muted)]">{isBn ? 'অবস্থা: ' : 'Status: '}</span>
              <span className="font-medium text-[var(--accent-ink)]">
                {selectedNode.state === 'completed'
                  ? isBn
                    ? 'সম্পন্ন'
                    : 'Completed'
                  : selectedNode.state === 'started'
                    ? isBn
                      ? 'চলমান'
                      : 'Started'
                    : selectedNode.unlocked
                      ? isBn
                        ? 'উন্মুক্ত'
                        : 'Unlocked'
                      : isBn
                        ? 'পূর্ববর্তী ধাপ সম্পন্ন করুন'
                        : 'Locked (complete prerequisites)'}
              </span>
            </div>

            {newlyUnlocked.length > 0 && (
              <div
                className="rounded-[10px] border px-3 py-2 text-xs"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent)',
                  color: 'var(--accent-ink)',
                }}
              >
                {isBn
                  ? `নতুন ${newlyUnlocked.length}টি ধাপ উন্মুক্ত হয়েছে!`
                  : `Unlocked ${newlyUnlocked.length} new step${newlyUnlocked.length === 1 ? '' : 's'}!`}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => handleOpenNodeContent(selectedNode)}
                className="btn-transition flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] text-xs font-medium"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                <span>{isBn ? 'মূল পাঠ খুলুন' : 'Open Lesson / Resource'}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={savingNode || selectedNode.state === 'started'}
                  onClick={() => handleSetNodeState(selectedNode, 'started')}
                  className="btn-transition h-9 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] disabled:opacity-50"
                >
                  {isBn ? 'শুরু করেছি' : 'Mark Started'}
                </button>
                <button
                  type="button"
                  disabled={savingNode || selectedNode.state === 'completed'}
                  onClick={() => handleSetNodeState(selectedNode, 'completed')}
                  className="btn-transition h-9 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] text-xs font-medium text-[var(--semantic-pos)] hover:border-[var(--semantic-pos)] disabled:opacity-50"
                >
                  {isBn ? 'সম্পন্ন করেছি' : 'Mark Complete'}
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
