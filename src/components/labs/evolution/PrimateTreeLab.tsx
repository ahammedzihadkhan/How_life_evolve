import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { getPrimateTreeData } from '../../../content/loader';
import { useLanguage } from '../../../context/LanguageContext';

type TreeMode = 'tree' | 'myth';

interface TreeBranchSegment {
  id: string;
  startMa: number;
  endMa: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  speciesIds: string[];
  ancestorId?: string;
}

const MA_TO_X = (ma: number) => 70 + ((25 - ma) / 25) * 650;

const SPECIES_Y: Record<string, number> = {
  'baboon-monkey': 85,
  gibbon: 155,
  orangutan: 225,
  gorilla: 295,
  'chimp-bonobo': 365,
  human: 435,
};

const ANCESTOR_POS: Record<string, { ma: number; x: number; y: number }> = {
  'catarrhine-25ma': { ma: 25, x: MA_TO_X(25), y: 260 },
  'hominoid-18ma': { ma: 18, x: MA_TO_X(18), y: 295 },
  'great-ape-14ma': { ma: 14, x: MA_TO_X(14), y: 330 },
  'african-ape-9ma': { ma: 9, x: MA_TO_X(9), y: 365 },
  'human-chimp-lca-6-5ma': { ma: 6.5, x: MA_TO_X(6.5), y: 400 },
};

const TREE_SEGMENTS: TreeBranchSegment[] = [
  // Old World Monkey (Baboon/Macaque) branch
  {
    id: 'seg-baboon',
    startMa: 25,
    endMa: 0,
    x1: ANCESTOR_POS['catarrhine-25ma'].x,
    y1: ANCESTOR_POS['catarrhine-25ma'].y,
    x2: MA_TO_X(0),
    y2: SPECIES_Y['baboon-monkey'],
    speciesIds: ['baboon-monkey'],
    ancestorId: 'catarrhine-25ma',
  },
  // Ape stem: 25 Ma -> 18 Ma
  {
    id: 'seg-stem-18',
    startMa: 25,
    endMa: 18,
    x1: ANCESTOR_POS['catarrhine-25ma'].x,
    y1: ANCESTOR_POS['catarrhine-25ma'].y,
    x2: ANCESTOR_POS['hominoid-18ma'].x,
    y2: ANCESTOR_POS['hominoid-18ma'].y,
    speciesIds: ['gibbon', 'orangutan', 'gorilla', 'chimp-bonobo', 'human'],
  },
  // Gibbon branch
  {
    id: 'seg-gibbon',
    startMa: 18,
    endMa: 0,
    x1: ANCESTOR_POS['hominoid-18ma'].x,
    y1: ANCESTOR_POS['hominoid-18ma'].y,
    x2: MA_TO_X(0),
    y2: SPECIES_Y.gibbon,
    speciesIds: ['gibbon'],
    ancestorId: 'hominoid-18ma',
  },
  // Great Ape stem: 18 Ma -> 14 Ma
  {
    id: 'seg-stem-14',
    startMa: 18,
    endMa: 14,
    x1: ANCESTOR_POS['hominoid-18ma'].x,
    y1: ANCESTOR_POS['hominoid-18ma'].y,
    x2: ANCESTOR_POS['great-ape-14ma'].x,
    y2: ANCESTOR_POS['great-ape-14ma'].y,
    speciesIds: ['orangutan', 'gorilla', 'chimp-bonobo', 'human'],
  },
  // Orangutan branch
  {
    id: 'seg-orangutan',
    startMa: 14,
    endMa: 0,
    x1: ANCESTOR_POS['great-ape-14ma'].x,
    y1: ANCESTOR_POS['great-ape-14ma'].y,
    x2: MA_TO_X(0),
    y2: SPECIES_Y.orangutan,
    speciesIds: ['orangutan'],
    ancestorId: 'great-ape-14ma',
  },
  // African Ape stem: 14 Ma -> 9 Ma
  {
    id: 'seg-stem-9',
    startMa: 14,
    endMa: 9,
    x1: ANCESTOR_POS['great-ape-14ma'].x,
    y1: ANCESTOR_POS['great-ape-14ma'].y,
    x2: ANCESTOR_POS['african-ape-9ma'].x,
    y2: ANCESTOR_POS['african-ape-9ma'].y,
    speciesIds: ['gorilla', 'chimp-bonobo', 'human'],
  },
  // Gorilla branch
  {
    id: 'seg-gorilla',
    startMa: 9,
    endMa: 0,
    x1: ANCESTOR_POS['african-ape-9ma'].x,
    y1: ANCESTOR_POS['african-ape-9ma'].y,
    x2: MA_TO_X(0),
    y2: SPECIES_Y.gorilla,
    speciesIds: ['gorilla'],
    ancestorId: 'african-ape-9ma',
  },
  // Human-Chimp stem: 9 Ma -> 6.5 Ma
  {
    id: 'seg-stem-6-5',
    startMa: 9,
    endMa: 6.5,
    x1: ANCESTOR_POS['african-ape-9ma'].x,
    y1: ANCESTOR_POS['african-ape-9ma'].y,
    x2: ANCESTOR_POS['human-chimp-lca-6-5ma'].x,
    y2: ANCESTOR_POS['human-chimp-lca-6-5ma'].y,
    speciesIds: ['chimp-bonobo', 'human'],
  },
  // Chimp & Bonobo branch
  {
    id: 'seg-chimp',
    startMa: 6.5,
    endMa: 0,
    x1: ANCESTOR_POS['human-chimp-lca-6-5ma'].x,
    y1: ANCESTOR_POS['human-chimp-lca-6-5ma'].y,
    x2: MA_TO_X(0),
    y2: SPECIES_Y['chimp-bonobo'],
    speciesIds: ['chimp-bonobo'],
    ancestorId: 'human-chimp-lca-6-5ma',
  },
  // Human hominin branch
  {
    id: 'seg-human',
    startMa: 6.5,
    endMa: 0,
    x1: ANCESTOR_POS['human-chimp-lca-6-5ma'].x,
    y1: ANCESTOR_POS['human-chimp-lca-6-5ma'].y,
    x2: MA_TO_X(0),
    y2: SPECIES_Y.human,
    speciesIds: ['human'],
    ancestorId: 'human-chimp-lca-6-5ma',
  },
];

function PrimateSilhouette({ speciesId, active }: { speciesId: string; active: boolean }) {
  const stroke = active ? 'var(--accent)' : 'var(--ink-secondary)';
  const fill = active ? 'var(--accent)' : 'var(--ink-primary)';

  switch (speciesId) {
    case 'baboon-monkey':
      // Quadruped baboon/macaque profile with curved upward tail & elongated muzzle
      return (
        <g transform="translate(4,5) scale(0.9)">
          <path d="M26 17 C31 12, 32 7, 29 4" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="18" cy="18" rx="8" ry="4.5" fill={fill} opacity="0.9" />
          <circle cx="9" cy="14" r="3.4" fill={fill} />
          <path d="M6 15 L3 17 L7 17 Z" fill={fill} />
          <path d="M11 21 L10 29 M14 21 L14 29 M22 21 L22 29 M25 21 L26 29" stroke={fill} strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'gibbon':
      // Tailless agile canopy brachiator with long sweeping arms
      return (
        <g transform="translate(5,4) scale(0.9)">
          <path d="M4 10 C8 4, 15 10, 18 14 C21 10, 28 4, 32 10" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="18" cy="10" r="3.2" fill={fill} />
          <ellipse cx="18" cy="18" rx="3.8" ry="5.5" fill={fill} />
          <path d="M16 23 L14 30 M20 23 L22 30" stroke={fill} strokeWidth="2.1" strokeLinecap="round" />
        </g>
      );
    case 'orangutan':
      // Broad cheek-flanged arboreal ape with long grasping limbs
      return (
        <g transform="translate(4,4) scale(0.9)">
          <circle cx="18" cy="10" r="4.6" fill={fill} opacity="0.88" />
          <circle cx="18" cy="10" r="3.1" fill={fill} />
          <ellipse cx="18" cy="19" rx="5.5" ry="6" fill={fill} />
          <path d="M13 15 L6 23 L8 28 M23 15 L30 23 L28 28 M15 24 L13 30 M21 24 L23 30" fill="none" stroke={fill} strokeWidth="2.3" strokeLinecap="round" />
        </g>
      );
    case 'gorilla':
      // Broad-shouldered knuckle-walking silverback stance
      return (
        <g transform="translate(4,5) scale(0.9)">
          <ellipse cx="19" cy="17" rx="8.5" ry="6" fill={fill} />
          <circle cx="10" cy="12" r="4" fill={fill} />
          <path d="M11 16 L7 28 M14 18 L12 28 M23 21 L22 28 M26 20 L27 28" stroke={fill} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    case 'chimp-bonobo':
      // Knuckle-walking chimpanzee with characteristic rounded ears & sloping back
      return (
        <g transform="translate(5,5) scale(0.9)">
          <circle cx="8" cy="11" r="1.7" fill={stroke} />
          <circle cx="12" cy="12" r="3.6" fill={fill} />
          <ellipse cx="19" cy="18" rx="6.5" ry="4.8" transform="rotate(-12 19 18)" fill={fill} />
          <path d="M12 15 L7 27 M22 21 L20 28 M25 21 L25 28" stroke={fill} strokeWidth="2.3" strokeLinecap="round" />
        </g>
      );
    default:
      // Upright bipedal human figure
      return (
        <g transform="translate(4,2) scale(0.92)">
          <circle cx="18" cy="8" r="3.4" fill={fill} />
          <rect x="14.5" y="13" width="7" height="10.5" rx="3" fill={fill} />
          <path d="M14.5 14.5 L11.5 22 M21.5 14.5 L24.5 22 M16 23.5 L15 33 M20 23.5 L21 33" stroke={fill} strokeWidth="2.3" strokeLinecap="round" />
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
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>('chimp-bonobo');
  const [selectedAncestorId, setSelectedAncestorId] = useState<string>('human-chimp-lca-6-5ma');

  useEffect(() => {
    if (!isPlaying || mode !== 'tree') return;
    const id = window.setInterval(() => {
      setCurrentMa((prev) => {
        if (prev <= 0) {
          setIsPlaying(false);
          return 0;
        }
        return Math.max(0, Number((prev - 0.5).toFixed(1)));
      });
    }, 110);
    return () => window.clearInterval(id);
  }, [isPlaying, mode]);

  const activeSpecies =
    data.species.find((s) => s.id === selectedSpeciesId) ?? data.species[4];
  const activeAncestor =
    data.ancestors.find((a) => a.id === selectedAncestorId) ?? data.ancestors[4];

  const handleSelectSpecies = (speciesId: string) => {
    const sp = data.species.find((s) => s.id === speciesId);
    if (!sp) return;
    setSelectedSpeciesId(sp.id);
    setSelectedAncestorId(sp.ancestorId);
  };

  const handleSelectAncestor = (ancestorId: string) => {
    setSelectedAncestorId(ancestorId);
    const matching = data.species.find((s) => s.ancestorId === ancestorId);
    if (matching) setSelectedSpeciesId(matching.id);
  };

  const replayFrom25Ma = () => {
    setMode('tree');
    setCurrentMa(25);
    setIsPlaying(true);
  };

  const timeScrubberX = MA_TO_X(currentMa);

  return (
    <div className="space-y-5">
      {/* Header + Tree vs. Ladder Myth Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-display text-xl text-[var(--ink-primary)]">
            {isBn
              ? 'প্রাইমেট বিবর্তন বৃক্ষ: যদি মানুষ শিম্পাঞ্জি থেকে আসে, তবে শিম্পাঞ্জি ও বানর এখনো বেঁচে আছে কেন?'
              : 'Primate Evolutionary Tree: Why Chimpanzees, Baboons & Monkeys Still Exist'}
          </h3>
          <p className="text-xs text-[var(--ink-secondary)]">
            {isBn
              ? 'মানুষ আজকের শিম্পাঞ্জি বা বানর থেকে আসেনি। আমরা ও তারা একই বিলুপ্ত সাধারণ পূর্বপুরুষ থেকে বিভক্ত হওয়া চাচাতো শাখা।'
              : 'Humans did not evolve from living chimpanzees or monkeys. Both grew independently on separate cousin branches from extinct shared ancestors.'}
          </p>
        </div>

        <div className="inline-flex rounded-[9px] bg-[var(--bg-raised)] p-1 border border-[var(--hairline)] text-xs">
          <button
            type="button"
            onClick={() => setMode('tree')}
            className="btn-transition rounded-[7px] px-3 py-1.5 font-medium"
            style={
              mode === 'tree'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            {isBn ? 'আসল শাখা-বৃক্ষ (Tree)' : 'Real Branching Tree'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setMode('myth');
            }}
            className="btn-transition rounded-[7px] px-3 py-1.5 font-medium"
            style={
              mode === 'myth'
                ? { backgroundColor: 'var(--semantic-neg)', color: '#ffffff' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            {isBn ? 'ভুল "সিঁড়ি" ধারণা' : 'Wrong "Ladder" Myth'}
          </button>
        </div>
      </div>

      {/* Mode A: Wrong Ladder Myth Explainer */}
      {mode === 'myth' ? (
        <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--semantic-neg)]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {isBn
                ? 'এই ছবিটি বৈজ্ঞানিকভাবে ভুল (মানুষ কোনো সরল সিঁড়ির ধাপ বেয়ে বর্তমান বানর বা শিম্পাঞ্জি থেকে আসেনি):'
                : 'Why the cartoon "Monkey -> Chimp -> Human" straight ladder causes confusion:'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <svg viewBox="0 0 820 150" className="w-full min-w-[600px]" role="img" aria-label="Wrong linear ladder diagram compared with branching tree">
              <rect x="20" y="34" width="175" height="62" rx="10" fill="var(--bg-card)" stroke="var(--hairline-strong)" />
              <text x="107" y="61" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink-primary)">Baboon / Monkey</text>
              <text x="107" y="80" textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Living species (0 Ma)</text>

              <line x1="195" y1="65" x2="295" y2="65" stroke="var(--semantic-neg)" strokeWidth="2.5" strokeDasharray="5 4" />

              <rect x="295" y="34" width="185" height="62" rx="10" fill="var(--bg-card)" stroke="var(--hairline-strong)" />
              <text x="387" y="61" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink-primary)">Chimpanzee</text>
              <text x="387" y="80" textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Living cousin (0 Ma)</text>

              <line x1="480" y1="65" x2="585" y2="65" stroke="var(--semantic-neg)" strokeWidth="2.5" strokeDasharray="5 4" />

              <rect x="585" y="34" width="175" height="62" rx="10" fill="var(--bg-card)" stroke="var(--hairline-strong)" />
              <text x="672" y="61" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink-primary)">Human</text>
              <text x="672" y="80" textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Living species (0 Ma)</text>

              {/* Clear red cross marks over false linear arrows */}
              <g stroke="var(--semantic-neg)" strokeWidth="3" strokeLinecap="round">
                <line x1="236" y1="53" x2="256" y2="77" />
                <line x1="256" y1="53" x2="236" y2="77" />
                <line x1="523" y1="53" x2="543" y2="77" />
                <line x1="543" y1="53" x2="523" y2="77" />
              </g>
              <text x="410" y="130" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--semantic-neg)">
                {isBn
                  ? 'ভুল: আজকের জীবিত প্রজাতি একে অপরের পূর্বপুরুষ নয়। তারা সময়ের একই বর্তমান প্রান্তে (০ Ma) দাঁড়িয়ে আছে।'
                  : 'FALSE: Living cousins cannot be each other ancestors. All three sit at Today (0 Ma) on separate branches.'}
              </text>
            </svg>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={replayFrom25Ma}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>{isBn ? 'আসল বিবর্তন-বৃক্ষ চালিয়ে দেখো' : 'Animate the Real Branching Tree'}</span>
            </button>
          </div>
        </div>
      ) : (
        /* Mode B: Interactive Zero-Overlap Primate Evolutionary Tree */
        <div className="space-y-4">
          {/* Geological Time Scrubber Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (currentMa <= 0 && !isPlaying) setCurrentMa(25);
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
                      ? '২৫ Ma থেকে চালাও'
                      : 'Animate 25 Ma -> Today'}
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
            </div>

            <div className="flex flex-1 min-w-[210px] max-w-md items-center gap-2.5 text-xs">
              <span className="font-code text-[11px] text-[var(--ink-muted)] shrink-0">25 Ma</span>
              <input
                type="range"
                min={0}
                max={25}
                step={0.5}
                value={25 - currentMa}
                onChange={(e) => {
                  setIsPlaying(false);
                  setCurrentMa(Number((25 - Number(e.target.value)).toFixed(1)));
                }}
                aria-label="Geological timeline scrubber from 25 million years ago to Today"
                className="w-full"
              />
              <span className="font-code text-[11px] font-medium text-[var(--accent-ink)] shrink-0">
                {currentMa === 0 ? '0 Ma (Today)' : `${currentMa.toFixed(1)} Ma`}
              </span>
            </div>
          </div>

          {/* Quick Cousin Compare Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[11px] text-[var(--ink-muted)] mr-1">
              {isBn ? 'তুলনা করো:' : 'Compare Cousins:'}
            </span>
            {[
              { id: 'chimp-bonobo', en: 'Human vs Chimpanzee (6.5 Ma)', bn: 'মানুষ বনাম শিম্পাঞ্জি (৬.৫ Ma)' },
              { id: 'gorilla', en: 'Human vs Gorilla (9 Ma)', bn: 'মানুষ বনাম গরিলা (৯ Ma)' },
              { id: 'orangutan', en: 'Human vs Orangutan (14 Ma)', bn: 'মানুষ বনাম ওরাংওটাং (১৪ Ma)' },
              { id: 'gibbon', en: 'Human vs Gibbon (18 Ma)', bn: 'মানুষ বনাম গিবন (১৮ Ma)' },
              { id: 'baboon-monkey', en: 'Human vs Baboon/Monkey (25 Ma)', bn: 'মানুষ বনাম বেবুন/বানর (২৫ Ma)' },
            ].map((pill) => {
              const active = selectedSpeciesId === pill.id;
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
                  {isBn ? pill.bn : pill.en}
                </button>
              );
            })}
          </div>

          {/* Strict Zero-Overlap SVG Cladogram */}
          <div className="overflow-x-auto rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3">
            <svg
              viewBox="0 0 960 490"
              className="w-full min-w-[760px]"
              role="img"
              aria-label="Realistic Primate Evolutionary Tree showing extinct common ancestors splitting into living cousin branches"
            >
              {/* Geological Time Axis Top Header */}
              <line x1={MA_TO_X(25)} y1="32" x2={MA_TO_X(0)} y2="32" stroke="var(--hairline-strong)" strokeWidth="1.5" />
              {[25, 20, 15, 10, 5, 0].map((tick) => {
                const tx = MA_TO_X(tick);
                return (
                  <g key={tick}>
                    <line x1={tx} y1="32" x2={tx} y2="466" stroke="var(--hairline)" strokeDasharray="3 4" />
                    <circle cx={tx} cy="32" r="2.5" fill="var(--ink-muted)" />
                    <text
                      x={tx}
                      y="20"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={tick === 0 ? 600 : 400}
                      fill={tick === 0 ? 'var(--accent-ink)' : 'var(--ink-muted)'}
                    >
                      {tick === 0 ? '0 Ma (Today)' : `${tick} Ma`}
                    </text>
                  </g>
                );
              })}

              {/* Vertical Current Time Marker Sweep */}
              <line
                x1={timeScrubberX}
                y1="32"
                x2={timeScrubberX}
                y2="466"
                stroke="var(--accent)"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                opacity="0.7"
              />

              {/* Subtle Horizontal Lane Guides (y spaced 70px apart -> zero overlap) */}
              {data.species.map((sp) => {
                const y = SPECIES_Y[sp.id];
                const isSelected = sp.id === selectedSpeciesId || sp.id === 'human';
                return (
                  <line
                    key={`guide-${sp.id}`}
                    x1={MA_TO_X(sp.divergedMa)}
                    y1={y}
                    x2={720}
                    y2={y}
                    stroke={isSelected ? 'var(--accent)' : 'var(--hairline)'}
                    strokeWidth="1"
                    opacity={isSelected ? 0.2 : 0.35}
                  />
                );
              })}

              {/* Branching Bezier Cladogram Segments */}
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
                    {/* Faint blueprint track */}
                    <path
                      d={d}
                      fill="none"
                      stroke="var(--hairline-strong)"
                      strokeWidth="2.5"
                      opacity="0.35"
                    />
                    {/* Animated live growing evolutionary lineage */}
                    {progress > 0 && (
                      <path
                        d={d}
                        fill="none"
                        pathLength={100}
                        strokeDasharray="100"
                        strokeDashoffset={100 * (1 - progress)}
                        stroke={touchesSelected ? 'var(--accent)' : 'var(--ink-secondary)'}
                        strokeWidth={touchesSelected ? '3.5' : '2.2'}
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              })}

              {/* Key Fossil Signposts Along Hominin Branch (Tooltips only -> zero clutter) */}
              {[
                { ma: 4.4, label: '4.4 Ma · Ardipithecus ramidus (early bipedal pelvis + grasping toe)' },
                { ma: 3.2, label: '3.2 Ma · Australopithecus afarensis ("Lucy", upright walker)' },
                { ma: 1.9, label: '1.9 Ma · Homo erectus (expanded brain & endurance walking)' },
              ].map((fos) =>
                currentMa <= fos.ma ? (
                  <g key={fos.ma}>
                    <circle
                      cx={MA_TO_X(fos.ma)}
                      cy={SPECIES_Y.human - 2}
                      r="4"
                      fill="var(--semantic-warn)"
                      stroke="var(--bg-card)"
                      strokeWidth="1.5"
                    >
                      <title>{fos.label}</title>
                    </circle>
                  </g>
                ) : null
              )}

              {/* Extinct Common Ancestor Divergence Nodes */}
              {data.ancestors.map((anc) => {
                const pos = ANCESTOR_POS[anc.id];
                const reached = currentMa <= anc.ma;
                const active = selectedAncestorId === anc.id;
                return (
                  <g
                    key={anc.id}
                    onClick={() => handleSelectAncestor(anc.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={active ? 9 : 7}
                      fill={active ? 'var(--accent)' : reached ? 'var(--bg-card)' : 'var(--bg-raised)'}
                      stroke={active || reached ? 'var(--accent)' : 'var(--hairline-strong)'}
                      strokeWidth={active ? 2.5 : 2}
                    />
                    <rect
                      x={pos.x - 24}
                      y={pos.y + 12}
                      width="48"
                      height="17"
                      rx="5"
                      fill={active ? 'var(--accent)' : 'var(--bg-card)'}
                      stroke={active ? 'var(--accent)' : 'var(--hairline)'}
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 24}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight={600}
                      fill={active ? 'var(--on-accent)' : 'var(--ink-primary)'}
                    >
                      {anc.ma} Ma
                    </text>
                  </g>
                );
              })}

              {/* 6 Living Species Cards at Present Column (x = 732..954, 70px vertical spacing) */}
              {data.species.map((sp) => {
                const y = SPECIES_Y[sp.id];
                const reached = currentMa <= 0.1;
                const isSelected = sp.id === selectedSpeciesId;
                const isHuman = sp.id === 'human';
                const highlight = isSelected || isHuman;
                const shortDna = sp.dnaSimilarity.replace(' DNA shared with humans', ' shared').replace('মানুষের সাথে ', '');

                return (
                  <g
                    key={sp.id}
                    onClick={() => handleSelectSpecies(sp.id)}
                    className="cursor-pointer"
                    opacity={reached ? 1 : 0.48}
                  >
                    {/* Endpoint Dot at 0 Ma */}
                    <circle
                      cx={720}
                      cy={y}
                      r={highlight ? 5.5 : 4}
                      fill={highlight ? 'var(--accent)' : 'var(--ink-muted)'}
                    />

                    {/* Outer Pill Container (Strict 50px height inside 70px pitch -> 20px clear margin) */}
                    <rect
                      x="730"
                      y={y - 24}
                      width="224"
                      height="48"
                      rx="10"
                      fill={isSelected ? 'var(--accent-soft)' : 'var(--bg-card)'}
                      stroke={isSelected ? 'var(--accent)' : isHuman ? 'var(--accent)' : 'var(--hairline-strong)'}
                      strokeWidth={isSelected ? 1.8 : 1.1}
                    />

                    {/* Framed Realistic Silhouette Badge */}
                    <rect
                      x="736"
                      y={y - 18}
                      width="36"
                      height="36"
                      rx="8"
                      fill="var(--bg-raised)"
                      stroke="var(--hairline)"
                    />
                    <g transform={`translate(736, ${y - 18})`}>
                      <PrimateSilhouette speciesId={sp.id} active={highlight} />
                    </g>

                    {/* Crisp Non-Overlapping 2-Line Species Label */}
                    <text
                      x="780"
                      y={y - 4}
                      fontSize="11.5"
                      fontWeight="600"
                      fill="var(--ink-primary)"
                    >
                      {sp.name}
                    </text>
                    <text
                      x="780"
                      y={y + 12}
                      fontSize="9.5"
                      fill={highlight ? 'var(--accent-ink)' : 'var(--ink-muted)'}
                    >
                      {shortDna}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Inspector Details Card (Zero Overlap, Explains Both Living Cousins & Extinct Node) */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-code text-[10px] font-medium text-[var(--accent-ink)]">
                  {isBn ? 'বিলুপ্ত সাধারণ পূর্বপুরুষ নোড' : 'Extinct Common Ancestor Node'}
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
                  {isBn ? 'গুরুত্বপূর্ণ তথ্য: ' : 'Why this ancestor is not alive today: '}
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
                  {activeSpecies.dnaSimilarity}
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

          {/* Primary English Literature References */}
          <div className="pt-3 border-t border-[var(--hairline)] space-y-1">
            <div className="text-[10px] font-medium uppercase tracking-wide text-[var(--ink-muted)]">
              References (Comparative Primate Genomics & Paleontology)
            </div>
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
        </div>
      )}
    </div>
  );
}
