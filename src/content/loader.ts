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
import socialFeedEn from '../../content/en/social-feed.json';
import socialFeedBn from '../../content/bn/social-feed.json';
import memeCommonsEn from '../../content/en/meme-commons.json';
import memeCommonsBn from '../../content/bn/meme-commons.json';
import neanderthal3dEn from '../../content/en/neanderthal-3d.json';
import neanderthal3dBn from '../../content/bn/neanderthal-3d.json';
import type { Language } from '../types/textbook';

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

export interface Evo101Topic {
  title: string;
  detail: string;
}

export interface Evo101Unit {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  summary: string;
  keyIdea: string;
  topics: Evo101Topic[];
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
  evo101Units: Evo101Unit[];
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
      myths: (proofBn.myths as Array<Omit<EvolutionMyth, 'citations'>>).map((item) => {
        const enItem = enMythById.get(item.id);
        return {
          ...item,
          photo: item.photo ?? enItem?.photo,
          citations: enItem?.citations ?? [],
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

export function getBerkeleyStructure(lang: Language): BerkeleyStructureData {
  // Always keep academic citations in original English from content/en/berkeley-structure.json.
  const citationsByUnit = new globalThis.Map(
    berkeleyEn.evo101Units.map((u) => [u.id, u.citations as CitationRef[]])
  );

  if (lang === 'bn') {
    return {
      evo101Units: berkeleyBn.evo101Units.map((u) => ({
        ...u,
        labTarget: u.labTarget as Evo101Unit['labTarget'],
        citations: citationsByUnit.get(u.id) ?? [],
      })),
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
