import stage0En from '../../content/en/stage0-basics.json';
import stage0Bn from '../../content/bn/stage0-basics.json';
import proofEn from '../../content/en/evolution-proof.json';
import proofBn from '../../content/bn/evolution-proof.json';
import glossaryEn from '../../content/en/glossary.json';
import glossaryBn from '../../content/bn/glossary.json';
import primateTreeEn from '../../content/en/primate-tree.json';
import primateTreeBn from '../../content/bn/primate-tree.json';
import lteeEn from '../../content/en/ltee-experiment.json';
import lteeBn from '../../content/bn/ltee-experiment.json';
import berkeleyEn from '../../content/en/berkeley-structure.json';
import berkeleyBn from '../../content/bn/berkeley-structure.json';
import evo101En from '../../content/en/evo101-course.json';
import evo101Bn from '../../content/bn/evo101-course.json';
import socialFeedEn from '../../content/en/social-feed.json';
import socialFeedBn from '../../content/bn/social-feed.json';
import memeCommonsEn from '../../content/en/meme-commons.json';
import memeCommonsBn from '../../content/bn/meme-commons.json';
import neanderthal3dEn from '../../content/en/neanderthal-3d.json';
import neanderthal3dBn from '../../content/bn/neanderthal-3d.json';
import type { ChapterData, Language } from '../types/textbook';

export interface CitationRef {
  num: number;
  text: string;
  url: string;
}

export interface Stage0Lesson {
  id: string;
  step: number;
  title: string;
  analogyLabel: string;
  summary: string;
  everydayExample: string;
  takeaway: string;
  visualType: string;
}

export interface EvidencePillar {
  id: string;
  title: string;
  headlineFact: string;
  explanation: string;
  whyItMatters: string;
  citations: CitationRef[];
}

export interface MythPhoto {
  src: string;
  alt: string;
  caption: string;
  credit: string;
}

export interface MythRealLifeExample {
  domain: string;
  title: string;
  detail: string;
}

export interface EvolutionMyth {
  id: string;
  myth: string;
  /** Diagram id from src/components/diagrams. */
  visual: string;
  tryIt: string;
  check: Evo101Check;
  shortAnswer: string;
  evidenceStory: string;
  photo?: MythPhoto;
  realLifeExamples?: MythRealLifeExample[];
  citations: CitationRef[];
}

export interface GlossaryEntry {
  id: string;
  term: string;
  plainMeaning: string;
  analogy: string;
}

export interface PrimateAncestor {
  id: string;
  ma: number;
  name: string;
  habitatSplit: string;
  extinctNote: string;
  keyTrait: string;
}

export interface PrimateSpecies {
  id: string;
  name: string;
  groupLabel: string;
  dnaSimilarity: string;
  dnaPercent: number;
  chromosomes: string;
  tail: string;
  locomotion: string;
  brainCc: number;
  divergedMa: number;
  ancestorId: string;
  livingHabitat: string;
  whyStillExists: string;
  cousinAnalogy: string;
}

export interface PrimateFossil {
  id: string;
  ma: number;
  extinctMa: number;
  name: string;
  brainCc: number;
  significance: string;
}

export interface PrimateTreeData {
  ancestors: PrimateAncestor[];
  species: PrimateSpecies[];
  fossils: PrimateFossil[];
  citations: CitationRef[];
}

export interface LteeMilestone {
  id: string;
  gen: number;
  year: number;
  title: string;
  summary: string;
  mechanism: string;
  proofTakeaway: string;
}

export interface LteeFlaskMeta {
  id: string;
  mutatorGen: number | null;
  citPlusGen: number | null;
  note: string;
}

export interface LteeReplayScenario {
  id: string;
  label: string;
  citPlusWells: number;
  summary: string;
}

export interface LteeExperimentData {
  milestones: LteeMilestone[];
  flasks: LteeFlaskMeta[];
  replayScenarios: LteeReplayScenario[];
  citations: CitationRef[];
}

export interface OpenPhoto {
  src: string;
  alt: string;
  caption: string;
  author: string;
  license: string;
  url: string;
}

export interface Evo101Section {
  id: string;
  title: string;
  body: string[];
  /** Diagram id from src/components/diagrams. */
  visual?: string;
}

export interface Evo101Check {
  q: string;
  options: string[];
  answer: number;
  why: string;
}

export interface Evo101Unit {
  id: string;
  number: string;
  level: ChapterData['level'];
  minutes: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  summary: string;
  keyIdea: string;
  sections: Evo101Section[];
  keyWords: Array<{ term: string; meaning: string }>;
  check: Evo101Check[];
  photo?: OpenPhoto;
  chapterIds: string[];
  labTarget: 'home' | 'primate' | 'ltee' | 'antibiotic' | 'typo' | 'onezoom' | 'bioinfo';
  citations: CitationRef[];
}

export interface TreePrimerStep {
  id: string;
  title: string;
  detail: string;
}

export interface TreeMisinterpretation {
  id: string;
  title: string;
  wrongIdea: string;
  correction: string;
}

export interface TreeFieldGuideStyle {
  id: string;
  name: string;
  bestFor: string;
  readingTip: string;
}

export interface TeachLevelGuide {
  id: string;
  audience: string;
  duration: string;
  goal: string;
  actionLabel: string;
  actionTarget: string;
}

export interface ConceptualFrameworkPillar {
  num: string;
  title: string;
  detail: string;
  chapterId: string;
}

export interface DiggingDataActivity {
  id: string;
  title: string;
  metric: string;
  question: string;
  actionLabel: string;
  target: string;
}

export interface BerkeleyStructureData {
  treeRoom: {
    primerSteps: TreePrimerStep[];
    misinterpretations: TreeMisinterpretation[];
    fieldGuideStyles: TreeFieldGuideStyle[];
  };
  teachLearn: {
    levelGuides: TeachLevelGuide[];
    conceptualFramework: ConceptualFrameworkPillar[];
    diggingDataActivities: DiggingDataActivity[];
  };
}

export interface StorySlide {
  headline: string;
  caption: string;
  statBadge: string;
}

export interface StoryItem {
  id: string;
  handle: string;
  shortTitle: string;
  image: string;
  accentColor: string;
  actionLabel: string;
  actionTarget: string;
  slides: StorySlide[];
}

export interface FeedPollOption {
  id: string;
  label: string;
  seedVotes: number;
  isCorrect: boolean;
}

export interface FeedPollItem {
  id: string;
  handle: string;
  timeAgo: string;
  avatarImage: string;
  question: string;
  options: FeedPollOption[];
  revealFact: string;
  actionLabel: string;
  actionTarget: string;
}

export interface VisualPostSlide {
  image: string;
  tag: string;
  headline: string;
  caption: string;
}

export interface VisualFeedPost {
  id: string;
  handle: string;
  verifiedLabel: string;
  timeAgo: string;
  chapterId: string;
  likeSeed: number;
  slides: VisualPostSlide[];
}

export interface SocialFeedData {
  stories: StoryItem[];
  polls: FeedPollItem[];
  visualCards: VisualFeedPost[];
}

export type CommonsPostKind = 'meme' | 'reel' | 'thought';

export interface CommonsReelSlide {
  badge: string;
  headline: string;
  subtext: string;
  image: string;
}

export interface CommonsPost {
  id: string;
  kind: CommonsPostKind;
  authorId: string;
  authorName: string;
  authorHandle: string;
  avatarColor?: string;
  createdAt: string;
  tag: string;
  image?: string;
  isFullMemeImage?: boolean;
  sourceCredit?: string;
  sourceUrl?: string;
  videoEmbedUrl?: string;
  topText?: string;
  bottomText?: string;
  caption: string;
  scienceBreakdown?: string;
  chapterId?: string;
  likeSeed: number;
  brainSeed: number;
  reelSlides?: CommonsReelSlide[];
  isUserCreated?: boolean;
}

export function getStage0Lessons(lang: Language): Stage0Lesson[] {
  const list = lang === 'bn' ? stage0Bn : stage0En;
  return list as Stage0Lesson[];
}

export function getEvolutionProof(lang: Language): {
  evidencePillars: EvidencePillar[];
  myths: EvolutionMyth[];
} {
  // Always keep scholarly citations from content/en/ untranslated across both EN and বাংলা.
  const citByPillar = new globalThis.Map(
    proofEn.evidencePillars.map((item) => [item.id, item.citations as CitationRef[]])
  );
  const enMythById = new globalThis.Map(
    (proofEn.myths as EvolutionMyth[]).map((item) => [item.id, item])
  );

  if (lang === 'bn') {
    return {
      evidencePillars: proofBn.evidencePillars.map((item) => ({
        ...item,
        citations: citByPillar.get(item.id) ?? [],
      })),
      myths: (proofBn.myths as Array<Omit<EvolutionMyth, 'citations' | 'visual' | 'check'> & { check: Omit<Evo101Check, 'answer'> }>).map((item) => {
        const enItem = enMythById.get(item.id)!;
        return {
          ...enItem,
          ...item,
          check: { ...enItem.check, ...item.check },
        };
      }),
    };
  }

  return {
    evidencePillars: proofEn.evidencePillars as EvidencePillar[],
    myths: proofEn.myths as EvolutionMyth[],
  };
}

export function getGlossary(lang: Language): GlossaryEntry[] {
  const list = lang === 'bn' ? glossaryBn : glossaryEn;
  return list as GlossaryEntry[];
}

export function getPrimateTreeData(lang: Language): PrimateTreeData {
  const citations = primateTreeEn.citations as CitationRef[];
  if (lang === 'bn') {
    return {
      ancestors: primateTreeBn.ancestors as PrimateAncestor[],
      species: primateTreeBn.species as PrimateSpecies[],
      fossils: primateTreeBn.fossils as PrimateFossil[],
      citations,
    };
  }
  return {
    ancestors: primateTreeEn.ancestors as PrimateAncestor[],
    species: primateTreeEn.species as PrimateSpecies[],
    fossils: primateTreeEn.fossils as PrimateFossil[],
    citations,
  };
}

export function getLteeData(lang: Language): LteeExperimentData {
  const citations = lteeEn.citations as CitationRef[];
  if (lang === 'bn') {
    return {
      milestones: lteeBn.milestones as LteeMilestone[],
      flasks: lteeBn.flasks as LteeFlaskMeta[],
      replayScenarios: lteeBn.replayScenarios as LteeReplayScenario[],
      citations,
    };
  }
  return {
    milestones: lteeEn.milestones as LteeMilestone[],
    flasks: lteeEn.flasks as LteeFlaskMeta[],
    replayScenarios: lteeEn.replayScenarios as LteeReplayScenario[],
    citations,
  };
}

const EVO101_EN = evo101En.units as Evo101Unit[];
/** The Bangla file holds text only. Ids, diagrams, answers and citations come from the English one. */
const EVO101_BN: Evo101Unit[] = EVO101_EN.map((unit, i) => {
  const bn = evo101Bn.units[i];
  return {
    ...unit,
    ...bn,
    sections: unit.sections.map((s, k) => ({ ...s, ...bn.sections[k] })),
    check: unit.check.map((c, k) => ({ ...c, ...bn.check[k] })),
    photo: unit.photo && { ...unit.photo, ...('photo' in bn ? bn.photo : {}) },
  };
});

export function getEvo101Units(lang: Language): Evo101Unit[] {
  return lang === 'bn' ? EVO101_BN : EVO101_EN;
}

export function getBerkeleyStructure(lang: Language): BerkeleyStructureData {
  if (lang === 'bn') {
    return {
      treeRoom: berkeleyBn.treeRoom as BerkeleyStructureData['treeRoom'],
      teachLearn: berkeleyBn.teachLearn as BerkeleyStructureData['teachLearn'],
    };
  }

  return berkeleyEn as BerkeleyStructureData;
}

export function getSocialFeedData(lang: Language): SocialFeedData {
  return (lang === 'bn' ? socialFeedBn : socialFeedEn) as SocialFeedData;
}

export interface NeanderthalRegion {
  id: 'skull' | 'thorax' | 'spine' | 'pelvis' | 'arms' | 'legs';
  label: string;
  yawDeg: number;
  pitchDeg: number;
  zoom: number;
  neanderthalStat: string;
  sapiensStat: string;
  biomechanics: string;
  reference: string;
}

export interface NeanderthalMetricRow {
  trait: string;
  neanderthal: string;
  sapiens: string;
  source: string;
}

export interface NeanderthalSpecimenFigure {
  id: string;
  title: string;
  image: string;
  caption: string;
  credit: string;
}

export interface Neanderthal3DData {
  regions: NeanderthalRegion[];
  metrics: NeanderthalMetricRow[];
  specimens: NeanderthalSpecimenFigure[];
  citations: CitationRef[];
}

export function getNeanderthal3DData(lang: Language): Neanderthal3DData {
  const citations = neanderthal3dEn.citations as CitationRef[];
  if (lang === 'bn') {
    return {
      regions: neanderthal3dBn.regions as NeanderthalRegion[],
      metrics: neanderthal3dBn.metrics as NeanderthalMetricRow[],
      specimens: neanderthal3dBn.specimens as NeanderthalSpecimenFigure[],
      citations,
    };
  }
  return {
    regions: neanderthal3dEn.regions as NeanderthalRegion[],
    metrics: neanderthal3dEn.metrics as NeanderthalMetricRow[],
    specimens: neanderthal3dEn.specimens as NeanderthalSpecimenFigure[],
    citations,
  };
}

export function getMemeCommonsSeed(lang: Language): CommonsPost[] {
  const data = lang === 'bn' ? memeCommonsBn : memeCommonsEn;
  return (data.posts ?? []) as CommonsPost[];
}
