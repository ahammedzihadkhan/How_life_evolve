import evolutionFromZeroRaw from '../../content/roadmaps/evolution-from-zero.json';
import bioinformaticsFoundationsRaw from '../../content/roadmaps/bioinformatics-foundations.json';
import becomingAResearcherRaw from '../../content/roadmaps/becoming-a-researcher.json';
import type {
  NodeProgressRecord,
  NodeProgressState,
  RoadmapDef,
  RoadmapDetailResponse,
  RoadmapNodeWithStatus,
  RoadmapSummary,
} from '../types/roadmap';

const GUEST_NODE_PROGRESS_KEY = 'hle_guest_node_progress_v1';

export const STATIC_ROADMAPS: ReadonlyArray<RoadmapDef> = [
  evolutionFromZeroRaw as RoadmapDef,
  bioinformaticsFoundationsRaw as RoadmapDef,
  becomingAResearcherRaw as RoadmapDef,
].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

export function loadGuestNodeProgress(): Record<string, NodeProgressRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(GUEST_NODE_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, NodeProgressRecord>)
      : {};
  } catch {
    return {};
  }
}

export function saveGuestNodeProgress(progress: Record<string, NodeProgressRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_NODE_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildLocalRoadmapDetail(
  roadmapId: string,
  progressMap: Record<string, NodeProgressRecord>
): RoadmapDetailResponse | null {
  const def = STATIC_ROADMAPS.find((r) => r.id === roadmapId || r.slug === roadmapId);
  if (!def) return null;

  const prereqsByNode = new Map<string, string[]>();
  for (const node of def.nodes) {
    prereqsByNode.set(node.id, []);
  }
  for (const edge of def.edges) {
    const list = prereqsByNode.get(edge.to_node);
    if (list) list.push(edge.from_node);
  }

  let completedCount = 0;
  let startedCount = 0;

  const nodes: RoadmapNodeWithStatus[] = def.nodes.map((node) => {
    const prereqs = prereqsByNode.get(node.id) ?? [];
    const unlocked = prereqs.every((p) => progressMap[p]?.state === 'completed');
    const saved = progressMap[node.id];

    let state: NodeProgressState = unlocked ? 'unlocked' : 'locked';
    if (saved?.state === 'completed') {
      state = 'completed';
      completedCount += 1;
    } else if (saved?.state === 'started') {
      state = 'started';
      startedCount += 1;
    }

    return {
      ...node,
      unlocked,
      state,
      prerequisites: prereqs,
    };
  });

  const completionPct =
    nodes.length > 0 ? Math.round((completedCount / nodes.length) * 100) : 0;

  return {
    roadmap: {
      id: def.id,
      title: def.title,
      description: def.description,
      level: def.level,
      sort_order: def.sort_order,
    },
    nodes,
    edges: def.edges,
    progress: progressMap,
    completed_count: completedCount,
    started_count: startedCount,
    completion_pct: completionPct,
  };
}

export function getAllLocalRoadmapSummaries(
  progressMap: Record<string, NodeProgressRecord>
): RoadmapSummary[] {
  return STATIC_ROADMAPS.map((def) => {
    let completedCount = 0;
    let startedCount = 0;
    for (const node of def.nodes) {
      const rec = progressMap[node.id];
      if (rec?.state === 'completed') completedCount += 1;
      else if (rec?.state === 'started') startedCount += 1;
    }
    const nodeCount = def.nodes.length;
    return {
      id: def.id,
      title: def.title,
      description: def.description,
      level: def.level,
      sort_order: def.sort_order,
      node_count: nodeCount,
      started_count: startedCount,
      completed_count: completedCount,
      completion_pct: nodeCount > 0 ? Math.round((completedCount / nodeCount) * 100) : 0,
    };
  });
}

export interface LearningBadge {
  id: string;
  labelEn: string;
  labelBn: string;
  descEn: string;
  descBn: string;
  earned: boolean;
}

export function computeLocalBadges(
  progressMap: Record<string, NodeProgressRecord>,
  completedChaptersCount: number
): LearningBadge[] {
  const mythNodes = ['ez-myth-theory', 'ez-myth-monkeys', 'ez-myth-chance'];
  const mythDone = mythNodes.filter((id) => progressMap[id]?.state === 'completed').length;
  const totalNodesStartedOrDone = Object.values(progressMap).length;
  const totalNodesCompleted = Object.values(progressMap).filter(
    (p) => p.state === 'completed'
  ).length;
  const evoZeroSummary = getAllLocalRoadmapSummaries(progressMap).find(
    (s) => s.id === 'evolution-from-zero'
  );

  return [
    {
      id: 'first-path',
      labelEn: 'First Path Started',
      labelBn: 'প্রথম পথ শুরু',
      descEn: 'Started your first roadmap node.',
      descBn: 'রোডম্যাপের প্রথম ধাপ শুরু করেছেন।',
      earned: totalNodesStartedOrDone >= 1,
    },
    {
      id: 'myth-buster',
      labelEn: 'Myth Buster',
      labelBn: 'মিথ বাস্টার',
      descEn: 'Completed all 3 starter myth-buster steps.',
      descBn: 'শুরুর ৩টি ভুল ধারণা খণ্ডন সম্পন্ন করেছেন।',
      earned: mythDone >= 3,
    },
    {
      id: 'evolution-explorer',
      labelEn: 'Evolution Explorer',
      labelBn: 'বিবর্তন অভিযাত্রী',
      descEn: 'Completed 5+ steps or 3+ chapters.',
      descBn: '৫টি ধাপ বা ৩টি অধ্যায় সম্পন্ন করেছেন।',
      earned: totalNodesCompleted >= 5 || completedChaptersCount >= 3,
    },
    {
      id: 'zero-to-hero',
      labelEn: 'Path A Graduate',
      labelBn: 'পথ ক সম্পন্নকারী',
      descEn: 'Finished Evolution from Zero.',
      descBn: 'শূন্য থেকে বিবর্তন রোডম্যাপ সম্পন্ন করেছেন।',
      earned: Boolean(evoZeroSummary && evoZeroSummary.completion_pct >= 100),
    },
  ];
}

export function computeLocalStreakDays(
  progressMap: Record<string, NodeProgressRecord>
): number {
  const daySet = new Set<string>();
  for (const rec of Object.values(progressMap)) {
    const stamp = rec.completed_at ?? rec.started_at;
    if (stamp && stamp.length >= 10) {
      daySet.add(stamp.slice(0, 10));
    }
  }
  return daySet.size;
}
