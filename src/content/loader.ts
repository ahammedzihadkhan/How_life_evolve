import stage0En from '../../content/en/stage0-basics.json';
import stage0Bn from '../../content/bn/stage0-basics.json';
import proofEn from '../../content/en/evolution-proof.json';
import proofBn from '../../content/bn/evolution-proof.json';
import glossaryEn from '../../content/en/glossary.json';
import glossaryBn from '../../content/bn/glossary.json';
import primateTreeEn from '../../content/en/primate-tree.json';
import primateTreeBn from '../../content/bn/primate-tree.json';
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

export interface EvolutionMyth {
  id: string;
  myth: string;
  shortAnswer: string;
  evidenceStory: string;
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
  const citByMyth = new globalThis.Map(
    proofEn.myths.map((item) => [item.id, item.citations as CitationRef[]])
  );

  if (lang === 'bn') {
    return {
      evidencePillars: proofBn.evidencePillars.map((item) => ({
        ...item,
        citations: citByPillar.get(item.id) ?? [],
      })),
      myths: proofBn.myths.map((item) => ({
        ...item,
        citations: citByMyth.get(item.id) ?? [],
      })),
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
