export type TrackId = 'bioinformatics' | 'molbio' | 'evolution' | 'cellbio' | 'futuyma';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface AnalogySceneItem {
  tag: string;
  label: string;
  mapsTo: string;
}

export interface FormulaItem {
  label: string;
  latex: string;
  explanation: string;
}

export interface VisualBreakdownItem {
  title: string;
  detail: string;
  badge?: string;
  formula?: string;
}

export interface ConceptStep {
  step: number;
  title: string;
  description: string;
}

export interface CodeExample {
  title: string;
  language: string;
  description: string;
  code: string;
  outputPreview?: string;
}

export interface VisualPipeline {
  input: string;
  engine: string;
  output: string;
}

export interface VideoCompanion {
  title: string;
  channel: string;
  youtubeId: string;
  startSeconds?: number;
  watchUrl: string;
  summary: string;
}

export interface ChapterData {
  id: string;
  trackId: TrackId;
  number: number;
  level: DifficultyLevel;
  title: string;
  shortTitle: string;
  subtitle: string;
  estimatedMinutes: number;
  keywords: string[];
  sources?: string[];
  video?: VideoCompanion;
  visualPipeline: VisualPipeline;
  analogy: {
    title: string;
    story: string;
    keyTakeaway: string;
    sceneItems: AnalogySceneItem[];
  };
  lab: {
    title: string;
    subtitle: string;
    instructions: string;
    componentId: string;
  };
  coreConcept: {
    summary: string;
    formulas: FormulaItem[];
    breakdowns: VisualBreakdownItem[];
    workflowSteps: ConceptStep[];
  };
  practicalExample: CodeExample;
  quiz: QuizQuestion[];
  comingSoon?: boolean;
  comingSoonMeta?: {
    unitLabel: string;
    pdfPages: [number, number];
    words: number;
    visuals: number;
  };
  fullTextSource?: {
    bookSlug: string;
    markdownAssetUrl: string;
    assetBaseUrl: string;
    pdfPages: [number, number];
    words: number;
    authors: string;
    edition: string;
  };
}

export type Language = 'en' | 'bn';

export type DepthMode = 'beginner' | 'student' | 'researcher';

export interface ChapterTranslation {
  title: string;
  shortTitle: string;
  subtitle: string;
  visualPipeline?: VisualPipeline;
  video?: {
    title: string;
    summary: string;
  };
  analogy: {
    title: string;
    story: string;
    keyTakeaway: string;
    sceneItems: AnalogySceneItem[];
  };
  lab: {
    title: string;
    subtitle: string;
    instructions: string;
  };
  coreConcept: {
    summary: string;
    formulas: Array<{ label: string; explanation: string }>;
    breakdowns: Array<{ title: string; detail: string }>;
    workflowSteps: Array<{ title: string; description: string }>;
  };
  practicalExample: {
    title: string;
    description: string;
  };
  quiz: Array<{
    question: string;
    options: [string, string, string, string];
    explanation: string;
  }>;
}

export interface QuizResult {
  score: number;
  total: number;
  selectedAnswers: Record<string, number>;
}

export interface UserProgress {
  completedChapters: string[];
  bookmarks: string[];
  quizScores: Record<string, QuizResult>;
  activeTrack: TrackId;
  activeChapterId: string;
  theme: 'light' | 'dark';
  fontSize: number;
  graphicsScale?: number;
  language?: Language;
  depthMode?: DepthMode;
}

export interface TrackMeta {
  id: TrackId;
  volumeLabel: string;
  title: string;
  englishTitle: string;
  description: string;
  badge: string;
}

export type UserRole = 'visitor' | 'member' | 'blogger' | 'admin';

export interface UserAccount {
  id: string;
  name: string;
  handle?: string;
  bio?: string;
  avatarColor?: string;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  isVerifiedResearcher?: boolean;
  professionKind?: string | null;
  professionTitle?: string | null;
  institution?: string | null;
  field?: string | null;
  orcid?: string | null;
  scholarUrl?: string | null;
  website?: string | null;
  learnerLevel?: 'beginner' | 'intermediate' | 'advanced' | null;
  interests?: string[];
  preferredLang?: Language;
  email: string;
  password: string;
  role: 'member' | 'blogger' | 'admin';
  createdAt: string;
}

export type BlogBlockType = 'heading' | 'paragraph' | 'image' | 'video' | 'link';

export interface BlogBlock {
  id: string;
  type: BlogBlockType;
  contentEn: string;
  contentBn: string;
  url?: string;
  captionEn?: string;
  captionBn?: string;
}

export interface BlogComment {
  id: string;
  authorName: string;
  authorRole: UserRole;
  text: string;
  createdAt: string;
}

export interface PostEngagement {
  likes: number;
  stars: number;
  likedByUserIds: string[];
  starredByUserIds: string[];
  comments: BlogComment[];
}

export interface ReadingStats {
  totalSeconds: number;
  byItemSeconds: Record<string, number>;
}
