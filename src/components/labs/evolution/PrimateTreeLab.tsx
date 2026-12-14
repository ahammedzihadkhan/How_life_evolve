import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AlertTriangle,
  BookOpen,
  Box,
  Dna,
  ExternalLink,
  GitBranch,
  GripHorizontal,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sparkle,
  X,
} from 'lucide-react';
import { getPrimateTreeData } from '../../../content/loader';
import { useLanguage } from '../../../context/LanguageContext';
import {
  SimulationSelect,
  SimulationSegmentedMenu,
  SimulationWindow,
} from '../SimulationTemplate';

type TreeMode = 'tree' | 'myth' | 'chr2';
type HudTab = 'alive' | 'ancestor' | 'analogy';
type SelectionKind = 'species' | 'ancestor' | 'fossil' | 'interbreed';

interface InterbreedingEvent {
  id: string;
  ma: number;
  titleEn: string;
  titleBn: string;
  badgeEn: string;
  badgeBn: string;
  dnaShareEn: string;
  dnaShareBn: string;
  summaryEn: string;
  summaryBn: string;
  targetA: { kind: 'species' | 'fossil'; id: string; labelEn: string; labelBn: string };
  targetB: { kind: 'species' | 'fossil'; id: string; labelEn: string; labelBn: string };
  pathD: string;
  startPt: { x: number; y: number };
  endPt: { x: number; y: number };
  midPt: { x: number; y: number };
}

const INTERBREEDING_EVENTS: InterbreedingEvent[] = [
  {
    id: 'sapiens-neanderthal',
    ma: 0.05,
    titleEn: 'Human ↔ Neanderthal Interbreeding',
    titleBn: 'মানুষ ↔ নিয়ান্ডারথাল সংকরায়ন (জিন প্রবাহ)',
    badgeEn: 'Gene Flow (~55 to 40 ka)',
    badgeBn: 'জিন প্রবাহ (~৫৫-৪০ হাজার বছর আগে)',
    dnaShareEn: '1% to 4% Neanderthal DNA in non-African genomes',
    dnaShareBn: 'আফ্রিকার বাইরের আধুনিক মানুষে ১% থেকে ৪% নিয়ান্ডারথাল ডিএনএ',
    summaryEn:
      'After Homo sapiens expanded out of Africa, groups met and had children with Neanderthals in Eurasia. Those Neanderthal gene variants remain inside billions of living humans today, shaping immunity and metabolism.',
    summaryBn:
      'আফ্রিকা থেকে বের হওয়ার পর আধুনিক মানুষ ইউরেশিয়ায় নিয়ান্ডারথালদের সাথে মিলিত হয় এবং সন্তান জন্ম দেয়। সেই মিলনের ফলে আসা ডিএনএ অংশ আজও আমাদের রোগপ্রতিরোধ ও বিপাকে কাজ করে।',
    targetA: { kind: 'species', id: 'human', labelEn: 'Human (0 Ma)', labelBn: 'মানুষ (০ Ma)' },
    targetB: { kind: 'fossil', id: 'homo-neanderthalensis', labelEn: 'Neanderthal (†)', labelBn: 'নিয়ান্ডারথাল (†)' },
    pathD: `M ${maToX(0.8)} 489 C ${maToX(0.45)} 489, ${maToX(0.3)} 465, ${maToX(0.05)} 462`,
    startPt: { x: maToX(0.8), y: 489 },
    endPt: { x: maToX(0.05), y: 462 },
    midPt: { x: maToX(0.42), y: 477 },
  },
  {
    id: 'chimp-bonobo',
    ma: 0.55,
    titleEn: 'Chimpanzee ↔ Bonobo Gene Flow',
    titleBn: 'শিম্পাঞ্জি ↔ বোনোবো সংকরায়ন',
    badgeEn: 'Gene Flow (~0.5 to 0.2 Ma)',
    badgeBn: 'জিন প্রবাহ (~০.৫-০.২ Ma)',
    dnaShareEn: '~1% ancient admixture across Congo Basin',
    dnaShareBn: 'প্রায় ১% প্রাচীন জিন বিনিময় (কঙ্গো অববাহিকা)',
    summaryEn:
      'Whole-genome comparisons show central and eastern chimpanzees carry roughly 1% bonobo ancestry from brief periods when Congo River shifts allowed separated Pan populations to interbreed.',
    summaryBn:
      'পুরো জিনোম বিশ্লেষণে দেখা যায়, কঙ্গো নদীর গতিপথ কিছুটা সরে যাওয়ার সময় শিম্পাঞ্জি ও বোনোবো শাখাগুলোর মধ্যে প্রায় ১% জিন বিনিময় হয়েছিল।',
    targetA: { kind: 'species', id: 'chimp', labelEn: 'Chimpanzee', labelBn: 'শিম্পাঞ্জি' },
    targetB: { kind: 'species', id: 'bonobo', labelEn: 'Bonobo', labelBn: 'বোনোবো' },
    pathD: `M 646 353 C 662 365, 662 380, 646 392`,
    startPt: { x: 646, y: 353 },
    endPt: { x: 646, y: 392 },
    midPt: { x: 658, y: 372 },
  },
  {
    id: 'early-hominin-pan',
    ma: 5.2,
    titleEn: 'Early Hominin ↔ Pan Split Gene Flow',
    titleBn: 'আদি হোমিনিন ↔ প্যান বিভাজনকালীন সংকরায়ন',
    badgeEn: 'Complex Speciation (~6.0 to 5.0 Ma)',
    badgeBn: 'ধাপে ধাপে বিচ্ছেদ (~৬.০-৫.০ Ma)',
    dnaShareEn: 'Ongoing hybridization before full isolation',
    dnaShareBn: 'সম্পূর্ণ বিচ্ছিন্ন হওয়ার আগে একাধিকবার জিন বিনিময়',
    summaryEn:
      'Speciation is rarely an instant knife cut. Genomic divergence patterns indicate that early human and ancestral chimp lineages exchanged genes over a protracted window before separating completely.',
    summaryBn:
      'প্রজাতির বিভাজন এক দিনে ঘটে না। জিনোম তথ্য ইঙ্গিত দেয়, আদি মানুষ ও শিম্পাঞ্জির পূর্বপুরুষ শাখাগুলো সম্পূর্ণ আলাদা হওয়ার আগে দীর্ঘ সময় ধরে মাঝেমধ্যে সংকরায়নে জড়িয়েছিল।',
    targetA: { kind: 'species', id: 'human', labelEn: 'Human Lineage', labelBn: 'মানব শাখা' },
    targetB: { kind: 'species', id: 'chimp', labelEn: 'Pan Lineage', labelBn: 'শিম্পাঞ্জি শাখা' },
    pathD: `M 505 401 C 522 417, 522 434, 505 449`,
    startPt: { x: 505, y: 401 },
    endPt: { x: 505, y: 449 },
    midPt: { x: 518, y: 425 },
  },
];

const ANCESTOR_SHORT_LABEL: Record<string, { en: string; bn: string }> = {
  'simian-40ma': { en: 'Simian LCA', bn: 'সিমিয়ান পূর্বপুরুষ' },
  'catarrhine-25ma': { en: 'Catarrhine LCA', bn: 'ক্যাটারাইন পূর্বপুরুষ' },
  'hominoid-18ma': { en: 'Early Ape LCA', bn: 'আদি এপ পূর্বপুরুষ' },
  'great-ape-14ma': { en: 'Great Ape LCA', bn: 'মহা-এপ পূর্বপুরুষ' },
  'african-ape-9ma': { en: 'African Ape LCA', bn: 'আফ্রিকান এপ পূর্বপুরুষ' },
  'human-chimp-lca-6-5ma': { en: 'Human–Chimp LCA', bn: 'মানুষ–শিম্পাঞ্জি পূর্বপুরুষ' },
  'pan-lca-2ma': { en: 'Pan LCA', bn: 'প্যান পূর্বপুরুষ' },
};

const ANCESTOR_DESCENDANTS: Record<string, string[]> = {
  'simian-40ma': ['new-world-monkey', 'baboon-monkey', 'gibbon', 'orangutan', 'gorilla', 'chimp', 'bonobo', 'human'],
  'catarrhine-25ma': ['baboon-monkey', 'gibbon', 'orangutan', 'gorilla', 'chimp', 'bonobo', 'human'],
  'hominoid-18ma': ['gibbon', 'orangutan', 'gorilla', 'chimp', 'bonobo', 'human'],
  'great-ape-14ma': ['orangutan', 'gorilla', 'chimp', 'bonobo', 'human'],
  'african-ape-9ma': ['gorilla', 'chimp', 'bonobo', 'human'],
  'human-chimp-lca-6-5ma': ['chimp', 'bonobo', 'human'],
  'pan-lca-2ma': ['chimp', 'bonobo'],
};

interface TreeBranchSegment {
  id: string;
  startMa: number;
  endMa: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  speciesIds: string[];
}

// Wide, readable geological X scale inside 980x550 viewBox: 40..10 Ma (x=54..354), 10..0 Ma (x=354..668).
function maToX(ma: number): number {
  const clamped = Math.max(0, Math.min(40, ma));
  if (clamped >= 10) {
    return 54 + ((40 - clamped) / 30) * 300;
  }
  return 354 + ((10 - clamped) / 10) * 314;
}

// Spacious horizontal rows spaced 58px apart for large 1:1 readable typography
const SPECIES_Y: Record<string, number> = {
  'new-world-monkey': 54,
  'baboon-monkey': 112,
  gibbon: 170,
  orangutan: 228,
  gorilla: 286,
  chimp: 344,
  bonobo: 402,
  human: 462,
};

const ANCESTOR_POS: Record<string, { ma: number; x: number; y: number }> = {
  'simian-40ma': { ma: 40, x: maToX(40), y: 248 },
  'catarrhine-25ma': { ma: 25, x: maToX(25), y: 284 },
  'hominoid-18ma': { ma: 18, x: maToX(18), y: 314 },
  'great-ape-14ma': { ma: 14, x: maToX(14), y: 344 },
  'african-ape-9ma': { ma: 9, x: maToX(9), y: 376 },
  'human-chimp-lca-6-5ma': { ma: 6.5, x: maToX(6.5), y: 412 },
  'pan-lca-2ma': { ma: 2, x: maToX(2), y: 372 },
};

const TREE_SEGMENTS: TreeBranchSegment[] = [
  {
    id: 'seg-nwm',
    startMa: 40,
    endMa: 0,
    x1: ANCESTOR_POS['simian-40ma'].x,
    y1: ANCESTOR_POS['simian-40ma'].y,
    x2: maToX(0),
    y2: SPECIES_Y['new-world-monkey'],
    speciesIds: ['new-world-monkey'],
  },
  {
    id: 'seg-stem-25',
    startMa: 40,
    endMa: 25,
    x1: ANCESTOR_POS['simian-40ma'].x,
    y1: ANCESTOR_POS['simian-40ma'].y,
    x2: ANCESTOR_POS['catarrhine-25ma'].x,
    y2: ANCESTOR_POS['catarrhine-25ma'].y,
    speciesIds: ['baboon-monkey', 'gibbon', 'orangutan', 'gorilla', 'chimp', 'bonobo', 'human'],
  },
  {
    id: 'seg-baboon',
    startMa: 25,
    endMa: 0,
    x1: ANCESTOR_POS['catarrhine-25ma'].x,
    y1: ANCESTOR_POS['catarrhine-25ma'].y,
    x2: maToX(0),
    y2: SPECIES_Y['baboon-monkey'],
    speciesIds: ['baboon-monkey'],
  },
  {
    id: 'seg-stem-18',
    startMa: 25,
    endMa: 18,
    x1: ANCESTOR_POS['catarrhine-25ma'].x,
    y1: ANCESTOR_POS['catarrhine-25ma'].y,
    x2: ANCESTOR_POS['hominoid-18ma'].x,
    y2: ANCESTOR_POS['hominoid-18ma'].y,
    speciesIds: ['gibbon', 'orangutan', 'gorilla', 'chimp', 'bonobo', 'human'],
  },
  {
    id: 'seg-gibbon',
    startMa: 18,
    endMa: 0,
    x1: ANCESTOR_POS['hominoid-18ma'].x,
    y1: ANCESTOR_POS['hominoid-18ma'].y,
    x2: maToX(0),
    y2: SPECIES_Y.gibbon,
    speciesIds: ['gibbon'],
  },
  {
    id: 'seg-stem-14',
    startMa: 18,
    endMa: 14,
    x1: ANCESTOR_POS['hominoid-18ma'].x,
    y1: ANCESTOR_POS['hominoid-18ma'].y,
    x2: ANCESTOR_POS['great-ape-14ma'].x,
    y2: ANCESTOR_POS['great-ape-14ma'].y,
    speciesIds: ['orangutan', 'gorilla', 'chimp', 'bonobo', 'human'],
  },
  {
    id: 'seg-orangutan',
    startMa: 14,
    endMa: 0,
    x1: ANCESTOR_POS['great-ape-14ma'].x,
    y1: ANCESTOR_POS['great-ape-14ma'].y,
    x2: maToX(0),
    y2: SPECIES_Y.orangutan,
    speciesIds: ['orangutan'],
  },
  {
    id: 'seg-stem-9',
    startMa: 14,
    endMa: 9,
    x1: ANCESTOR_POS['great-ape-14ma'].x,
    y1: ANCESTOR_POS['great-ape-14ma'].y,
    x2: ANCESTOR_POS['african-ape-9ma'].x,
    y2: ANCESTOR_POS['african-ape-9ma'].y,
    speciesIds: ['gorilla', 'chimp', 'bonobo', 'human'],
  },
  {
    id: 'seg-gorilla',
    startMa: 9,
    endMa: 0,
    x1: ANCESTOR_POS['african-ape-9ma'].x,
    y1: ANCESTOR_POS['african-ape-9ma'].y,
    x2: maToX(0),
    y2: SPECIES_Y.gorilla,
    speciesIds: ['gorilla'],
  },
  {
    id: 'seg-stem-6-5',
    startMa: 9,
    endMa: 6.5,
    x1: ANCESTOR_POS['african-ape-9ma'].x,
    y1: ANCESTOR_POS['african-ape-9ma'].y,
    x2: ANCESTOR_POS['human-chimp-lca-6-5ma'].x,
    y2: ANCESTOR_POS['human-chimp-lca-6-5ma'].y,
    speciesIds: ['chimp', 'bonobo', 'human'],
  },
  {
    id: 'seg-stem-pan-2',
    startMa: 6.5,
    endMa: 2,
    x1: ANCESTOR_POS['human-chimp-lca-6-5ma'].x,
    y1: ANCESTOR_POS['human-chimp-lca-6-5ma'].y,
    x2: ANCESTOR_POS['pan-lca-2ma'].x,
    y2: ANCESTOR_POS['pan-lca-2ma'].y,
    speciesIds: ['chimp', 'bonobo'],
  },
  {
    id: 'seg-chimp',
    startMa: 2,
    endMa: 0,
    x1: ANCESTOR_POS['pan-lca-2ma'].x,
    y1: ANCESTOR_POS['pan-lca-2ma'].y,
    x2: maToX(0),
    y2: SPECIES_Y.chimp,
    speciesIds: ['chimp'],
  },
  {
    id: 'seg-bonobo',
    startMa: 2,
    endMa: 0,
    x1: ANCESTOR_POS['pan-lca-2ma'].x,
    y1: ANCESTOR_POS['pan-lca-2ma'].y,
    x2: maToX(0),
    y2: SPECIES_Y.bonobo,
    speciesIds: ['bonobo'],
  },
  {
    id: 'seg-human-slope',
    startMa: 6.5,
    endMa: 4.8,
    x1: ANCESTOR_POS['human-chimp-lca-6-5ma'].x,
    y1: ANCESTOR_POS['human-chimp-lca-6-5ma'].y,
    x2: maToX(4.8),
    y2: SPECIES_Y.human,
    speciesIds: ['human'],
  },
  {
    id: 'seg-human-level',
    startMa: 4.8,
    endMa: 0,
    x1: maToX(4.8),
    y1: SPECIES_Y.human,
    x2: maToX(0),
    y2: SPECIES_Y.human,
    speciesIds: ['human'],
  },
];

const EPOCH_BANDS = [
  { label: 'Eocene', startMa: 40, endMa: 34, fill: 'rgba(20, 184, 166, 0.05)' },
  { label: 'Oligocene', startMa: 34, endMa: 23, fill: 'rgba(56, 189, 248, 0.06)' },
  { label: 'Miocene', startMa: 23, endMa: 5.3, fill: 'rgba(20, 184, 166, 0.04)' },
  { label: 'Pliocene', startMa: 5.3, endMa: 2.6, fill: 'rgba(245, 158, 11, 0.06)' },
  { label: 'Pleistocene', startMa: 2.6, endMa: 0, fill: 'rgba(56, 189, 248, 0.05)' },
];

function PrimatePortrait({ speciesId }: { speciesId: string }) {
  switch (speciesId) {
    case 'new-world-monkey':
      return (
        <g transform="translate(2,2)">
          <path d="M27 21 C34 17, 35 8, 29 7 C26 7, 26 11, 29 11" fill="none" stroke="#b47b44" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="18" cy="21" rx="8" ry="4.5" fill="#9a6332" />
          <circle cx="9.5" cy="15.5" r="4.2" fill="#f0d5b8" />
          <path d="M6.5 13 C8 10, 12 10, 13.5 13 Z" fill="#4a2c14" />
          <circle cx="8.5" cy="15" r="0.8" fill="#1e1915" />
          <path d="M12 24 L11 32 M15 24 L15 32 M21 24 L21 32 M24 24 L25 32" stroke="#855125" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'baboon-monkey':
      return (
        <g transform="translate(2,2)">
          <path d="M27 18 C32 13, 33 7, 30 5" fill="none" stroke="#b29c76" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="19" cy="19" rx="8.5" ry="5" fill="#bca782" />
          <ellipse cx="12" cy="14" rx="5.5" ry="4.5" fill="#998563" />
          <circle cx="10" cy="14" r="3.5" fill="#716044" />
          <path d="M7 14.5 L2.5 17 L7.5 17.5 Z" fill="#5b4c35" />
          <path d="M12 22 L11 32 M15 22 L15 32 M23 22 L22 32 M26 22 L27 32" stroke="#998563" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      );
    case 'gibbon':
      return (
        <g transform="translate(2,2)">
          <path d="M4 11 C9 4, 15 11, 18 15 C21 11, 27 4, 32 11" fill="none" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="18" cy="11" r="4" fill="#94a3b8" />
          <circle cx="18" cy="11.5" r="2.4" fill="#e6dccf" />
          <circle cx="17.2" cy="11" r="0.6" fill="#0f172a" />
          <circle cx="18.8" cy="11" r="0.6" fill="#0f172a" />
          <ellipse cx="18" cy="20" rx="4" ry="5.5" fill="#64748b" />
          <path d="M16 25 L14 33 M20 25 L22 33" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'orangutan':
      return (
        <g transform="translate(2,2)">
          <circle cx="18" cy="11" r="5.6" fill="#ea6c2f" />
          <circle cx="18" cy="11.5" r="3.3" fill="#a84b1f" />
          <circle cx="16.8" cy="10.8" r="0.7" fill="#181512" />
          <circle cx="19.2" cy="10.8" r="0.7" fill="#181512" />
          <ellipse cx="18" cy="21" rx="6.5" ry="6.2" fill="#d45b23" />
          <path d="M12 17 L6 26 L8 31 M24 17 L30 26 L28 31 M15 26 L13 33 M21 26 L23 33" fill="none" stroke="#ea6c2f" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'gorilla':
      return (
        <g transform="translate(2,2)">
          <ellipse cx="20" cy="19" rx="9.5" ry="6.2" fill="#475569" />
          <ellipse cx="22" cy="16.5" rx="6.5" ry="2.5" fill="#cbd5e1" opacity="0.9" />
          <circle cx="10.5" cy="13.5" r="4.6" fill="#334155" />
          <circle cx="9.2" cy="13" r="0.8" fill="#f8fafc" />
          <path d="M11 17 L7 31 M14.5 19 L12.5 31 M24 22 L23 31 M27 21 L28 31" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'chimp':
      return (
        <g transform="translate(2,2)">
          <circle cx="8" cy="12" r="2.2" fill="#d9b296" />
          <circle cx="12.5" cy="13" r="4.1" fill="#475569" />
          <circle cx="11" cy="13" r="2.2" fill="#c79e82" />
          <ellipse cx="20" cy="20" rx="7" ry="4.8" transform="rotate(-14 20 20)" fill="#475569" />
          <path d="M12.5 17 L7 30 M23 23 L21 31 M26 23 L26 31" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'bonobo':
      return (
        <g transform="translate(2,2)">
          <circle cx="9" cy="11.5" r="1.9" fill="#64748b" />
          <circle cx="13" cy="12.5" r="3.9" fill="#334155" />
          <circle cx="11.5" cy="13" r="2.1" fill="#64748b" />
          <line x1="10.2" y1="14.2" x2="12" y2="14.2" stroke="#f08c84" strokeWidth="1.2" strokeLinecap="round" />
          <ellipse cx="20.5" cy="19.5" rx="6" ry="4.2" transform="rotate(-12 20.5 19.5)" fill="#475569" />
          <path d="M13.5 17 L8.5 30 M22 22 L20.5 31 M25 22 L25 31" stroke="#64748b" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g transform="translate(2,1)">
          <circle cx="18" cy="8.5" r="4" fill="#e5be9e" />
          <path d="M14 7.5 C15 4, 21 4, 22 7.5" fill="#475569" />
          <rect x="14" y="13.5" width="8" height="11" rx="3" fill="#14b8a6" />
          <path d="M14 15 L11 23 M22 15 L25 23" stroke="#e5be9e" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M16 24.5 L15 34.5 M20 24.5 L21 34.5" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
  }
}

export function PrimateTreeLab() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const data = getPrimateTreeData(lang);

  const [mode, setMode] = useState<TreeMode>('tree');
  const [currentMa, setCurrentMa] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showFossils, setShowFossils] = useState<boolean>(true);
  const [showInterbreeding, setShowInterbreeding] = useState<boolean>(true);
  const [selectionKind, setSelectionKind] = useState<SelectionKind>('species');
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>('chimp');
  const [selectedAncestorId, setSelectedAncestorId] = useState<string>('human-chimp-lca-6-5ma');
  const [selectedFossilId, setSelectedFossilId] = useState<string | null>(null);
  const [selectedInterbreedId, setSelectedInterbreedId] = useState<string>(INTERBREEDING_EVENTS[0].id);

  // Minimalistic Flat Cladogram & Optional Animation Controls
  const [view3d, setView3d] = useState<boolean>(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 9, ry: -6 });
  const [isDraggingTilt, setIsDraggingTilt] = useState<boolean>(false);
  const [flowParticles, setFlowParticles] = useState<boolean>(false);

  // Collapsed by default: short explanation opens only when user clicks a branch, node, or species
  const [hudOpen, setHudOpen] = useState<boolean>(false);
  const [hudTab, setHudTab] = useState<HudTab>('alive');
  const [hudPos, setHudPos] = useState<{ x: number; y: number }>({ x: 14, y: 14 });
  const [isDraggingHud, setIsDraggingHud] = useState<boolean>(false);
  const [refsPopupOpen, setRefsPopupOpen] = useState<boolean>(false);
  const [isWindowModal, setIsWindowModal] = useState<boolean>(false);

  const refsWrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hudCardRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);
  const hudDragRef = useRef<{ ptrX: number; ptrY: number; startX: number; startY: number } | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setFlowParticles(false);
    }
  }, []);

  useEffect(() => {
    if (!isPlaying || mode !== 'tree') return;
    const id = window.setInterval(() => {
      setCurrentMa((prev) => {
        if (prev <= 0) {
          setIsPlaying(false);
          return 0;
        }
        const step = prev > 12 ? 1.0 : 0.4;
        return Math.max(0, Number((prev - step).toFixed(1)));
      });
    }, 105);
    return () => window.clearInterval(id);
  }, [isPlaying, mode]);

  useEffect(() => {
    if (!isWindowModal && !refsPopupOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRefsPopupOpen(false);
        setIsWindowModal(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (refsPopupOpen && refsWrapRef.current && !refsWrapRef.current.contains(e.target as Node)) {
        setRefsPopupOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [isWindowModal, refsPopupOpen]);

  const activeSpecies = data.species.find((s) => s.id === selectedSpeciesId) ?? data.species[5];
  const activeAncestor =
    data.ancestors.find((a) => a.id === selectedAncestorId) ?? data.ancestors[5];
  const activeFossil = data.fossils.find((f) => f.id === selectedFossilId) ?? null;
  const activeInterbreed =
    INTERBREEDING_EVENTS.find((ev) => ev.id === selectedInterbreedId) ?? INTERBREEDING_EVENTS[0];

  const handleSelectSpecies = (speciesId: string) => {
    const sp = data.species.find((s) => s.id === speciesId);
    if (!sp) return;
    setSelectionKind('species');
    setSelectedFossilId(null);
    setSelectedSpeciesId(sp.id);
    setSelectedAncestorId(sp.ancestorId);
    setHudOpen(true);
  };

  const handleSelectAncestor = (ancestorId: string) => {
    setSelectionKind('ancestor');
    setSelectedFossilId(null);
    setSelectedAncestorId(ancestorId);
    const matching = data.species.find((s) => s.ancestorId === ancestorId);
    if (matching) setSelectedSpeciesId(matching.id);
    setHudTab('ancestor');
    setHudOpen(true);
  };

  const handleSelectFossil = (fossilId: string) => {
    setSelectionKind('fossil');
    setSelectedFossilId(fossilId);
    setHudOpen(true);
  };

  const handleSelectInterbreed = (eventId: string) => {
    setSelectionKind('interbreed');
    setSelectedInterbreedId(eventId);
    setHudOpen(true);
  };

  const handleHudPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button')) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    hudDragRef.current = {
      ptrX: e.clientX,
      ptrY: e.clientY,
      startX: hudPos.x,
      startY: hudPos.y,
    };
    setIsDraggingHud(true);
  };

  const handleHudPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingHud || !hudDragRef.current) return;
    e.stopPropagation();
    const dx = e.clientX - hudDragRef.current.ptrX;
    const dy = e.clientY - hudDragRef.current.ptrY;
    const stageRect = stageRef.current?.getBoundingClientRect();
    const hudRect = hudCardRef.current?.getBoundingClientRect();
    const maxX = stageRect && hudRect ? Math.max(8, stageRect.width - hudRect.width - 8) : 480;
    const maxY = stageRect && hudRect ? Math.max(8, stageRect.height - hudRect.height - 8) : 320;
    setHudPos({
      x: Math.round(Math.max(8, Math.min(maxX, hudDragRef.current.startX + dx))),
      y: Math.round(Math.max(8, Math.min(maxY, hudDragRef.current.startY + dy))),
    });
  };

  const handleHudPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingHud) return;
    e.stopPropagation();
    setIsDraggingHud(false);
    hudDragRef.current = null;
  };

  const handleSelectBranch = (seg: TreeBranchSegment) => {
    if (seg.speciesIds.length === 1) {
      handleSelectSpecies(seg.speciesIds[0]);
      return;
    }
    const matchedAncestor =
      data.ancestors.find((a) => a.ma === seg.endMa) ??
      data.ancestors.find((a) => a.ma === seg.startMa);
    if (matchedAncestor) {
      handleSelectAncestor(matchedAncestor.id);
    } else if (seg.speciesIds[0]) {
      handleSelectSpecies(seg.speciesIds[0]);
    }
  };

  const handleStageClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-hud-overlay]') || target?.closest('[data-interactive-node]')) {
      return;
    }
    setHudOpen(false);
  };

  const replayFrom40Ma = () => {
    setMode('tree');
    setCurrentMa(40);
    setIsPlaying(true);
  };

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!view3d) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-hud-overlay]') || target?.closest('[data-interactive-node]')) {
      return;
    }
    dragOriginRef.current = { x: e.clientX, y: e.clientY, rx: tilt.rx, ry: tilt.ry };
    setIsDraggingTilt(true);
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingTilt || !dragOriginRef.current || !view3d) return;
    const dx = e.clientX - dragOriginRef.current.x;
    const dy = e.clientY - dragOriginRef.current.y;
    setTilt({
      rx: Math.max(-14, Math.min(20, Number((dragOriginRef.current.rx - dy * 0.12).toFixed(1)))),
      ry: Math.max(-16, Math.min(14, Number((dragOriginRef.current.ry + dx * 0.12).toFixed(1)))),
    });
  };

  const handleStagePointerUp = () => {
    setIsDraggingTilt(false);
    dragOriginRef.current = null;
  };

  const timeScrubberX = maToX(currentMa);
  const selectValue =
    selectionKind === 'fossil' && activeFossil
      ? `fossil:${activeFossil.id}`
      : selectionKind === 'ancestor'
        ? `ancestor:${selectedAncestorId}`
        : `species:${selectedSpeciesId}`;

  const renderSimulationSurface = (inModal: boolean) => (
    <SimulationWindow
      bare
      eyebrow={isBn ? '৪০ মিলিয়ন বছরের প্রাইমেট বংশতালিকা' : '40 Ma Primate Phylogeny Studio'}
      title={
        isBn
          ? 'মানুষের পাশাপাশি শিম্পাঞ্জি, বেবুন ও বানর এখনো বেঁচে আছে কেন'
          : 'Why chimpanzees, baboons, and monkeys still exist alongside humans'
      }
      modeMenu={
        <SimulationSegmentedMenu<TreeMode>
          ariaLabel={isBn ? 'প্রাইমেট বৃক্ষ মোড' : 'Primate visualization mode'}
          value={mode}
          size="sm"
          onChange={(nextMode) => {
            if (nextMode !== 'tree') setIsPlaying(false);
            setMode(nextMode);
          }}
          options={[
            {
              value: 'tree',
              label: isBn ? 'বৃক্ষ' : 'Tree',
              icon: <GitBranch className="h-3 w-3" />,
            },
            {
              value: 'chr2',
              label: isBn ? 'ক্রোমোজোম ২' : 'Chr 2',
              icon: <Dna className="h-3 w-3" />,
            },
            {
              value: 'myth',
              label: isBn ? 'ভুল মিথ' : 'Myth',
              icon: <AlertTriangle className="h-3 w-3" />,
              tone: 'danger',
            },
          ]}
        />
      }
      primaryActions={
        <>
          {/* Floating References Popup */}
          <div ref={refsWrapRef} className="relative">
            <button
              type="button"
              onClick={() => setRefsPopupOpen((o) => !o)}
              aria-expanded={refsPopupOpen}
              className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {isBn ? 'সূত্র' : 'Refs'} ({data.citations.length})
              </span>
            </button>

            {refsPopupOpen && (
              <div
                className="surface-card fixed inset-x-3 top-16 z-50 rounded-[12px] p-3 space-y-2 sm:absolute sm:inset-x-auto sm:right-0 sm:top-10 sm:w-96"
                style={{ boxShadow: 'var(--shadow-popover)' }}
              >
                <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-1.5">
                  <span className="text-[11px] font-medium text-[var(--ink-primary)]">
                    Comparative Primate Genomics & Paleontology
                  </span>
                  <button
                    type="button"
                    onClick={() => setRefsPopupOpen(false)}
                    aria-label={isBn ? 'বন্ধ করো' : 'Close references'}
                    className="rounded p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                  {data.citations.map((cit) => (
                    <div key={cit.num} className="text-[11px] leading-snug text-[var(--ink-secondary)]">
                      <span className="font-code font-medium text-[var(--accent-ink)] mr-1">
                        [{cit.num}]
                      </span>
                      <a
                        href={cit.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--accent-ink)] underline hover:opacity-80"
                      >
                        {cit.text}
                        <ExternalLink className="ml-1 inline h-2.5 w-2.5" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsWindowModal((m) => !m)}
            aria-label={
              inModal
                ? isBn
                  ? 'পপআপ উইন্ডো বন্ধ করো'
                  : 'Exit popup window'
                : isBn
                  ? 'বড় পপআপ উইন্ডোতে দেখো'
                  : 'Open in popup window'
            }
            className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            {inModal ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">
              {inModal ? (isBn ? 'ছোট করো' : 'Close') : isBn ? 'পপআপ' : 'Popup'}
            </span>
          </button>
        </>
      }
      optionalLabel={mode === 'tree' ? (isBn ? 'দৃশ্য ও স্তর অপশন' : 'Display Layers') : undefined}
      optionalBadge={mode === 'tree' ? `${currentMa.toFixed(0)} Ma` : undefined}
      defaultOptionsOpen={false}
      optionalControls={
        mode === 'tree' ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setView3d((v) => !v);
                  setTilt({ rx: 9, ry: -6 });
                }}
                className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border px-2.5 text-xs font-medium"
                style={
                  view3d
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-muted)',
                      }
                }
              >
                <Box className="h-3.5 w-3.5" />
                <span>{view3d ? '3D Tilt View' : 'Flat 2D View'}</span>
              </button>

              <button
                type="button"
                onClick={() => setFlowParticles((f) => !f)}
                className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border px-2.5 text-xs font-medium"
                style={
                  flowParticles
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-muted)',
                      }
                }
              >
                <Sparkle className="h-3.5 w-3.5" />
                <span>{isBn ? 'প্রবাহ কণা' : 'Lineage Flow'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowFossils((f) => !f)}
                className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border px-2.5 text-xs font-medium"
                style={
                  showFossils
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-muted)',
                      }
                }
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{isBn ? 'জীবাশ্ম (†)' : 'Show Fossils (†)'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowInterbreeding((v) => !v)}
                className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border px-2.5 text-xs font-medium"
                style={
                  showInterbreeding
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-muted)',
                      }
                }
              >
                <span aria-hidden="true" className="font-code text-xs leading-none">⋯</span>
                <span>{isBn ? 'সংকরায়ন' : 'Interbreeding'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentMa(0);
              }}
              className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isBn ? 'আজকে (0 Ma)' : 'Jump to 0 Ma'}</span>
            </button>
          </div>
        ) : undefined
      }
    >

      {/* MODE: WRONG LADDER MYTH (Minimalistic Card Comparison with Real Photos) */}
      {mode === 'myth' && (
        <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-4">
          <div className="space-y-1">
            <h4 className="font-display text-sm sm:text-base font-medium text-[var(--ink-primary)]">
              {isBn
                ? 'বিবর্তন কোনো সোজা মই নয়, এটি সমান্তরাল শাখাবৃক্ষ'
                : 'Why living monkeys and chimps are cousins, not ancestors'}
            </h4>
            <p className="text-xs text-[var(--ink-secondary)]">
              {isBn
                ? 'আজকের জীবিত বেবুন, শিম্পাঞ্জি ও মানুষ একই সময়ে (০ Ma) নিজ নিজ শাখায় বেঁচে আছে।'
                : 'All three lineages live in parallel today (0 Ma) and trace back to shared ancestors rather than forming a linear ladder.'}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center">
            {[
              {
                img: './specimens/myth-baboon.jpg',
                alt: 'Olive baboon (Papio anubis) with juvenile in Serengeti National Park',
                name: isBn ? 'বেবুন ও বানর' : 'Baboon / Monkey',
                sub: isBn ? 'জীবিত শাখা · ০ Ma' : 'Living cousin · 0 Ma',
                highlight: false,
              },
              {
                img: './specimens/myth-chimp.jpg',
                alt: 'Chimpanzee (Pan troglodytes) portrait',
                name: isBn ? 'শিম্পাঞ্জি ও বোনোবো' : 'Chimpanzee & Bonobo',
                sub: isBn ? 'নিকটতম জীবিত শাখা · ০ Ma' : 'Closest living cousins · 0 Ma',
                highlight: false,
              },
              {
                img: './specimens/myth-human.jpg',
                alt: 'Homo sapiens facial and body reconstruction model',
                name: isBn ? 'আধুনিক মানুষ (Homo sapiens)' : 'Human (Homo sapiens)',
                sub: isBn ? 'একমাত্র জীবিত হোমিনিন · ০ Ma' : 'Sole living hominin · 0 Ma',
                highlight: true,
              },
            ].map((card, idx) => (
              <div key={card.img} className="contents">
                <article
                  className="overflow-hidden rounded-[12px] border bg-[var(--bg-raised)]"
                  style={{
                    borderColor: card.highlight ? 'var(--accent)' : 'var(--hairline)',
                  }}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--bg-deep)]">
                    <img
                      src={card.img}
                      alt={card.alt}
                      loading="lazy"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="p-3 space-y-0.5">
                    <div className="font-display text-sm font-medium text-[var(--ink-primary)]">
                      {card.name}
                    </div>
                    <div
                      className="font-code text-[11px]"
                      style={{
                        color: card.highlight ? 'var(--accent-ink)' : 'var(--ink-muted)',
                      }}
                    >
                      {card.sub}
                    </div>
                  </div>
                </article>

                {idx < 2 && (
                  <div
                    aria-label={isBn ? 'সরাসরি পূর্বপুরুষ নয়' : 'Not a direct linear step'}
                    className="mx-auto flex h-8 w-8 items-center justify-center rounded-full border border-[var(--semantic-neg)]/40 bg-[var(--bg-raised)] text-[var(--semantic-neg)]"
                  >
                    <X className="h-4 w-4" strokeWidth={2.2} />
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3">
            <p className="text-[11px] text-[var(--ink-muted)]">
              {isBn
                ? 'আলোকচিত্র (Wikimedia Commons): Giles Laurent (CC BY-SA 4.0), Thomas Lersch (CC BY-SA 3.0), Wolfgang Sauber (CC BY-SA 4.0)।'
                : 'Photos via Wikimedia Commons: Giles Laurent (CC BY-SA 4.0), Thomas Lersch (CC BY-SA 3.0), Wolfgang Sauber (CC BY-SA 4.0).'}
            </p>
            <button
              type="button"
              onClick={replayFrom40Ma}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>{isBn ? '৪০ Ma থেকে বৃক্ষ চালাও' : 'Animate 40 Ma Tree'}</span>
            </button>
          </div>
        </div>
      )}

      {/* MODE: CHROMOSOME 2 FUSION (Minimalistic Specimen Card) */}
      {mode === 'chr2' && (
        <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-3 text-[var(--ink-primary)]">
          <h4 className="font-display text-sm sm:text-base font-medium text-[var(--ink-primary)]">
            {isBn
              ? 'কেন শিম্পাঞ্জি, গরিলা ও ওরাংওটাংয়ে ২৪ জোড়া ক্রোমোজোম আর মানুষে ২৩ জোড়া'
              : 'Why great apes have 24 chromosome pairs while humans have 23'}
          </h4>

          <svg
            viewBox="0 0 700 205"
            className="svg-unbounded w-full h-auto max-h-[260px]"
            role="img"
            aria-label="Ancestral great ape chromosomes 2A and 2B fused into human chromosome 2"
          >
            <defs>
              <linearGradient id="chr-tube-3d" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1e3a4a" />
                <stop offset="50%" stopColor="#0f232e" />
                <stop offset="100%" stopColor="#09131a" />
              </linearGradient>
            </defs>

            <text x="16" y="24" fontSize="12.5" fontWeight="700" fill="var(--ink-primary)">
              Ancestral Great Ape / Living Chimp & Gorilla (24 pairs)
            </text>

            <rect x="16" y="38" width="290" height="32" rx="14" fill="url(#chr-tube-3d)" stroke="var(--accent)" strokeWidth="2" />
            <rect x="16" y="38" width="22" height="32" rx="9" fill="#f59e0b" opacity="0.9" />
            <circle cx="110" cy="54" r="8.5" fill="#14b8a6" />
            <rect x="284" y="38" width="22" height="32" rx="9" fill="#fb7185" opacity="0.9" />
            <text x="160" y="58" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#f8fafc">Ancestral Chr 2A (Active Centromere)</text>

            <text x="326" y="59" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--accent-ink)">+</text>

            <rect x="346" y="38" width="310" height="32" rx="14" fill="url(#chr-tube-3d)" stroke="var(--accent)" strokeWidth="2" />
            <rect x="346" y="38" width="22" height="32" rx="9" fill="#fb7185" opacity="0.9" />
            <circle cx="516" cy="54" r="8.5" fill="#64748b" />
            <rect x="634" y="38" width="22" height="32" rx="9" fill="#f59e0b" opacity="0.9" />
            <text x="500" y="58" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#f8fafc">Ancestral Chr 2B (2nd Centromere)</text>

            <line x1="326" y1="78" x2="326" y2="108" stroke="var(--accent)" strokeWidth="2.2" />
            <polygon points="320,102 332,102 326,112" fill="var(--accent)" />
            <text x="344" y="99" fontSize="11.5" fontWeight="600" fill="var(--accent-ink)">
              Head-to-head telomere weld inside hominin ancestor (Band 2q13)
            </text>

            <text x="16" y="130" fontSize="12.5" fontWeight="700" fill="var(--ink-primary)">
              Modern Human Chromosome 2 (23 pairs)
            </text>
            <rect x="16" y="140" width="640" height="34" rx="15" fill="url(#chr-tube-3d)" stroke="var(--accent)" strokeWidth="2.2" />
            <rect x="16" y="140" width="22" height="34" rx="9" fill="#f59e0b" opacity="0.9" />
            <circle cx="132" cy="157" r="9" fill="#14b8a6" />
            <rect x="318" y="140" width="38" height="34" fill="#fb7185" opacity="0.9" />
            <circle cx="516" cy="157" r="8.5" fill="#0f172a" stroke="#94a3b8" strokeDasharray="2 2" strokeWidth="1.6" />
            <rect x="634" y="140" width="22" height="34" rx="9" fill="#f59e0b" opacity="0.9" />

            <text x="337" y="161" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">WELD</text>
            <text x="337" y="192" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--semantic-neg)">
              Inverted TTAGGG and CCCTAA repeats at 2q13
            </text>
            <text x="516" y="192" textAnchor="middle" fontSize="11" fill="var(--ink-muted)">
              Cryptic centromere remnant (2q21)
            </text>
          </svg>

          <details className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-1.5 text-xs">
            <summary className="cursor-pointer select-none font-medium text-[var(--accent-ink)]">
              {isBn
                ? '১৯৯১ সালের ডিএনএ সিকোয়েন্সিং কীভাবে এই জোড়া লাগার প্রমাণ দেয়'
                : 'How 1991 DNA sequencing proved the 2q13 fusion'}
            </summary>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
              {isBn
                ? 'বিবর্তন সত্য হলে দুটি আদি এপ ক্রোমোজোম (২A এবং ২B) জোড়া লেগে মানুষের ২ নম্বর ক্রোমোজোম তৈরি হওয়ার কথা। ১৯৯১ সালে IJdo ও সহকর্মীরা ডিএনএ সিকোয়েন্সে মানুষের ২নং ক্রোমোজোমের ঠিক মাঝখানে (২q১৩) প্রান্তীয় টেলোমেয়ারের (TTAGGG) মুখোমুখি জোড়া ও একটি নিষ্ক্রিয় দ্বিতীয় সেন্ট্রোমেয়ার আবিষ্কার করেন।'
                : 'If humans share a great-ape ancestor with 24 pairs, two medium ape chromosomes must have fused end-to-end into one large human chromosome. In 1991, IJdo et al. sequenced band 2q13 inside Human Chromosome 2 and uncovered head-to-head telomere repeats plus a dormant second centromere.'}
            </p>
          </details>
        </div>
      )}

      {/* MODE: FULL-WIDTH 3D ANIMATED CLADOGRAM + FLOATING GLASS HUD POPUP */}
      {mode === 'tree' && (
        <div className="space-y-2">
          {/* Compact Playbar + Timeline Slider + Unified Selective Dropdown */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (currentMa <= 0 && !isPlaying) setCurrentMa(40);
                  setIsPlaying((p) => !p);
                }}
                className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] px-2.5 text-xs font-medium"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>
                  {isPlaying ? (isBn ? 'থামাও' : 'Pause') : isBn ? '৪০ Ma চালাও' : 'Animate 40 Ma'}
                </span>
              </button>
            </div>

            <div className="flex flex-1 min-w-[140px] max-w-[250px] items-center gap-2 text-[11px]">
              <input
                type="range"
                min={0}
                max={40}
                step={0.5}
                value={40 - currentMa}
                onChange={(e) => {
                  setIsPlaying(false);
                  setCurrentMa(Number((40 - Number(e.target.value)).toFixed(1)));
                }}
                aria-label="Geological timeline scrubber from 40 million years ago to Today"
                className="w-full"
              />
              <span className="font-code text-[11px] font-medium text-[var(--accent-ink)] shrink-0 tabular-nums">
                {currentMa === 0 ? '0 Ma' : `${currentMa.toFixed(1)} Ma`}
              </span>
            </div>

            <SimulationSelect<string>
              ariaLabel={isBn ? 'প্রজাতি বা জীবাশ্ম বাছাই করো' : 'Select lineage or hominin fossil'}
              compact
              align="right"
              value={selectValue}
              onChange={(v) => {
                if (v.startsWith('fossil:')) {
                  handleSelectFossil(v.slice(7));
                } else if (v.startsWith('ancestor:')) {
                  handleSelectAncestor(v.slice(9));
                } else if (v.startsWith('species:')) {
                  handleSelectSpecies(v.slice(8));
                }
              }}
              options={[
                ...data.ancestors.map((anc) => ({
                  group: isBn ? 'সাধারণ পূর্বপুরুষ (MRCA)' : 'Common Ancestors (MRCA)',
                  value: `ancestor:${anc.id}`,
                  label: ANCESTOR_SHORT_LABEL[anc.id]
                    ? isBn
                      ? ANCESTOR_SHORT_LABEL[anc.id].bn
                      : ANCESTOR_SHORT_LABEL[anc.id].en
                    : anc.name,
                  badge: `${anc.ma} Ma`,
                })),
                ...data.species.map((sp) => ({
                  group: isBn ? 'জীবিত প্রাইমেট শাখা' : 'Living Primate Lineages',
                  value: `species:${sp.id}`,
                  label: sp.name,
                  badge: sp.divergedMa === 0 ? '0 Ma' : `${sp.divergedMa} Ma`,
                })),
                ...data.fossils.map((fos) => ({
                  group: isBn ? 'বিলুপ্ত হোমিনিন জীবাশ্ম (†)' : 'Extinct Hominin Fossils (†)',
                  value: `fossil:${fos.id}`,
                  label: `† ${fos.name}`,
                  badge: 'Fossil',
                })),
              ]}
            />
          </div>

          {/* Row 3: Minimalistic Cladogram Stage + Floatable Draggable Explanation Window */}
          <div
            ref={stageRef}
            onClick={handleStageClick}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerLeave={handleStagePointerUp}
            className={`relative overflow-hidden rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-card)] p-2.5 sm:p-4 ${
              view3d ? (isDraggingTilt ? 'cursor-grabbing' : 'cursor-grab') : ''
            }`}
            style={{ perspective: '1250px' }}
          >
            {/* Optional 3D Tilt Hint when 3D view is turned on */}
            {view3d && (
              <div
                data-hud-overlay=""
                className="pointer-events-auto absolute left-3 top-3 z-10 hidden sm:inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1 text-[10px] text-[var(--ink-secondary)]"
              >
                <span>{isBn ? 'কোণ ঘুরাতে টেনে ধরুন' : 'Drag canvas to tilt'}</span>
                {(Math.abs(tilt.rx - 9) > 1 || Math.abs(tilt.ry + 6) > 1) && (
                  <button
                    type="button"
                    onClick={() => setTilt({ rx: 9, ry: -6 })}
                    className="font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    {isBn ? 'রিসেট' : 'Reset'}
                  </button>
                )}
              </div>
            )}

            {/* Floatable Draggable Explanation Window — opens when clicking a branch, node, dotted line, or species */}
            {hudOpen && (
              <div
                ref={hudCardRef}
                data-hud-overlay=""
                className="absolute z-30 w-[min(320px,calc(100%-16px))] rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] text-[var(--ink-primary)]"
                style={{
                  left: hudPos.x,
                  top: hudPos.y,
                  boxShadow: 'var(--shadow-popover)',
                }}
              >
                {/* Drag Handle Header Bar */}
                <div
                  onPointerDown={handleHudPointerDown}
                  onPointerMove={handleHudPointerMove}
                  onPointerUp={handleHudPointerUp}
                  onPointerCancel={handleHudPointerUp}
                  className={`flex items-center justify-between gap-2 border-b border-[var(--hairline)] px-3 py-1.5 select-none touch-none ${
                    isDraggingHud ? 'cursor-grabbing bg-[var(--bg-raised)]' : 'cursor-grab'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 font-code text-[10.5px] text-[var(--ink-muted)]">
                    <GripHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{isBn ? 'উইন্ডো টেনে যেকোনো জায়গায় রাখুন' : 'Drag window anywhere'}</span>
                  </span>
                  <div className="flex items-center gap-1">
                    {(hudPos.x !== 14 || hudPos.y !== 14) && (
                      <button
                        type="button"
                        onClick={() => setHudPos({ x: 14, y: 14 })}
                        className="rounded px-1.5 py-0.5 font-code text-[10px] text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
                        title={isBn ? 'অবস্থান রিসেট' : 'Reset position'}
                      >
                        {isBn ? 'রিসেট' : 'Reset'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setHudOpen(false)}
                      aria-label={isBn ? 'ব্যাখ্যা বন্ধ করো' : 'Close explanation'}
                      className="rounded p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-3.5 space-y-2.5">
                {selectionKind === 'interbreed' ? (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-[var(--accent-amber-soft)] px-2 py-0.5 font-code text-[10px] font-medium text-[var(--accent-amber)]">
                        {isBn ? activeInterbreed.badgeBn : activeInterbreed.badgeEn}
                      </span>
                    </div>
                    <h4 className="font-display text-sm sm:text-base font-medium leading-snug text-[var(--ink-primary)]">
                      {isBn ? activeInterbreed.titleBn : activeInterbreed.titleEn}
                    </h4>
                    <div className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1.5 font-code text-[11px] text-[var(--accent-ink)]">
                      {isBn ? activeInterbreed.dnaShareBn : activeInterbreed.dnaShareEn}
                    </div>
                    <p className="max-h-28 overflow-y-auto pr-1 text-[11.5px] leading-relaxed text-[var(--ink-secondary)]">
                      {isBn ? activeInterbreed.summaryBn : activeInterbreed.summaryEn}
                    </p>
                    <div className="flex flex-wrap gap-1.5 border-t border-[var(--hairline)] pt-2">
                      {[activeInterbreed.targetA, activeInterbreed.targetB].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            t.kind === 'fossil'
                              ? handleSelectFossil(t.id)
                              : handleSelectSpecies(t.id)
                          }
                          className="rounded-full border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-0.5 text-[10.5px] text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
                        >
                          {isBn ? t.labelBn : t.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : selectionKind === 'fossil' && activeFossil ? (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-[var(--accent-amber-soft)] px-2 py-0.5 font-code text-[10px] font-medium text-[var(--accent-amber)]">
                        {isBn ? 'বিলুপ্ত জীবাশ্ম (†)' : 'Extinct Hominin (†)'} · ~{activeFossil.ma} Ma
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSelectSpecies(selectedSpeciesId)}
                          className="rounded border border-[var(--hairline)] bg-[var(--bg-raised)] px-2 py-0.5 text-[10px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                        >
                          {isBn ? 'জীবিত শাখা' : 'Living Cousins'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setHudOpen(false)}
                          aria-label={isBn ? 'ব্যাখ্যা বন্ধ করো' : 'Close explanation'}
                          className="rounded p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="font-display text-sm sm:text-base font-medium text-[var(--ink-primary)]">
                      {activeFossil.name}
                    </div>
                    <div className="font-code text-[11px] text-[var(--accent-amber)]">
                      Brain ~{activeFossil.brainCc} cc (Human 1350 cc)
                    </div>
                    <p className="max-h-24 overflow-y-auto text-[11.5px] leading-relaxed text-[var(--ink-secondary)] pr-1">
                      {activeFossil.significance}
                    </p>
                  </div>
                ) : selectionKind === 'ancestor' ? (
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-code text-[10px] font-medium text-[var(--accent-ink)]">
                        {isBn ? 'সাধারণ পূর্বপুরুষ (MRCA)' : 'Common Ancestor (MRCA)'} · ~{activeAncestor.ma} Ma
                      </span>
                      <button
                        type="button"
                        onClick={() => setHudOpen(false)}
                        aria-label={isBn ? 'ব্যাখ্যা বন্ধ করো' : 'Close explanation'}
                        className="rounded p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <h4 className="font-display text-sm sm:text-base font-medium leading-snug text-[var(--ink-primary)]">
                      {activeAncestor.name}
                    </h4>

                    <div className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-2 space-y-0.5">
                      <div className="text-[10px] font-medium text-[var(--accent-ink)]">
                        {isBn ? 'মূল সাধারণ বৈশিষ্ট্য' : 'Key Shared Trait'}
                      </div>
                      <p className="text-[11px] leading-relaxed text-[var(--ink-primary)]">
                        {activeAncestor.keyTrait}
                      </p>
                    </div>

                    <div className="max-h-32 overflow-y-auto pr-1 space-y-2 text-[11.5px] leading-relaxed text-[var(--ink-secondary)]">
                      <p>
                        <strong className="font-medium text-[var(--ink-primary)]">
                          {isBn ? 'বাসস্থান বিভাজন: ' : 'Habitat Split: '}
                        </strong>
                        {activeAncestor.habitatSplit}
                      </p>
                      <p>
                        <strong className="font-medium text-[var(--ink-primary)]">
                          {isBn ? 'জীবাশ্ম প্রেক্ষাপট: ' : 'Fossil Context: '}
                        </strong>
                        {activeAncestor.extinctNote}
                      </p>
                    </div>

                    <div className="pt-1 border-t border-[var(--hairline)] space-y-1">
                      <div className="text-[10px] font-medium text-[var(--ink-muted)]">
                        {isBn ? 'উত্তরসূরি জীবিত প্রজাতি' : 'Living Descendants'}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(ANCESTOR_DESCENDANTS[activeAncestor.id] ?? []).map((spId) => {
                          const sp = data.species.find((item) => item.id === spId);
                          if (!sp) return null;
                          return (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() => handleSelectSpecies(sp.id)}
                              className="rounded-full border border-[var(--hairline)] bg-[var(--bg-raised)] px-2 py-0.5 text-[10px] text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
                            >
                              {sp.name.split(' (')[0]}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)]">
                        <svg viewBox="0 0 38 38" className="h-7 w-7" aria-hidden="true">
                          <PrimatePortrait speciesId={activeSpecies.id} />
                        </svg>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="truncate font-display text-sm font-medium text-[var(--ink-primary)]">
                            {activeSpecies.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => setHudOpen(false)}
                            aria-label={isBn ? 'ব্যাখ্যা বন্ধ করো' : 'Close explanation'}
                            className="shrink-0 rounded p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="truncate text-[10.5px] text-[var(--accent-ink)]">
                          {activeSpecies.groupLabel} ·{' '}
                          {activeSpecies.divergedMa === 0 ? '0 Ma' : `~${activeSpecies.divergedMa} Ma`}
                        </div>
                      </div>
                    </div>

                    {/* 4 Minimal Metric Chips */}
                    <div className="grid grid-cols-2 min-[380px]:grid-cols-4 gap-1 text-center">
                      <div className="rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-1 py-1">
                        <div className="text-[9px] text-[var(--ink-muted)]">DNA</div>
                        <div className="font-code text-[11px] font-medium text-[var(--accent-ink)] tabular-nums">
                          {activeSpecies.dnaPercent.toFixed(1)}%
                        </div>
                      </div>
                      <div className="rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-1 py-1">
                        <div className="text-[9px] text-[var(--ink-muted)]">Chr</div>
                        <div className="truncate font-code text-[11px] font-medium text-[var(--ink-primary)]">
                          {activeSpecies.chromosomes.split(' pairs')[0]}p
                        </div>
                      </div>
                      <div className="rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-1 py-1">
                        <div className="text-[9px] text-[var(--ink-muted)]">Brain</div>
                        <div className="font-code text-[11px] font-medium text-[var(--accent-amber)]">
                          {activeSpecies.brainCc}cc
                        </div>
                      </div>
                      <div className="rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-1 py-1">
                        <div className="text-[9px] text-[var(--ink-muted)]">Tail</div>
                        <div className="truncate text-[10.5px] font-medium text-[var(--ink-secondary)]">
                          {activeSpecies.tail.toLowerCase().includes('no') ? 'None' : 'Yes'}
                        </div>
                      </div>
                    </div>

                    {/* 3 Compact Tabs inside Explanation Popover */}
                    <div className="flex gap-1 rounded-[8px] bg-[var(--bg-raised)] p-0.5 text-[10.5px]">
                      {(
                        [
                          { id: 'alive', en: 'Why Alive', bn: 'কেন টিকে' },
                          { id: 'ancestor', en: `Ancestor (${activeAncestor.ma}M)`, bn: `পূর্বপুরুষ` },
                          { id: 'analogy', en: 'Analogy', bn: 'সহজ উপমা' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setHudTab(t.id)}
                          className="flex-1 rounded-[6px] py-1 font-medium"
                          style={
                            hudTab === t.id
                              ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                              : { color: 'var(--ink-secondary)' }
                          }
                        >
                          {isBn ? t.bn : t.en}
                        </button>
                      ))}
                    </div>

                    <div className="max-h-24 overflow-y-auto pr-1 text-[11.5px] leading-relaxed text-[var(--ink-secondary)]">
                      {hudTab === 'alive' && <p>{activeSpecies.whyStillExists}</p>}
                      {hudTab === 'ancestor' && (
                        <div className="space-y-1">
                          <div className="font-medium text-[var(--accent-ink)]">{activeAncestor.name}</div>
                          <p>{activeAncestor.habitatSplit}</p>
                        </div>
                      )}
                      {hudTab === 'analogy' && (
                        <div className="space-y-1">
                          <div className="font-code text-[10px] text-[var(--accent-ink)]">
                            {activeSpecies.livingHabitat}
                          </div>
                          <p>{activeSpecies.cousinAnalogy}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                </div>
              </div>
            )}

            {/* Minimalistic Cladogram Canvas */}
            <div
              style={{
                transform: view3d
                  ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
                  : 'none',
                transformStyle: 'preserve-3d',
                transition: isDraggingTilt
                  ? 'none'
                  : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <svg
                viewBox="0 0 980 546"
                className={`svg-unbounded w-full h-auto select-none ${
                  inModal ? 'max-h-[75vh]' : 'min-h-[400px] max-h-[530px]'
                }`}
                role="img"
                aria-label="Minimalistic 40-million-year Primate Evolutionary Tree"
              >
                {/* Clean Vertical Epoch Guides & Footer Labels */}
                {EPOCH_BANDS.map((ep) => {
                  const x1 = maToX(ep.startMa);
                  const x2 = maToX(ep.endMa);
                  return (
                    <g key={ep.label}>
                      <line
                        x1={x1}
                        y1="28"
                        x2={x1}
                        y2="504"
                        stroke="var(--hairline)"
                        strokeWidth="1"
                      />
                      <text
                        x={(x1 + x2) / 2}
                        y="528"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="500"
                        fill="var(--ink-muted)"
                      >
                        {ep.label}
                      </text>
                    </g>
                  );
                })}

                {/* Top Time Axis Marks */}
                <line x1={maToX(40)} y1="28" x2={maToX(0)} y2="28" stroke="var(--hairline)" strokeWidth="1" />
                {[40, 30, 20, 10, 5, 0].map((tick) => {
                  const tx = maToX(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={tx}
                        y1="24"
                        x2={tx}
                        y2="504"
                        stroke="var(--hairline)"
                        strokeDasharray="3 4"
                        strokeWidth="1"
                      />
                      <text
                        x={tx}
                        y="16"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight={tick === 0 ? 600 : 500}
                        fill={tick === 0 ? 'var(--accent-ink)' : 'var(--ink-muted)'}
                      >
                        {tick === 0 ? '0 Ma' : `${tick} Ma`}
                      </text>
                    </g>
                  );
                })}

                {/* Minimal Timeline Scrubber Line */}
                <line
                  x1={timeScrubberX}
                  y1="26"
                  x2={timeScrubberX}
                  y2="504"
                  stroke="var(--accent)"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                  opacity="0.7"
                  pointerEvents="none"
                />

                {/* Clickable Minimalistic Bezier Branches */}
                {TREE_SEGMENTS.map((seg, idx) => {
                  const progress =
                    currentMa >= seg.startMa
                      ? 0
                      : currentMa <= seg.endMa
                        ? 1
                        : (seg.startMa - currentMa) / (seg.startMa - seg.endMa);
                  const descendantSet = ANCESTOR_DESCENDANTS[selectedAncestorId] ?? [];
                  const touchesSelected = hudOpen
                    ? selectionKind === 'ancestor'
                      ? seg.speciesIds.some((id) => descendantSet.includes(id)) && seg.startMa <= activeAncestor.ma
                      : seg.speciesIds.includes(selectedSpeciesId)
                    : seg.speciesIds.includes('human');
                  const mx = (seg.x1 + seg.x2) / 2;
                  const d = `M ${seg.x1} ${seg.y1} C ${mx} ${seg.y1}, ${mx} ${seg.y2}, ${seg.x2} ${seg.y2}`;
                  return (
                    <g
                      key={seg.id}
                      data-interactive-node=""
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectBranch(seg);
                      }}
                      className="cursor-pointer"
                    >
                      {/* Wide transparent hit target so every branch is easy to click */}
                      <path d={d} fill="none" stroke="transparent" strokeWidth="18" />
                      {/* Faint full path outline */}
                      <path
                        d={d}
                        fill="none"
                        stroke="var(--hairline)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      {progress > 0 && (
                        <path
                          d={d}
                          fill="none"
                          pathLength={100}
                          strokeDasharray="100"
                          strokeDashoffset={100 * (1 - progress)}
                          stroke={touchesSelected ? 'var(--accent)' : 'var(--hairline-strong)'}
                          strokeWidth={touchesSelected ? '2.8' : '1.8'}
                          strokeLinecap="round"
                        />
                      )}

                      {flowParticles && progress >= 0.99 && (touchesSelected || idx % 2 === 0) && (
                        <circle
                          r={touchesSelected ? 3.5 : 2.2}
                          fill="var(--accent)"
                          opacity={touchesSelected ? 0.9 : 0.45}
                        >
                          <animateMotion
                            dur={touchesSelected ? '2.4s' : '3.8s'}
                            begin={`${(idx * 0.28) % 2}s`}
                            repeatCount="indefinite"
                            path={d}
                          />
                        </circle>
                      )}
                    </g>
                  );
                })}

                {/* Extinct Hominin Fossil Twigs */}
                {showFossils &&
                  data.fossils.map((fos, fIdx) => {
                    const visible = currentMa <= fos.ma;
                    if (!visible) return null;
                    const sx = maToX(fos.ma);
                    const rawEx = maToX(fos.extinctMa);
                    const ex = fos.id === 'homo-erectus' ? Math.min(646, rawEx) : Math.min(660, rawEx);
                    const ty = fIdx % 2 === 0 ? 482 : 496;
                    const active = hudOpen && selectedFossilId === fos.id;
                    return (
                      <g
                        key={fos.id}
                        data-interactive-node=""
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectFossil(fos.id);
                        }}
                        className="cursor-pointer"
                      >
                        <path
                          d={`M ${sx} 462 Q ${sx + 8} ${ty}, ${ex} ${ty}`}
                          fill="none"
                          stroke={active ? 'var(--semantic-neg)' : 'var(--accent-amber)'}
                          strokeWidth={active ? 2.2 : 1.5}
                        />
                        <circle
                          cx={ex}
                          cy={ty}
                          r={active ? 5 : 3.8}
                          fill="var(--accent-amber)"
                          stroke="var(--bg-card)"
                          strokeWidth="1.2"
                        >
                          <title>{fos.name}</title>
                        </circle>
                        <text
                          x={ex - 8}
                          y={ty + 3.5}
                          textAnchor="end"
                          fontSize="10"
                          fontWeight="500"
                          fill={active ? 'var(--semantic-neg)' : 'var(--accent-amber)'}
                        >
                          †{fos.ma}Ma
                        </text>
                      </g>
                    );
                  })}

                {/* Dotted Interbreeding / Gene-Flow Lines Between Branches */}
                {showInterbreeding &&
                  INTERBREEDING_EVENTS.map((ev) => {
                    if (currentMa > ev.ma) return null;
                    if (ev.id === 'sapiens-neanderthal' && !showFossils) return null;
                    const isActive =
                      hudOpen && selectionKind === 'interbreed' && selectedInterbreedId === ev.id;
                    return (
                      <g
                        key={ev.id}
                        data-interactive-node=""
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectInterbreed(ev.id);
                        }}
                        className="cursor-pointer"
                      >
                        <path d={ev.pathD} fill="none" stroke="transparent" strokeWidth="16" />
                        <path
                          d={ev.pathD}
                          fill="none"
                          stroke={isActive ? 'var(--semantic-neg)' : 'var(--accent-amber)'}
                          strokeWidth={isActive ? 2.6 : 2}
                          strokeDasharray="2.5 4.5"
                          strokeLinecap="round"
                        />
                        <circle
                          cx={ev.startPt.x}
                          cy={ev.startPt.y}
                          r={isActive ? 3.5 : 2.6}
                          fill={isActive ? 'var(--semantic-neg)' : 'var(--accent-amber)'}
                        />
                        <circle
                          cx={ev.endPt.x}
                          cy={ev.endPt.y}
                          r={isActive ? 3.5 : 2.6}
                          fill={isActive ? 'var(--semantic-neg)' : 'var(--accent-amber)'}
                        />
                        <circle
                          cx={ev.midPt.x}
                          cy={ev.midPt.y}
                          r={isActive ? 7 : 5.5}
                          fill="var(--bg-card)"
                          stroke={isActive ? 'var(--semantic-neg)' : 'var(--accent-amber)'}
                          strokeWidth="1.4"
                        />
                        <text
                          x={ev.midPt.x}
                          y={ev.midPt.y + 3.2}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="700"
                          fill={isActive ? 'var(--semantic-neg)' : 'var(--accent-amber)'}
                        >
                          ⇄
                        </text>
                        <title>{isBn ? ev.titleBn : ev.titleEn}</title>
                      </g>
                    );
                  })}

                {showInterbreeding && (
                  <g transform="translate(54, 486)" pointerEvents="none">
                    <line
                      x1="0"
                      y1="0"
                      x2="26"
                      y2="0"
                      stroke="var(--accent-amber)"
                      strokeWidth="2"
                      strokeDasharray="2.5 4.5"
                      strokeLinecap="round"
                    />
                    <text x="34" y="3.5" fontSize="10" fontWeight="500" fill="var(--ink-muted)">
                      {isBn
                        ? 'বিন্দু রেখা: দুই শাখার মধ্যে সংকরায়ন (জিন প্রবাহ)'
                        : 'Dotted line: interbreeding (gene flow between lineages)'}
                    </text>
                  </g>
                )}

                {/* Clean Common Ancestor Junction Nodes & Labels */}
                {data.ancestors.map((anc) => {
                  const pos = ANCESTOR_POS[anc.id];
                  const reached = currentMa <= anc.ma;
                  const active =
                    hudOpen && selectionKind === 'ancestor' && selectedAncestorId === anc.id;
                  const shortName = ANCESTOR_SHORT_LABEL[anc.id]
                    ? isBn
                      ? ANCESTOR_SHORT_LABEL[anc.id].bn
                      : ANCESTOR_SHORT_LABEL[anc.id].en
                    : anc.name;
                  const isPan = anc.id === 'pan-lca-2ma';
                  const labelX = isPan ? pos.x - 10 : pos.x;
                  const labelAnchor = isPan ? 'end' : 'middle';
                  const nameY = isPan ? pos.y - 18 : pos.y + 17;
                  const ageY = isPan ? pos.y - 7 : pos.y + 28;
                  return (
                    <g
                      key={anc.id}
                      data-interactive-node=""
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectAncestor(anc.id);
                      }}
                      className="cursor-pointer"
                    >
                      <circle cx={pos.x} cy={pos.y} r="16" fill="transparent" />
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={active ? 9.5 : 7.5}
                        fill="transparent"
                        stroke={active ? 'var(--accent)' : 'var(--hairline-strong)'}
                        strokeWidth={active ? 1.5 : 1}
                        opacity={reached ? 0.9 : 0.45}
                      />
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={active ? 5 : 3.8}
                        fill={active || reached ? 'var(--accent)' : 'var(--bg-raised)'}
                        stroke={active ? 'var(--ink-primary)' : 'var(--accent)'}
                        strokeWidth={active ? 1.8 : 1.4}
                      />
                      <text
                        x={labelX}
                        y={nameY}
                        textAnchor={labelAnchor}
                        fontSize="9.5"
                        fontWeight={active ? 700 : 600}
                        fill={active ? 'var(--accent-ink)' : 'var(--ink-primary)'}
                      >
                        {shortName}
                      </text>
                      <text
                        x={labelX}
                        y={ageY}
                        textAnchor={labelAnchor}
                        fontSize="9"
                        fontWeight={500}
                        fill={active ? 'var(--accent-ink)' : 'var(--ink-muted)'}
                      >
                        {anc.ma} Ma
                      </text>
                    </g>
                  );
                })}

                {/* Minimalistic Living Species Rows on 0 Ma */}
                {data.species.map((sp) => {
                  const y = SPECIES_Y[sp.id];
                  const reached = currentMa <= 0.1;
                  const isSelected =
                    hudOpen && selectionKind === 'species' && sp.id === selectedSpeciesId;
                  const isHuman = sp.id === 'human';

                  return (
                    <g
                      key={sp.id}
                      data-interactive-node=""
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectSpecies(sp.id);
                      }}
                      className="cursor-pointer"
                      opacity={reached ? 1 : 0.45}
                    >
                      <circle
                        cx={668}
                        cy={y}
                        r={isSelected || isHuman ? 4.5 : 3.4}
                        fill={isSelected || isHuman ? 'var(--accent)' : 'var(--hairline-strong)'}
                      />
                      <rect
                        x="680"
                        y={y - 21}
                        width="286"
                        height="42"
                        rx="9"
                        fill={isSelected ? 'var(--accent-soft)' : 'var(--bg-raised)'}
                        stroke={
                          isSelected
                            ? 'var(--accent)'
                            : isHuman
                              ? 'var(--hairline-strong)'
                              : 'var(--hairline)'
                        }
                        strokeWidth={isSelected ? 1.6 : 1}
                      />
                      <g transform={`translate(686, ${y - 18})`}>
                        <PrimatePortrait speciesId={sp.id} />
                      </g>
                      <text
                        x="732"
                        y={y - 2}
                        fontSize="12.5"
                        fontWeight={isSelected || isHuman ? 700 : 600}
                        fill="var(--ink-primary)"
                      >
                        {sp.name}
                      </text>
                      <text
                        x="732"
                        y={y + 14}
                        fontSize="10.5"
                        fontWeight="500"
                        fill={isSelected || isHuman ? 'var(--accent-ink)' : 'var(--ink-muted)'}
                      >
                        {sp.dnaPercent.toFixed(1)}% DNA · {sp.chromosomes.split(' (')[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {!hudOpen && (
              <p className="mt-1.5 text-center text-[11px] text-[var(--ink-muted)]">
                {isBn
                  ? 'ব্যাখ্যা দেখতে যেকোনো সাধারণ পূর্বপুরুষ, শাখা বা প্রজাতিতে ক্লিক করুন।'
                  : 'Click any common ancestor, branch, or species to view a short explanation.'}
              </p>
            )}
          </div>
        </div>
      )}
    </SimulationWindow>
  );

  return (
    <>
      {renderSimulationSurface(false)}

      {isWindowModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isBn ? 'প্রাইমেট বিবর্তন সিমুলেশন' : 'Primate Evolution Simulation'}
          onClick={() => setIsWindowModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface-card w-full max-w-[1180px] max-h-[94vh] overflow-y-auto rounded-[16px] border border-[var(--hairline-strong)] p-4 sm:p-5"
            style={{ boxShadow: 'var(--shadow-popover)' }}
          >
            {renderSimulationSurface(true)}
          </div>
        </div>
      )}
    </>
  );
}
