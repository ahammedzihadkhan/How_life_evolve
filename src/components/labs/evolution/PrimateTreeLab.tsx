import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Dna,
  ExternalLink,
  GitBranch,
  Layers,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { getPrimateTreeData } from '../../../content/loader';
import { useLanguage } from '../../../context/LanguageContext';
import { CollapsibleDropdown } from '../../CollapsibleDropdown';

type TreeMode = 'tree' | 'myth' | 'chr2';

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

// Piecewise geological X scale: 40..10 Ma across x=60..390, and 3x zoom for 10..0 Ma across x=390..735.
function maToX(ma: number): number {
  const clamped = Math.max(0, Math.min(40, ma));
  if (clamped >= 10) {
    return 60 + ((40 - clamped) / 30) * 330;
  }
  return 390 + ((10 - clamped) / 10) * 345;
}

// Non-overlapping horizontal rows spaced >= 64px apart
const SPECIES_Y: Record<string, number> = {
  'new-world-monkey': 76,
  'baboon-monkey': 140,
  gibbon: 204,
  orangutan: 268,
  gorilla: 332,
  chimp: 396,
  bonobo: 460,
  human: 532,
};

const ANCESTOR_POS: Record<string, { ma: number; x: number; y: number }> = {
  'simian-40ma': { ma: 40, x: maToX(40), y: 286 },
  'catarrhine-25ma': { ma: 25, x: maToX(25), y: 326 },
  'hominoid-18ma': { ma: 18, x: maToX(18), y: 358 },
  'great-ape-14ma': { ma: 14, x: maToX(14), y: 390 },
  'african-ape-9ma': { ma: 9, x: maToX(9), y: 424 },
  'human-chimp-lca-6-5ma': { ma: 6.5, x: maToX(6.5), y: 464 },
  'pan-lca-2ma': { ma: 2, x: maToX(2), y: 428 },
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
  // Split Hominin branch cleanly into curve down (6.5->4.8 Ma) then level line (4.8->0 Ma) so fossil twigs hang evenly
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
  { label: 'Eocene', startMa: 40, endMa: 34, opacity: 0.04 },
  { label: 'Oligocene', startMa: 34, endMa: 23, opacity: 0.08 },
  { label: 'Miocene', startMa: 23, endMa: 5.3, opacity: 0.03 },
  { label: 'Pliocene', startMa: 5.3, endMa: 2.6, opacity: 0.08 },
  { label: 'Pleistocene', startMa: 2.6, endMa: 0, opacity: 0.04 },
];

function PrimatePortrait({ speciesId }: { speciesId: string }) {
  switch (speciesId) {
    case 'new-world-monkey':
      return (
        <g transform="translate(2,2)">
          {/* Curled prehensile tail + capuchin brown coat */}
          <path d="M27 21 C34 17, 35 8, 29 7 C26 7, 26 11, 29 11" fill="none" stroke="#8b5a2b" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="18" cy="21" rx="8" ry="4.5" fill="#7c4d25" />
          <circle cx="9.5" cy="15.5" r="4.2" fill="#e5c8a8" />
          <path d="M6.5 13 C8 10, 12 10, 13.5 13 Z" fill="#4a2c14" />
          <circle cx="8.5" cy="15" r="0.8" fill="#1e1915" />
          <path d="M12 24 L11 32 M15 24 L15 32 M21 24 L21 32 M24 24 L25 32" stroke="#653d1c" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'baboon-monkey':
      return (
        <g transform="translate(2,2)">
          <path d="M27 18 C32 13, 33 7, 30 5" fill="none" stroke="#8c7a5b" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="19" cy="19" rx="8.5" ry="5" fill="#9c8968" />
          <ellipse cx="12" cy="14" rx="5.5" ry="4.5" fill="#7d6c50" />
          <circle cx="10" cy="14" r="3.5" fill="#594a34" />
          <path d="M7 14.5 L2.5 17 L7.5 17.5 Z" fill="#443827" />
          <path d="M12 22 L11 32 M15 22 L15 32 M23 22 L22 32 M26 22 L27 32" stroke="#7d6c50" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      );
    case 'gibbon':
      return (
        <g transform="translate(2,2)">
          <path d="M4 11 C9 4, 15 11, 18 15 C21 11, 27 4, 32 11" fill="none" stroke="#2d332d" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="18" cy="11" r="4" fill="#2d332d" />
          <circle cx="18" cy="11.5" r="2.4" fill="#e6dccf" />
          <circle cx="17.2" cy="11" r="0.6" fill="#181818" />
          <circle cx="18.8" cy="11" r="0.6" fill="#181818" />
          <ellipse cx="18" cy="20" rx="4" ry="5.5" fill="#3a403a" />
          <path d="M16 25 L14 33 M20 25 L22 33" stroke="#2d332d" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'orangutan':
      return (
        <g transform="translate(2,2)">
          <circle cx="18" cy="11" r="5.6" fill="#c25927" />
          <circle cx="18" cy="11.5" r="3.3" fill="#8f401a" />
          <circle cx="16.8" cy="10.8" r="0.7" fill="#181512" />
          <circle cx="19.2" cy="10.8" r="0.7" fill="#181512" />
          <ellipse cx="18" cy="21" rx="6.5" ry="6.2" fill="#b34d1e" />
          <path d="M12 17 L6 26 L8 31 M24 17 L30 26 L28 31 M15 26 L13 33 M21 26 L23 33" fill="none" stroke="#a64316" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'gorilla':
      return (
        <g transform="translate(2,2)">
          {/* Silverback saddle highlight */}
          <ellipse cx="20" cy="19" rx="9.5" ry="6.2" fill="#34383a" />
          <ellipse cx="22" cy="16.5" rx="6.5" ry="2.5" fill="#9ea6ad" opacity="0.85" />
          <circle cx="10.5" cy="13.5" r="4.6" fill="#25292b" />
          <circle cx="9.2" cy="13" r="0.8" fill="#d9e0e6" />
          <path d="M11 17 L7 31 M14.5 19 L12.5 31 M24 22 L23 31 M27 21 L28 31" stroke="#25292b" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'chimp':
      return (
        <g transform="translate(2,2)">
          <circle cx="8" cy="12" r="2.2" fill="#c9a58c" />
          <circle cx="12.5" cy="13" r="4.1" fill="#2b2a29" />
          <circle cx="11" cy="13" r="2.2" fill="#b89278" />
          <ellipse cx="20" cy="20" rx="7" ry="4.8" transform="rotate(-14 20 20)" fill="#2b2a29" />
          <path d="M12.5 17 L7 30 M23 23 L21 31 M26 23 L26 31" stroke="#2b2a29" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'bonobo':
      return (
        <g transform="translate(2,2)">
          {/* Slender Pan paniscus with pink lips & parted dark hair */}
          <circle cx="9" cy="11.5" r="1.9" fill="#3a3330" />
          <circle cx="13" cy="12.5" r="3.9" fill="#1f1c1b" />
          <circle cx="11.5" cy="13" r="2.1" fill="#463e3b" />
          <line x1="10.2" y1="14.2" x2="12" y2="14.2" stroke="#d8827a" strokeWidth="1.2" strokeLinecap="round" />
          <ellipse cx="20.5" cy="19.5" rx="6" ry="4.2" transform="rotate(-12 20.5 19.5)" fill="#1f1c1b" />
          <path d="M13.5 17 L8.5 30 M22 22 L20.5 31 M25 22 L25 31" stroke="#1f1c1b" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g transform="translate(2,1)">
          <circle cx="18" cy="8.5" r="4" fill="#d9b292" />
          <path d="M14 7.5 C15 4, 21 4, 22 7.5" fill="#2c241e" />
          <rect x="14" y="13.5" width="8" height="11" rx="3" fill="#2e5b44" />
          <path d="M14 15 L11 23 M22 15 L25 23" stroke="#d9b292" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M16 24.5 L15 34.5 M20 24.5 L21 34.5" stroke="#36463d" strokeWidth="2.4" strokeLinecap="round" />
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
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>('chimp');
  const [selectedAncestorId, setSelectedAncestorId] = useState<string>('human-chimp-lca-6-5ma');
  const [selectedFossilId, setSelectedFossilId] = useState<string | null>(null);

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

  const humanSpecies = data.species.find((s) => s.id === 'human') ?? data.species[7];
  const activeSpecies = data.species.find((s) => s.id === selectedSpeciesId) ?? data.species[5];
  const activeAncestor =
    data.ancestors.find((a) => a.id === selectedAncestorId) ?? data.ancestors[5];
  const activeFossil = data.fossils.find((f) => f.id === selectedFossilId) ?? null;

  const handleSelectSpecies = (speciesId: string) => {
    const sp = data.species.find((s) => s.id === speciesId);
    if (!sp) return;
    setSelectedFossilId(null);
    setSelectedSpeciesId(sp.id);
    setSelectedAncestorId(sp.ancestorId);
  };

  const handleSelectAncestor = (ancestorId: string) => {
    setSelectedFossilId(null);
    setSelectedAncestorId(ancestorId);
    const matching = data.species.find((s) => s.ancestorId === ancestorId);
    if (matching) setSelectedSpeciesId(matching.id);
  };

  const replayFrom40Ma = () => {
    setMode('tree');
    setCurrentMa(40);
    setIsPlaying(true);
  };

  const timeScrubberX = maToX(currentMa);

  return (
    <div className="space-y-5">
      {/* Top Title & 3-Mode Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-display text-xl text-[var(--ink-primary)]">
            {isBn
              ? 'বিস্তারিত প্রাইমেট বিবর্তন বৃক্ষ (৪০ Ma -> বর্তমান): শিম্পাঞ্জি, বেবুন ও বানর এখনো বেঁচে আছে কেন?'
              : 'Detailed Primate Evolutionary Tree (40 Ma -> Today): Shared Ancestors vs. Living Cousins'}
          </h3>
          <p className="text-xs text-[var(--ink-secondary)]">
            {isBn
              ? '৮টি জীবন্ত প্রজাতি, ৭টি বিলুপ্ত সাধারণ পূর্বপুরুষ, ৪টি হোমিনিন জীবাশ্ম শাখা ও ক্রোমোজোম ২-এর ডিএনএ প্রমাণ।'
              : 'Explore 8 living primate lineages, 7 extinct divergence nodes, 4 extinct hominin fossil branches, and Chromosome 2 fusion proof.'}
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-[9px] bg-[var(--bg-raised)] p-1 border border-[var(--hairline)] text-xs gap-0.5">
          <button
            type="button"
            onClick={() => setMode('tree')}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 font-medium"
            style={
              mode === 'tree'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>{isBn ? 'শাখা-বৃক্ষ (Tree)' : 'Branching Tree'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setMode('chr2');
            }}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 font-medium"
            style={
              mode === 'chr2'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            <Dna className="h-3.5 w-3.5" />
            <span>{isBn ? 'ক্রোমোজোম ২ প্রমাণ' : 'Chr 2 Fusion Proof'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setMode('myth');
            }}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 font-medium"
            style={
              mode === 'myth'
                ? { backgroundColor: 'var(--semantic-neg)', color: '#ffffff' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{isBn ? 'ভুল "সিঁড়ি" মিথ' : 'Wrong "Ladder" Myth'}</span>
          </button>
        </div>
      </div>

      {/* ============================================================
          MODE: WRONG LADDER MYTH
         ============================================================ */}
      {mode === 'myth' && (
        <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-5 space-y-4">
          <div className="overflow-x-auto">
            <svg viewBox="0 0 840 165" className="svg-unbounded w-full min-w-[620px]" role="img" aria-label="False linear ladder diagram struck out">
              <rect x="20" y="34" width="180" height="64" rx="10" fill="var(--bg-card)" stroke="var(--hairline-strong)" />
              <text x="110" y="61" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink-primary)">Baboon / Monkey</text>
              <text x="110" y="80" textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Living cousin (0 Ma)</text>

              <line x1="200" y1="66" x2="310" y2="66" stroke="var(--semantic-neg)" strokeWidth="2.5" strokeDasharray="5 4" />

              <rect x="310" y="34" width="190" height="64" rx="10" fill="var(--bg-card)" stroke="var(--hairline-strong)" />
              <text x="405" y="61" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink-primary)">Chimpanzee & Bonobo</text>
              <text x="405" y="80" textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Living cousins (0 Ma)</text>

              <line x1="500" y1="66" x2="610" y2="66" stroke="var(--semantic-neg)" strokeWidth="2.5" strokeDasharray="5 4" />

              <rect x="610" y="34" width="180" height="64" rx="10" fill="var(--bg-card)" stroke="var(--hairline-strong)" />
              <text x="700" y="61" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink-primary)">Human (0 Ma)</text>
              <text x="700" y="80" textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Sole living hominin</text>

              <g stroke="var(--semantic-neg)" strokeWidth="3" strokeLinecap="round">
                <line x1="244" y1="53" x2="266" y2="79" />
                <line x1="266" y1="53" x2="244" y2="79" />
                <line x1="544" y1="53" x2="566" y2="79" />
                <line x1="566" y1="53" x2="544" y2="79" />
              </g>

              <text x="420" y="136" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--semantic-neg)">
                {isBn
                  ? 'ভুল ধারণা: আজকের জীবিত বানর বা শিম্পাঞ্জি কখনোই আমাদের পূর্বপুরুষ ছিল না। তারা আমাদের সমসাময়িক চাচাতো শাখা।'
                  : 'FALSE: Living monkeys and chimps are our cousins at Today (0 Ma), never an ancestral ladder.'}
              </text>
            </svg>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={replayFrom40Ma}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>{isBn ? '৪০ Ma থেকে আসল বৃক্ষ চালাও' : 'Animate the Real 40 Ma Tree'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          MODE: CHROMOSOME 2 FUSION GENOMIC PROOF
         ============================================================ */}
      {mode === 'chr2' && (
        <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-5 space-y-4">
          <div className="space-y-1">
            <h4 className="font-display text-base text-[var(--ink-primary)]">
              {isBn
                ? 'কেন শিম্পাঞ্জি, গরিলা ও ওরাংওটাংয়ে ২৪ জোড়া ক্রোমোজোম আর মানুষে ২৩ জোড়া?'
                : 'Chromosome 2 Fusion Proof: Why Great Apes Have 24 Pairs and Humans Have 23 Pairs'}
            </h4>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              {isBn
                ? 'বিবর্তন সত্য হলে দুটি আদি এপ ক্রোমোজোম (২A এবং ২B) জোড়া লেগে মানুষের ২ নম্বর ক্রোমোজোম তৈরি হওয়ার কথা। ১৯৯১ সালে ডিএনএ সিকোয়েন্সে মানুষের ২নং ক্রোমোজোমের ঠিক মাঝখানে (২q১৩) প্রান্তীয় টেলোমেয়ারের (TTAGGG) মুখোমুখি জোড়া ও একটি নিষ্ক্রিয় দ্বিতীয় সেন্ট্রোমেয়ার আবিষ্কৃত হয়!'
                : 'If humans share a great-ape ancestor with 24 pairs, two medium ape chromosomes must have fused end-to-end into one large human chromosome rather than disappearing. In 1991, IJdo et al. sequenced band 2q13 inside Human Chromosome 2 and uncovered head-to-head telomere sequences plus an inactive second centromere.'}
            </p>
          </div>

          <div className="overflow-x-auto">
            <svg viewBox="0 0 860 225" className="svg-unbounded w-full min-w-[640px]" role="img" aria-label="Ancestral great ape chromosomes 2A and 2B fused into human chromosome 2">
              {/* Ape Chromosome 2A + 2B */}
              <text x="20" y="34" fontSize="11.5" fontWeight="600" fill="var(--ink-primary)">
                Ancestral Great Ape / Living Chimp & Gorilla (24 pairs total)
              </text>

              <rect x="20" y="50" width="290" height="32" rx="14" fill="var(--bg-card)" stroke="var(--accent)" strokeWidth="2" />
              <rect x="20" y="50" width="24" height="32" rx="10" fill="var(--semantic-warn)" opacity="0.85" />
              <circle cx="115" cy="66" r="9" fill="var(--accent)" />
              <rect x="286" y="50" width="24" height="32" rx="10" fill="var(--semantic-neg)" opacity="0.85" />
              <text x="165" y="70" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--ink-primary)">Ancestral Chr 2A (Active Centromere)</text>

              <text x="330" y="71" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--accent-ink)">+</text>

              <rect x="350" y="50" width="310" height="32" rx="14" fill="var(--bg-card)" stroke="var(--accent)" strokeWidth="2" />
              <rect x="350" y="50" width="24" height="32" rx="10" fill="var(--semantic-neg)" opacity="0.85" />
              <circle cx="520" cy="66" r="9" fill="var(--ink-muted)" />
              <rect x="636" y="50" width="24" height="32" rx="10" fill="var(--semantic-warn)" opacity="0.85" />
              <text x="505" y="70" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--ink-primary)">Ancestral Chr 2B (2nd Centromere)</text>

              {/* Fusion Arrows Down */}
              <line x1="330" y1="90" x2="330" y2="122" stroke="var(--accent)" strokeWidth="2.5" />
              <polygon points="324,116 336,116 330,126" fill="var(--accent)" />
              <text x="348" y="112" fontSize="10.5" fontWeight="600" fill="var(--accent-ink)">
                End-to-end head-to-head telomere weld in hominin ancestor (Band 2q13)
              </text>

              {/* Human Chromosome 2 */}
              <text x="20" y="144" fontSize="11.5" fontWeight="600" fill="var(--ink-primary)">
                Modern Human Chromosome 2 (23 pairs total)
              </text>
              <rect x="20" y="156" width="640" height="34" rx="15" fill="var(--bg-card)" stroke="var(--accent)" strokeWidth="2.4" />
              <rect x="20" y="156" width="24" height="34" rx="10" fill="var(--semantic-warn)" opacity="0.85" />
              <circle cx="135" cy="173" r="9.5" fill="var(--accent)" />
              {/* Internal Telomere Weld Scars */}
              <rect x="322" y="156" width="38" height="34" fill="var(--semantic-neg)" opacity="0.85" />
              {/* Cryptic Inactive Centromere */}
              <circle cx="520" cy="173" r="9" fill="var(--bg-raised)" stroke="var(--ink-muted)" strokeDasharray="2 2" strokeWidth="1.5" />
              <rect x="636" y="156" width="24" height="34" rx="10" fill="var(--semantic-warn)" opacity="0.85" />

              <text x="341" y="177" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#ffffff">WELD</text>
              <text x="341" y="208" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--semantic-neg)">
                Inverted TTAGGG :: CCCTAA repeats at 2q13
              </text>
              <text x="520" y="208" textAnchor="middle" fontSize="9.5" fill="var(--ink-muted)">
                Cryptic centromere remnant (2q21)
              </text>
            </svg>
          </div>
        </div>
      )}

      {/* ============================================================
          MODE: FULL INTERACTIVE 40 Ma -> TODAY CLADOGRAM TREE
         ============================================================ */}
      {mode === 'tree' && (
        <div className="space-y-4">
          {/* Controls Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (currentMa <= 0 && !isPlaying) setCurrentMa(40);
                  setIsPlaying((p) => !p);
                }}
                className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>
                  {isPlaying
                    ? isBn
                      ? 'থামাও'
                      : 'Pause'
                    : isBn
                      ? '৪০ Ma থেকে চালাও'
                      : 'Animate 40 Ma -> Today'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentMa(0);
                }}
                className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{isBn ? 'বর্তমান (0 Ma)' : 'Today (0 Ma)'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowFossils((f) => !f)}
                className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-xs font-medium"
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
                <span>{isBn ? 'জীবাশ্ম শাখা (†)' : 'Fossils (†)'}</span>
              </button>
            </div>

            <div className="flex flex-1 min-w-[200px] max-w-md items-center gap-2.5 text-xs">
              <span className="font-code text-[11px] text-[var(--ink-muted)] shrink-0">40 Ma</span>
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
              <span className="font-code text-[11px] font-medium text-[var(--accent-ink)] shrink-0">
                {currentMa === 0 ? '0 Ma (Today)' : `${currentMa.toFixed(1)} Ma`}
              </span>
            </div>
          </div>

          {/* Compare Quick Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[11px] text-[var(--ink-muted)] mr-1">
              {isBn ? 'সম্পর্ক দেখো:' : 'Inspect Lineage:'}
            </span>
            {[
              { id: 'chimp', labelEn: 'Chimpanzee (6.5 Ma)', labelBn: 'শিম্পাঞ্জি (৬.৫ Ma)' },
              { id: 'bonobo', labelEn: 'Bonobo (6.5 Ma / 2 Ma Pan)', labelBn: 'বোনোবো (২ Ma)' },
              { id: 'gorilla', labelEn: 'Gorilla (9 Ma)', labelBn: 'গরিলা (৯ Ma)' },
              { id: 'orangutan', labelEn: 'Orangutan (14 Ma)', labelBn: 'ওরাংওটাং (১৪ Ma)' },
              { id: 'gibbon', labelEn: 'Gibbon (18 Ma)', labelBn: 'গিবন (১৮ Ma)' },
              { id: 'baboon-monkey', labelEn: 'Baboon / Macaque (25 Ma)', labelBn: 'বেবুন / বানর (২৫ Ma)' },
              { id: 'new-world-monkey', labelEn: 'Capuchin (40 Ma)', labelBn: 'ক্যাপুচিন (৪০ Ma)' },
            ].map((pill) => {
              const active = !activeFossil && selectedSpeciesId === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => handleSelectSpecies(pill.id)}
                  className="btn-transition rounded-full border px-2.5 py-1 text-[11px] font-medium"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                        }
                      : {
                          backgroundColor: 'var(--bg-raised)',
                          borderColor: 'var(--hairline)',
                          color: 'var(--ink-secondary)',
                        }
                  }
                >
                  {isBn ? pill.labelBn : pill.labelEn}
                </button>
              );
            })}
          </div>

          {/* Museum-Grade Zero-Overlap SVG Diagram */}
          <div className="overflow-x-auto rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3">
            <svg
              viewBox="0 0 1020 625"
              className="svg-unbounded w-full min-w-[820px]"
              role="img"
              aria-label="Detailed 40-million-year Primate Evolutionary Cladogram with zero overlapping labels"
            >
              {/* Subtle Vertical Geological Epoch Tint Columns */}
              {EPOCH_BANDS.map((ep) => {
                const x1 = maToX(ep.startMa);
                const x2 = maToX(ep.endMa);
                return (
                  <g key={ep.label}>
                    <rect
                      x={x1}
                      y="32"
                      width={Math.max(1, x2 - x1)}
                      height="550"
                      fill="var(--accent)"
                      opacity={ep.opacity}
                    />
                    <rect
                      x={x1}
                      y="584"
                      width={Math.max(1, x2 - x1)}
                      height="28"
                      fill="var(--bg-card)"
                      stroke="var(--hairline)"
                    />
                    <text
                      x={(x1 + x2) / 2}
                      y="602"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="500"
                      fill="var(--ink-secondary)"
                    >
                      {ep.label}
                    </text>
                  </g>
                );
              })}

              {/* Time Axis Top Header (Well-Separated Piecewise Ticks) */}
              <line x1={maToX(40)} y1="32" x2={maToX(0)} y2="32" stroke="var(--hairline-strong)" strokeWidth="1.5" />
              {[40, 30, 20, 10, 5, 0].map((tick) => {
                const tx = maToX(tick);
                return (
                  <g key={tick}>
                    <line x1={tx} y1="32" x2={tx} y2="582" stroke="var(--hairline)" strokeDasharray="3 4" />
                    <circle cx={tx} cy="32" r="2.5" fill="var(--ink-muted)" />
                    <text
                      x={tx}
                      y="20"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={tick === 0 ? 700 : 500}
                      fill={tick === 0 ? 'var(--accent-ink)' : 'var(--ink-muted)'}
                    >
                      {tick === 0 ? '0 Ma (Today)' : `${tick} Ma`}
                    </text>
                  </g>
                );
              })}

              {/* Vertical Time Scrubber Guide */}
              <line
                x1={timeScrubberX}
                y1="32"
                x2={timeScrubberX}
                y2="582"
                stroke="var(--accent)"
                strokeWidth="1.6"
                strokeDasharray="5 3"
                opacity="0.72"
              />

              {/* Branching Curved Lineages */}
              {TREE_SEGMENTS.map((seg) => {
                const progress =
                  currentMa >= seg.startMa
                    ? 0
                    : currentMa <= seg.endMa
                      ? 1
                      : (seg.startMa - currentMa) / (seg.startMa - seg.endMa);
                const touchesSelected =
                  seg.speciesIds.includes(selectedSpeciesId) ||
                  seg.speciesIds.includes('human');
                const mx = (seg.x1 + seg.x2) / 2;
                const d = `M ${seg.x1} ${seg.y1} C ${mx} ${seg.y1}, ${mx} ${seg.y2}, ${seg.x2} ${seg.y2}`;
                return (
                  <g key={seg.id}>
                    <path d={d} fill="none" stroke="var(--hairline-strong)" strokeWidth="2.4" opacity="0.32" />
                    {progress > 0 && (
                      <path
                        d={d}
                        fill="none"
                        pathLength={100}
                        strokeDasharray="100"
                        strokeDashoffset={100 * (1 - progress)}
                        stroke={touchesSelected ? 'var(--accent)' : 'var(--ink-secondary)'}
                        strokeWidth={touchesSelected ? '3.4' : '2.2'}
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              })}

              {/* Clickable Extinct Hominin Fossil Side-Branches below Human Lane (y=532 -> 560) */}
              {showFossils &&
                data.fossils.map((fos, fIdx) => {
                  const visible = currentMa <= fos.ma;
                  if (!visible) return null;
                  const sx = maToX(fos.ma);
                  const rawEx = maToX(fos.extinctMa);
                  const ex = fos.id === 'homo-erectus' ? Math.min(714, rawEx) : Math.min(728, rawEx);
                  const ty = fIdx % 2 === 0 ? 553 : 569;
                  const active = selectedFossilId === fos.id;
                  return (
                    <g
                      key={fos.id}
                      onClick={() => setSelectedFossilId(fos.id)}
                      className="cursor-pointer"
                    >
                      <path
                        d={`M ${sx} 532 Q ${sx + 8} ${ty}, ${ex} ${ty}`}
                        fill="none"
                        stroke={active ? 'var(--semantic-neg)' : 'var(--semantic-warn)'}
                        strokeWidth={active ? 2.4 : 1.7}
                      />
                      <circle
                        cx={ex}
                        cy={ty}
                        r={active ? 5.5 : 4.2}
                        fill={active ? 'var(--semantic-neg)' : 'var(--semantic-warn)'}
                        stroke="var(--bg-card)"
                        strokeWidth="1.3"
                      >
                        <title>{fos.name}</title>
                      </circle>
                      <text
                        x={ex - 8}
                        y={ty + 3}
                        textAnchor="end"
                        fontSize="8.5"
                        fontWeight={600}
                        fill={active ? 'var(--semantic-neg)' : 'var(--ink-muted)'}
                      >
                        †{fos.ma}Ma
                      </text>
                    </g>
                  );
                })}

              {/* 7 Extinct Common Ancestor Fork Nodes */}
              {data.ancestors.map((anc) => {
                const pos = ANCESTOR_POS[anc.id];
                const reached = currentMa <= anc.ma;
                const active = !activeFossil && selectedAncestorId === anc.id;
                return (
                  <g
                    key={anc.id}
                    onClick={() => handleSelectAncestor(anc.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={active ? 8.5 : 6.5}
                      fill={active ? 'var(--accent)' : reached ? 'var(--bg-card)' : 'var(--bg-raised)'}
                      stroke={active || reached ? 'var(--accent)' : 'var(--hairline-strong)'}
                      strokeWidth={active ? 2.5 : 1.8}
                    />
                    <rect
                      x={pos.x - 24}
                      y={pos.y + 11}
                      width="48"
                      height="16"
                      rx="5"
                      fill={active ? 'var(--accent)' : 'var(--bg-card)'}
                      stroke={active ? 'var(--accent)' : 'var(--hairline)'}
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 22.5}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight={600}
                      fill={active ? 'var(--on-accent)' : 'var(--ink-primary)'}
                    >
                      {anc.ma} Ma
                    </text>
                  </g>
                );
              })}

              {/* 8 Living Primate Cards on Present Axis (0 Ma) */}
              {data.species.map((sp) => {
                const y = SPECIES_Y[sp.id];
                const reached = currentMa <= 0.1;
                const isSelected = !activeFossil && sp.id === selectedSpeciesId;
                const isHuman = sp.id === 'human';
                const highlight = isSelected || isHuman;

                return (
                  <g
                    key={sp.id}
                    onClick={() => handleSelectSpecies(sp.id)}
                    className="cursor-pointer"
                    opacity={reached ? 1 : 0.45}
                  >
                    <circle
                      cx={735}
                      cy={y}
                      r={highlight ? 5.2 : 3.8}
                      fill={highlight ? 'var(--accent)' : 'var(--ink-muted)'}
                    />

                    {/* Card Container (48px tall inside >= 64px row spacing -> >= 16px clean gap) */}
                    <rect
                      x="746"
                      y={y - 24}
                      width="264"
                      height="48"
                      rx="10"
                      fill={isSelected ? 'var(--accent-soft)' : 'var(--bg-card)'}
                      stroke={highlight ? 'var(--accent)' : 'var(--hairline-strong)'}
                      strokeWidth={isSelected ? 1.9 : 1.1}
                    />

                    {/* Portrait Emblem */}
                    <rect
                      x="752"
                      y={y - 20}
                      width="40"
                      height="40"
                      rx="8"
                      fill="var(--bg-raised)"
                      stroke="var(--hairline)"
                    />
                    <g transform={`translate(752, ${y - 20})`}>
                      <PrimatePortrait speciesId={sp.id} />
                    </g>

                    {/* Clean 2-Line Typography (Zero Overlap) */}
                    <text
                      x="800"
                      y={y - 5}
                      fontSize="11"
                      fontWeight="600"
                      fill="var(--ink-primary)"
                    >
                      {sp.name}
                    </text>
                    <text
                      x="800"
                      y={y + 12}
                      fontSize="9.2"
                      fill={highlight ? 'var(--accent-ink)' : 'var(--ink-muted)'}
                    >
                      {sp.dnaPercent.toFixed(1)}% DNA · {sp.chromosomes.split(' (')[0]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Clickable Extinct Hominin Fossil Bar */}
          {showFossils && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[11px] text-[var(--ink-muted)] mr-1">
                {isBn ? 'বিলুপ্ত হোমিনিন জীবাশ্ম (†):' : 'Extinct Hominin Fossils (†):'}
              </span>
              {data.fossils.map((fos) => {
                const active = selectedFossilId === fos.id;
                return (
                  <button
                    key={fos.id}
                    type="button"
                    onClick={() => setSelectedFossilId(active ? null : fos.id)}
                    className="btn-transition rounded-full border px-2.5 py-1 text-[11px] font-medium"
                    style={
                      active
                        ? {
                            backgroundColor: 'rgba(217, 164, 65, 0.22)',
                            borderColor: 'var(--semantic-warn)',
                            color: 'var(--ink-primary)',
                          }
                        : {
                            backgroundColor: 'var(--bg-raised)',
                            borderColor: 'var(--hairline)',
                            color: 'var(--ink-secondary)',
                          }
                    }
                  >
                    † {fos.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Inspector Dashboard: Either Selected Hominin Fossil OR Live Side-by-Side Cousin Comparison */}
          {activeFossil ? (
            <div className="rounded-[12px] border border-[var(--semantic-warn)] bg-[var(--bg-raised)] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded bg-[var(--bg-card)] px-2 py-0.5 font-code text-[10px] font-medium text-[var(--semantic-warn)]">
                  {isBn ? 'বিলুপ্ত মানব-আত্মীয় জীবাশ্ম' : 'Extinct Hominin Side-Branch (†)'}
                </span>
                <span className="font-code text-xs text-[var(--ink-primary)]">
                  ~{activeFossil.ma} Ma · Brain ~{activeFossil.brainCc} cc
                </span>
              </div>
              <h4 className="font-display text-lg text-[var(--ink-primary)]">
                {activeFossil.name}
              </h4>
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                {activeFossil.significance}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* 4 Comparative Anatomical & Genomic Meters */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 space-y-1.5">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                    DNA Identity vs Human
                  </div>
                  <div className="font-display text-xl text-[var(--accent-ink)] tabular-nums">
                    {activeSpecies.dnaPercent.toFixed(1)}%
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${activeSpecies.dnaPercent}%`,
                        backgroundColor: 'var(--accent)',
                      }}
                    />
                  </div>
                </div>

                <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 space-y-1">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                    Chromosomes
                  </div>
                  <div className="text-xs font-medium text-[var(--ink-primary)]">
                    {activeSpecies.name.split(' (')[0]}: {activeSpecies.chromosomes}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {humanSpecies.chromosomes}
                  </div>
                </div>

                <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 space-y-1">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                    Tail & Locomotion
                  </div>
                  <div className="text-xs font-medium text-[var(--ink-primary)]">
                    {activeSpecies.tail}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {activeSpecies.locomotion}
                  </div>
                </div>

                <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 space-y-1.5">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                    Brain Volume (cc)
                  </div>
                  <div className="flex justify-between text-xs font-code text-[var(--ink-primary)]">
                    <span>{activeSpecies.brainCc} cc</span>
                    <span className="text-[var(--ink-muted)]">vs Human 1350 cc</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, Math.round((activeSpecies.brainCc / 1350) * 100))}%`,
                        backgroundColor: 'var(--semantic-warn)',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Ancestor Fork + Cousin Explanation Cards */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-code text-[10px] font-medium text-[var(--accent-ink)]">
                      {isBn ? 'বিলুপ্ত সাধারণ পূর্বপুরুষ' : 'Extinct Common Ancestor Node'}
                    </span>
                    <span className="font-code text-xs font-medium text-[var(--ink-primary)]">
                      ~{activeAncestor.ma} Ma
                    </span>
                  </div>
                  <h4 className="font-display text-base text-[var(--ink-primary)]">
                    {activeAncestor.name}
                  </h4>
                  <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {activeAncestor.habitatSplit}
                  </p>
                  <div className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 py-2 text-[11px] text-[var(--ink-muted)]">
                    <strong className="text-[var(--ink-primary)]">
                      {isBn ? 'কেন পূর্বপুরুষ আর জীবিত নেই: ' : 'Why this ancestor is extinct: '}
                    </strong>
                    {activeAncestor.extinctNote}
                  </div>
                </div>

                <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded bg-[var(--bg-card)] border border-[var(--hairline)] px-2 py-0.5 font-code text-[10px] font-medium text-[var(--ink-primary)]">
                      {activeSpecies.groupLabel}
                    </span>
                    <span className="font-code text-[11px] text-[var(--accent-ink)]">
                      {activeSpecies.livingHabitat}
                    </span>
                  </div>
                  <h4 className="font-display text-base text-[var(--ink-primary)]">
                    {activeSpecies.name}
                  </h4>
                  <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {activeSpecies.whyStillExists}
                  </p>
                  <div className="rounded-[8px] bg-[var(--accent-soft)] px-3 py-2 text-[11px] leading-relaxed text-[var(--accent-ink)]">
                    <strong>{isBn ? 'সহজ উপমা: ' : 'Everyday Analogy: '}</strong>
                    {activeSpecies.cousinAnalogy}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Primary English Literature References */}
          <div className="pt-3 border-t border-[var(--hairline)]">
            <CollapsibleDropdown
              compact
              label="References (Comparative Primate Genomics & Paleontology)"
              countLabel={String(data.citations.length)}
            >
              <div className="space-y-1.5">
                {data.citations.map((cit) => (
                  <div key={cit.num} className="text-[11px] leading-snug text-[var(--ink-secondary)]">
                    <span className="font-code font-medium text-[var(--accent-ink)] mr-1.5">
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
            </CollapsibleDropdown>
          </div>
        </div>
      )}
    </div>
  );
}
