import type { LearnerLevel } from './profile';

export type RoadmapNodeKind = 'chapter' | 'lab' | 'myth' | 'video' | 'paper' | 'quiz';

export type NodeProgressState = 'locked' | 'unlocked' | 'started' | 'completed';

export interface BilingualText {
  en: string;
  bn: string;
}

export interface RoadmapNodeDef {
  id: string;
  title: BilingualText;
  description: BilingualText;
  kind: RoadmapNodeKind;
  content_ref: string;
  position: { x: number; y: number };
  estimated_minutes?: number;
  sort_order?: number;
}

export interface RoadmapEdgeDef {
  from_node: string;
  to_node: string;
}

export interface RoadmapDef {
  id: string;
  slug?: string;
  title: BilingualText;
  description: BilingualText;
  level: LearnerLevel;
  sort_order: number;
  nodes: RoadmapNodeDef[];
  edges: RoadmapEdgeDef[];
}

export interface RoadmapSummary {
  id: string;
  title: BilingualText;
  description: BilingualText;
  level: LearnerLevel;
  sort_order: number;
  node_count: number;
  started_count: number;
  completed_count: number;
  completion_pct: number;
}

export interface NodeProgressRecord {
  node_id: string;
  roadmap_id?: string;
  state: 'started' | 'completed';
  started_at?: string | null;
  completed_at?: string | null;
}

export interface RoadmapNodeWithStatus extends RoadmapNodeDef {
  unlocked: boolean;
  state: NodeProgressState;
  prerequisites: string[];
}

export interface RoadmapDetailResponse {
  roadmap: {
    id: string;
    title: BilingualText;
    description: BilingualText;
    level: LearnerLevel;
    sort_order: number;
  };
  nodes: RoadmapNodeWithStatus[];
  edges: RoadmapEdgeDef[];
  progress: Record<string, NodeProgressRecord>;
  completed_count: number;
  started_count: number;
  completion_pct: number;
}

export interface NodeProgressSummary {
  items: NodeProgressRecord[];
  completed_count: number;
  started_count: number;
  streak_days: number;
  badges: Array<{
    id: string;
    label_en: string;
    label_bn: string;
    description_en?: string;
    description_bn?: string;
  }>;
}

export interface NextRoadmapNodeResponse {
  roadmap_id: string;
  node: RoadmapNodeWithStatus | null;
  all_completed: boolean;
}

export interface PlacementSubmission {
  misconception_answers: Record<string, boolean>;
  quiz_answers: Record<string, number>;
  wrongMythIds?: string[];
}

export interface PlacementResult {
  misconception_score: number;
  misconception_total: number;
  wrong_myth_ids: string[];
  quiz_score: number;
  quiz_total: number;
  total_score: number;
  total_questions: number;
  recommended_level: LearnerLevel;
  recommended_roadmap_id: string;
  persisted?: boolean;
}

export function resolveBilingual(text: BilingualText | string | undefined, isBn: boolean): string {
  if (!text) return '';
  if (typeof text === 'string') return text;
  return isBn ? text.bn || text.en : text.en || text.bn;
}
