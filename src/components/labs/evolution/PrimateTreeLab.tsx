import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Box,
  ChevronDown,
  Dna,
  ExternalLink,
  GitBranch,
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

type TreeMode = 'tree' | 'myth' | 'chr2';
type HudTab = 'alive' | 'ancestor' | 'analogy';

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
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>('chimp');
  const [selectedAncestorId, setSelectedAncestorId] = useState<string>('human-chimp-lca-6-5ma');
  const [selectedFossilId, setSelectedFossilId] = useState<string | null>(null);

  // 3D Camera & Animation Controls
  const [view3d, setView3d] = useState<boolean>(true);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 9, ry: -6 });
  const [isDraggingTilt, setIsDraggingTilt] = useState<boolean>(false);
  const [flowParticles, setFlowParticles] = useState<boolean>(true);

  // Floating On-Canvas HUD Popup + Modals
  const [hudOpen, setHudOpen] = useState<boolean>(true);
  const [hudTab, setHudTab] = useState<HudTab>('alive');
  const [refsPopupOpen, setRefsPopupOpen] = useState<boolean>(false);
  const [isWindowModal, setIsWindowModal] = useState<boolean>(false);

  const refsWrapRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);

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

  const handleSelectSpecies = (speciesId: string) => {
    const sp = data.species.find((s) => s.id === speciesId);
    if (!sp) return;
    setSelectedFossilId(null);
    setSelectedSpeciesId(sp.id);
    setSelectedAncestorId(sp.ancestorId);
    setHudOpen(true);
  };

  const handleSelectAncestor = (ancestorId: string) => {
    setSelectedFossilId(null);
    setSelectedAncestorId(ancestorId);
    const matching = data.species.find((s) => s.ancestorId === ancestorId);
    if (matching) setSelectedSpeciesId(matching.id);
    setHudTab('ancestor');
    setHudOpen(true);
  };

  const handleSelectFossil = (fossilId: string) => {
    setSelectedFossilId(fossilId);
    setHudOpen(true);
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
  const selectValue = activeFossil ? `fossil:${activeFossil.id}` : `species:${selectedSpeciesId}`;
  const shadowOffsetX = view3d ? Number((8 - tilt.ry * 0.6).toFixed(1)) : 4;
  const shadowOffsetY = view3d ? Number((12 + tilt.rx * 0.5).toFixed(1)) : 6;

  const renderSimulationSurface = (inModal: boolean) => (
    <div className="space-y-2.5">
      {/* Row 1: Single-Line Heading + Mode Tabs & Popups */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm sm:text-base font-medium text-[var(--ink-primary)]">
          {isBn
            ? 'মানুষের পাশাপাশি শিম্পাঞ্জি, বেবুন ও বানর এখনো বেঁচে আছে কেন'
            : 'Why chimpanzees, baboons, and monkeys still exist alongside humans'}
        </h3>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-[8px] bg-[var(--bg-raised)] p-0.5 border border-[var(--hairline)] text-[11px] gap-0.5">
            <button
              type="button"
              onClick={() => setMode('tree')}
              className="btn-transition inline-flex items-center gap-1 rounded-[6px] px-2 py-1 font-medium"
              style={
                mode === 'tree'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : { color: 'var(--ink-secondary)' }
              }
            >
              <GitBranch className="h-3 w-3" />
              <span>{isBn ? '৩ডি বৃক্ষ' : '3D Tree'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setMode('chr2');
              }}
              className="btn-transition inline-flex items-center gap-1 rounded-[6px] px-2 py-1 font-medium"
              style={
                mode === 'chr2'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : { color: 'var(--ink-secondary)' }
              }
            >
              <Dna className="h-3 w-3" />
              <span>{isBn ? 'ক্রোমোজোম ২' : 'Chr 2'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setMode('myth');
              }}
              className="btn-transition inline-flex items-center gap-1 rounded-[6px] px-2 py-1 font-medium"
              style={
                mode === 'myth'
                  ? { backgroundColor: 'var(--semantic-neg)', color: '#ffffff' }
                  : { color: 'var(--ink-secondary)' }
              }
            >
              <AlertTriangle className="h-3 w-3" />
              <span>{isBn ? 'ভুল মিথ' : 'Myth'}</span>
            </button>
          </div>

          {/* Floating References Popup */}
          <div ref={refsWrapRef} className="relative">
            <button
              type="button"
              onClick={() => setRefsPopupOpen((o) => !o)}
              aria-expanded={refsPopupOpen}
              className="btn-transition inline-flex h-7 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <BookOpen className="h-3 w-3 text-[var(--accent)]" />
              <span>
                {isBn ? 'সূত্র' : 'Refs'} ({data.citations.length})
              </span>
            </button>

            {refsPopupOpen && (
              <div
                className="surface-card fixed inset-x-3 top-16 z-50 rounded-[12px] p-3 space-y-2 sm:absolute sm:inset-x-auto sm:right-0 sm:top-9 sm:w-96"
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
            className="btn-transition inline-flex h-7 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            {inModal ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            <span className="hidden sm:inline">
              {inModal ? (isBn ? 'ছোট করো' : 'Close') : isBn ? 'পপআপ' : 'Popup'}
            </span>
          </button>
        </div>
      </div>

      {/* MODE: WRONG LADDER MYTH (High-Contrast 3D Specimen Stage) */}
      {mode === 'myth' && (
        <div className="rounded-[14px] border border-teal-500/25 bg-[#071117] p-4 space-y-3 text-slate-100">
          <svg
            viewBox="0 0 820 160"
            className="svg-unbounded w-full h-auto max-h-[240px]"
            role="img"
            aria-label="False linear ladder diagram struck out"
          >
            <defs>
              <linearGradient id="myth-card-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#122631" />
                <stop offset="100%" stopColor="#09141a" />
              </linearGradient>
            </defs>
            <rect x="20" y="24" width="180" height="64" rx="12" fill="url(#myth-card-grad)" stroke="rgba(148,163,184,0.35)" strokeWidth="1.4" />
            <text x="110" y="51" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#f8fafc">Baboon / Monkey</text>
            <text x="110" y="72" textAnchor="middle" fontSize="11" fill="#94a3b8">Living cousin (0 Ma)</text>

            <line x1="200" y1="56" x2="310" y2="56" stroke="#fb7185" strokeWidth="3" strokeDasharray="6 4" />

            <rect x="310" y="24" width="190" height="64" rx="12" fill="url(#myth-card-grad)" stroke="rgba(148,163,184,0.35)" strokeWidth="1.4" />
            <text x="405" y="51" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#f8fafc">Chimpanzee & Bonobo</text>
            <text x="405" y="72" textAnchor="middle" fontSize="11" fill="#94a3b8">Living cousins (0 Ma)</text>

            <line x1="500" y1="56" x2="610" y2="56" stroke="#fb7185" strokeWidth="3" strokeDasharray="6 4" />

            <rect x="610" y="24" width="180" height="64" rx="12" fill="url(#myth-card-grad)" stroke="#2dd4bf" strokeWidth="1.6" />
            <text x="700" y="51" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#f8fafc">Human (0 Ma)</text>
            <text x="700" y="72" textAnchor="middle" fontSize="11" fill="#5eead4">Sole living hominin</text>

            <g stroke="#fb7185" strokeWidth="3.5" strokeLinecap="round">
              <line x1="244" y1="42" x2="266" y2="70" />
              <line x1="266" y1="42" x2="244" y2="70" />
              <line x1="544" y1="42" x2="566" y2="70" />
              <line x1="566" y1="42" x2="544" y2="70" />
            </g>

            <text x="410" y="130" textAnchor="middle" fontSize="13" fontWeight="600" fill="#fda4af">
              {isBn
                ? 'আজকের জীবিত বানর বা শিম্পাঞ্জি কখনোই আমাদের পূর্বপুরুষ ছিল না, তারা আমাদের সমসাময়িক চাচাতো শাখা।'
                : 'Living monkeys and chimps are our cousins today, never rungs on an ancestral ladder.'}
            </text>
          </svg>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={replayFrom40Ma}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>{isBn ? '৪০ Ma থেকে ৩ডি বৃক্ষ চালাও' : 'Animate 3D 40 Ma Tree'}</span>
            </button>
          </div>
        </div>
      )}

      {/* MODE: CHROMOSOME 2 FUSION (High-Contrast 3D Specimen Stage) */}
      {mode === 'chr2' && (
        <div className="rounded-[14px] border border-teal-500/25 bg-[#071117] p-4 space-y-2.5 text-slate-100">
          <h4 className="font-display text-sm sm:text-base font-medium text-white">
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

            <text x="16" y="24" fontSize="12.5" fontWeight="700" fill="#e2e8f0">
              Ancestral Great Ape / Living Chimp & Gorilla (24 pairs)
            </text>

            <rect x="16" y="38" width="290" height="32" rx="14" fill="url(#chr-tube-3d)" stroke="#2dd4bf" strokeWidth="2" />
            <rect x="16" y="38" width="22" height="32" rx="9" fill="#f59e0b" opacity="0.9" />
            <circle cx="110" cy="54" r="8.5" fill="#14b8a6" />
            <rect x="284" y="38" width="22" height="32" rx="9" fill="#fb7185" opacity="0.9" />
            <text x="160" y="58" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#f8fafc">Ancestral Chr 2A (Active Centromere)</text>

            <text x="326" y="59" textAnchor="middle" fontSize="16" fontWeight="700" fill="#5eead4">+</text>

            <rect x="346" y="38" width="310" height="32" rx="14" fill="url(#chr-tube-3d)" stroke="#2dd4bf" strokeWidth="2" />
            <rect x="346" y="38" width="22" height="32" rx="9" fill="#fb7185" opacity="0.9" />
            <circle cx="516" cy="54" r="8.5" fill="#64748b" />
            <rect x="634" y="38" width="22" height="32" rx="9" fill="#f59e0b" opacity="0.9" />
            <text x="500" y="58" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#f8fafc">Ancestral Chr 2B (2nd Centromere)</text>

            <line x1="326" y1="78" x2="326" y2="108" stroke="#2dd4bf" strokeWidth="2.5" />
            <polygon points="320,102 332,102 326,112" fill="#2dd4bf" />
            <text x="344" y="99" fontSize="11.5" fontWeight="600" fill="#5eead4">
              Head-to-head telomere weld inside hominin ancestor (Band 2q13)
            </text>

            <text x="16" y="130" fontSize="12.5" fontWeight="700" fill="#e2e8f0">
              Modern Human Chromosome 2 (23 pairs)
            </text>
            <rect x="16" y="140" width="640" height="34" rx="15" fill="url(#chr-tube-3d)" stroke="#2dd4bf" strokeWidth="2.4" />
            <rect x="16" y="140" width="22" height="34" rx="9" fill="#f59e0b" opacity="0.9" />
            <circle cx="132" cy="157" r="9" fill="#14b8a6" />
            <rect x="318" y="140" width="38" height="34" fill="#fb7185" opacity="0.9" />
            <circle cx="516" cy="157" r="8.5" fill="#0f172a" stroke="#94a3b8" strokeDasharray="2 2" strokeWidth="1.6" />
            <rect x="634" y="140" width="22" height="34" rx="9" fill="#f59e0b" opacity="0.9" />

            <text x="337" y="161" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">WELD</text>
            <text x="337" y="192" textAnchor="middle" fontSize="11" fontWeight="600" fill="#fda4af">
              Inverted TTAGGG and CCCTAA repeats at 2q13
            </text>
            <text x="516" y="192" textAnchor="middle" fontSize="11" fill="#94a3b8">
              Cryptic centromere remnant (2q21)
            </text>
          </svg>

          <details className="rounded-[8px] border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs">
            <summary className="cursor-pointer select-none font-medium text-teal-300">
              {isBn
                ? '১৯৯১ সালের ডিএনএ সিকোয়েন্সিং কীভাবে এই জোড়া লাগার প্রমাণ দেয়'
                : 'How 1991 DNA sequencing proved the 2q13 fusion'}
            </summary>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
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
          {/* Row 2: Compact 1-Line Toolbar with 3D View, Flow Particles, Animate 40 Ma, and Dropdown */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (currentMa <= 0 && !isPlaying) setCurrentMa(40);
                  setIsPlaying((p) => !p);
                }}
                className="btn-transition inline-flex h-7 items-center gap-1 rounded-[7px] px-2.5 text-[11px] font-medium"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>
                  {isPlaying ? (isBn ? 'থামাও' : 'Pause') : isBn ? '৪০ Ma চালাও' : 'Animate 40 Ma'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentMa(0);
                }}
                className="btn-transition inline-flex h-7 items-center gap-1 rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2 text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>0 Ma</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setView3d((v) => !v);
                  setTilt({ rx: 9, ry: -6 });
                }}
                className="btn-transition inline-flex h-7 items-center gap-1 rounded-[7px] border px-2 text-[11px] font-medium"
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
                <Box className="h-3 w-3" />
                <span>{view3d ? '3D' : '2D'}</span>
              </button>

              <button
                type="button"
                onClick={() => setFlowParticles((f) => !f)}
                className="btn-transition inline-flex h-7 items-center gap-1 rounded-[7px] border px-2 text-[11px] font-medium"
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
                <Sparkle className="h-3 w-3" />
                <span>{isBn ? 'প্রবাহ' : 'Flow'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowFossils((f) => !f)}
                className="btn-transition inline-flex h-7 items-center gap-1 rounded-[7px] border px-2 text-[11px] font-medium"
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
                <Layers className="h-3 w-3" />
                <span>{isBn ? 'জীবাশ্ম (†)' : 'Fossils (†)'}</span>
              </button>
            </div>

            <div className="flex flex-1 min-w-[130px] max-w-[210px] items-center gap-2 text-[11px]">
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

            <select
              aria-label={isBn ? 'প্রজাতি বা জীবাশ্ম বাছাই করো' : 'Select lineage or hominin fossil'}
              value={selectValue}
              onChange={(e) => {
                const v = e.target.value;
                if (v.startsWith('fossil:')) {
                  handleSelectFossil(v.slice(7));
                } else if (v.startsWith('species:')) {
                  handleSelectSpecies(v.slice(8));
                }
              }}
              className="h-8 w-full sm:h-7 sm:w-auto sm:max-w-[215px] rounded-[7px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] px-2 text-[11px] font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
            >
              <optgroup label={isBn ? 'জীবিত প্রাইমেট শাখা' : 'Living Primate Lineages'}>
                {data.species.map((sp) => (
                  <option key={sp.id} value={`species:${sp.id}`}>
                    {sp.name} ({sp.divergedMa === 0 ? '0 Ma' : `${sp.divergedMa} Ma`})
                  </option>
                ))}
              </optgroup>
              <optgroup label={isBn ? 'বিলুপ্ত হোমিনিন জীবাশ্ম (†)' : 'Extinct Hominin Fossils (†)'}>
                {data.fossils.map((fos) => (
                  <option key={fos.id} value={`fossil:${fos.id}`}>
                    † {fos.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Row 3: 100% Full-Width 3D Perspective Viewport + On-Canvas Glass HUD Popup */}
          <div
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerLeave={handleStagePointerUp}
            className={`relative overflow-hidden rounded-[14px] border border-teal-500/25 p-2 sm:p-3 ${
              view3d ? (isDraggingTilt ? 'cursor-grabbing' : 'cursor-grab') : ''
            }`}
            style={{
              background:
                'radial-gradient(820px circle at 58% 44%, rgba(20, 184, 166, 0.16), rgba(7, 17, 23, 0.98) 70%), #071117',
              perspective: '1250px',
            }}
          >
            {/* Subtle 3D Camera Drag Hint Pill (Bottom-Left) */}
            {view3d && (
              <div
                data-hud-overlay=""
                className="pointer-events-auto absolute left-3 bottom-3 z-10 hidden sm:inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/45 px-2.5 py-1 text-[10px] text-slate-300 backdrop-blur-sm"
              >
                <span>{isBn ? '৩ডি কোণ ঘুরাতে টেনে ধরুন' : 'Drag canvas to tilt 3D angle'}</span>
                {(Math.abs(tilt.rx - 9) > 1 || Math.abs(tilt.ry + 6) > 1) && (
                  <button
                    type="button"
                    onClick={() => setTilt({ rx: 9, ry: -6 })}
                    className="font-medium text-teal-300 hover:underline"
                  >
                    {isBn ? 'রিসেট' : 'Reset'}
                  </button>
                )}
              </div>
            )}

            {/* Floating On-Canvas 3D Glass HUD Popup (Zero Downward Scrolling Required) */}
            {hudOpen ? (
              <div
                data-hud-overlay=""
                className="relative mb-2.5 md:mb-0 md:absolute md:left-3.5 md:top-3.5 z-20 w-full md:w-[332px] rounded-[13px] border border-teal-400/30 bg-[#07141c]/90 p-3 text-slate-100 backdrop-blur-md space-y-2"
                style={{ boxShadow: '0 18px 42px -12px rgba(0, 0, 0, 0.72)' }}
              >
                {activeFossil ? (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-amber-400/15 px-2 py-0.5 font-code text-[10px] font-medium text-amber-300">
                        {isBn ? 'বিলুপ্ত জীবাশ্ম (†)' : 'Extinct Hominin (†)'} · ~{activeFossil.ma} Ma
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedFossilId(null)}
                          className="rounded border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[10px] text-slate-200 hover:bg-white/[0.12]"
                        >
                          {isBn ? 'জীবিত শাখা' : 'Living Cousins'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setHudOpen(false)}
                          aria-label={isBn ? 'হুড ছোট করো' : 'Minimize popup'}
                          className="rounded p-1 text-slate-400 hover:text-white"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="font-display text-sm sm:text-base font-semibold text-white">
                      {activeFossil.name}
                    </div>
                    <div className="font-code text-[11px] text-amber-300">
                      Brain ~{activeFossil.brainCc} cc (Human 1350 cc)
                    </div>
                    <p className="max-h-24 overflow-y-auto text-[11.5px] leading-relaxed text-slate-200 pr-1">
                      {activeFossil.significance}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] border border-white/15 bg-[#0e222d]">
                        <svg viewBox="0 0 38 38" className="h-8 w-8" aria-hidden="true">
                          <PrimatePortrait speciesId={activeSpecies.id} />
                        </svg>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="truncate font-display text-sm font-semibold text-white">
                            {activeSpecies.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => setHudOpen(false)}
                            aria-label={isBn ? 'প্যানেল ভাঁজ করো' : 'Minimize popup'}
                            className="shrink-0 rounded p-0.5 text-slate-400 hover:text-white"
                          >
                            <ChevronDown className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="truncate text-[10.5px] text-teal-300/90">
                          {activeSpecies.groupLabel} ·{' '}
                          {activeSpecies.divergedMa === 0 ? '0 Ma' : `~${activeSpecies.divergedMa} Ma`}
                        </div>
                      </div>
                    </div>

                    {/* 4 Compact Metric Chips */}
                    <div className="grid grid-cols-2 min-[380px]:grid-cols-4 gap-1 text-center">
                      <div className="rounded-[7px] border border-white/10 bg-white/[0.05] px-1 py-1">
                        <div className="text-[9px] text-slate-400">DNA</div>
                        <div className="font-code text-[11px] font-semibold text-teal-300 tabular-nums">
                          {activeSpecies.dnaPercent.toFixed(1)}%
                        </div>
                      </div>
                      <div className="rounded-[7px] border border-white/10 bg-white/[0.05] px-1 py-1">
                        <div className="text-[9px] text-slate-400">Chr</div>
                        <div className="truncate font-code text-[11px] font-semibold text-white">
                          {activeSpecies.chromosomes.split(' pairs')[0]}p
                        </div>
                      </div>
                      <div className="rounded-[7px] border border-white/10 bg-white/[0.05] px-1 py-1">
                        <div className="text-[9px] text-slate-400">Brain</div>
                        <div className="font-code text-[11px] font-semibold text-amber-300">
                          {activeSpecies.brainCc}cc
                        </div>
                      </div>
                      <div className="rounded-[7px] border border-white/10 bg-white/[0.05] px-1 py-1">
                        <div className="text-[9px] text-slate-400">Tail</div>
                        <div className="truncate text-[10.5px] font-medium text-slate-200">
                          {activeSpecies.tail.toLowerCase().includes('no') ? 'None' : 'Yes'}
                        </div>
                      </div>
                    </div>

                    {/* 3 Compact Tabs inside HUD */}
                    <div className="flex gap-1 rounded-[8px] bg-black/35 p-0.5 text-[10.5px]">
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
                              ? { backgroundColor: '#14b8a6', color: '#042f2e' }
                              : { color: '#cbd5e1' }
                          }
                        >
                          {isBn ? t.bn : t.en}
                        </button>
                      ))}
                    </div>

                    <div className="max-h-24 overflow-y-auto pr-1 text-[11.5px] leading-relaxed text-slate-200">
                      {hudTab === 'alive' && <p>{activeSpecies.whyStillExists}</p>}
                      {hudTab === 'ancestor' && (
                        <div className="space-y-1">
                          <div className="font-medium text-teal-300">{activeAncestor.name}</div>
                          <p>{activeAncestor.habitatSplit}</p>
                        </div>
                      )}
                      {hudTab === 'analogy' && (
                        <div className="space-y-1">
                          <div className="font-code text-[10px] text-teal-300">
                            {activeSpecies.livingHabitat}
                          </div>
                          <p>{activeSpecies.cousinAnalogy}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                data-hud-overlay=""
                type="button"
                onClick={() => setHudOpen(true)}
                className="mb-2 md:mb-0 md:absolute md:left-3.5 md:top-3.5 z-20 inline-flex items-center gap-2 rounded-full border border-teal-400/35 bg-[#07141c]/90 px-3 py-1.5 text-xs font-medium text-teal-200 backdrop-blur-md hover:border-teal-300"
              >
                <span>
                  {activeFossil
                    ? `† ${activeFossil.name}`
                    : `${activeSpecies.name.split(' (')[0]} · ${activeSpecies.dnaPercent.toFixed(1)}% DNA`}
                </span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            )}

            {/* 3D Transformed Tree Stage */}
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
                viewBox="0 0 980 550"
                className={`svg-unbounded w-full h-auto select-none ${
                  inModal ? 'max-h-[75vh]' : 'min-h-[420px] max-h-[545px]'
                }`}
                role="img"
                aria-label="3D Animated 40-million-year Primate Evolutionary Tree"
              >
                <defs>
                  <radialGradient id="sphere-accent" cx="32%" cy="28%" r="70%">
                    <stop offset="0%" stopColor="#99f6e4" />
                    <stop offset="45%" stopColor="#14b8a6" />
                    <stop offset="100%" stopColor="#0f4c49" />
                  </radialGradient>
                  <radialGradient id="sphere-idle" cx="32%" cy="28%" r="70%">
                    <stop offset="0%" stopColor="#cbd5e1" />
                    <stop offset="50%" stopColor="#475569" />
                    <stop offset="100%" stopColor="#1e293b" />
                  </radialGradient>
                  <radialGradient id="sphere-fossil" cx="32%" cy="28%" r="70%">
                    <stop offset="0%" stopColor="#fde68a" />
                    <stop offset="50%" stopColor="#d97706" />
                    <stop offset="100%" stopColor="#78350f" />
                  </radialGradient>
                  <radialGradient id="sphere-particle" cx="35%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="55%" stopColor="#5eead4" />
                    <stop offset="100%" stopColor="#0d9488" />
                  </radialGradient>

                  <linearGradient id="tube-active" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#0d9488" />
                    <stop offset="50%" stopColor="#14b8a6" />
                    <stop offset="100%" stopColor="#2dd4bf" />
                  </linearGradient>
                  <linearGradient id="tube-dim" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#273e49" />
                    <stop offset="100%" stopColor="#426373" />
                  </linearGradient>

                  <linearGradient id="card-3d-idle" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#132936" />
                    <stop offset="100%" stopColor="#09151d" />
                  </linearGradient>
                  <linearGradient id="card-3d-active" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#114046" />
                    <stop offset="100%" stopColor="#0a2429" />
                  </linearGradient>
                  <linearGradient id="laser-plane" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="rgba(45, 212, 191, 0)" />
                    <stop offset="50%" stopColor="rgba(45, 212, 191, 0.25)" />
                    <stop offset="100%" stopColor="rgba(45, 212, 191, 0)" />
                  </linearGradient>

                  <filter id="drop-shadow-3d" x="-15%" y="-15%" width="135%" height="145%">
                    <feDropShadow dx="2" dy="6" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.52" />
                  </filter>
                </defs>

                {/* 3D Geological Strata Floor Grid */}
                {EPOCH_BANDS.map((ep) => {
                  const x1 = maToX(ep.startMa);
                  const x2 = maToX(ep.endMa);
                  return (
                    <g key={ep.label}>
                      <rect
                        x={x1}
                        y="26"
                        width={Math.max(1, x2 - x1)}
                        height="478"
                        fill={ep.fill}
                      />
                      <rect
                        x={x1}
                        y="506"
                        width={Math.max(1, x2 - x1)}
                        height="30"
                        fill="#0a1820"
                        stroke="rgba(148, 163, 184, 0.16)"
                      />
                      <text
                        x={(x1 + x2) / 2}
                        y="526"
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="600"
                        fill="#cbd5e1"
                      >
                        {ep.label}
                      </text>
                    </g>
                  );
                })}

                {/* Horizontal Depth Rails */}
                {Object.values(SPECIES_Y).map((y) => (
                  <line
                    key={y}
                    x1="54"
                    y1={y}
                    x2="668"
                    y2={y}
                    stroke="rgba(148, 163, 184, 0.08)"
                    strokeWidth="1"
                  />
                ))}

                {/* Time Axis Top Ruler */}
                <line x1={maToX(40)} y1="26" x2={maToX(0)} y2="26" stroke="rgba(148,163,184,0.3)" strokeWidth="1.5" />
                {[40, 30, 20, 10, 5, 0].map((tick) => {
                  const tx = maToX(tick);
                  return (
                    <g key={tick}>
                      <line x1={tx} y1="26" x2={tx} y2="504" stroke="rgba(148,163,184,0.14)" strokeDasharray="4 4" />
                      <circle cx={tx} cy="26" r="2.6" fill={tick === 0 ? '#2dd4bf' : '#94a3b8'} />
                      <text
                        x={tx}
                        y="17"
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight={tick === 0 ? 700 : 600}
                        fill={tick === 0 ? '#5eead4' : '#94a3b8'}
                      >
                        {tick === 0 ? '0 Ma' : `${tick} Ma`}
                      </text>
                    </g>
                  );
                })}

                {/* 3D Volumetric Time-Slice Laser Plane */}
                <rect
                  x={timeScrubberX - 10}
                  y="26"
                  width="20"
                  height="478"
                  fill="url(#laser-plane)"
                  pointerEvents="none"
                />
                <line
                  x1={timeScrubberX}
                  y1="26"
                  x2={timeScrubberX}
                  y2="504"
                  stroke="#2dd4bf"
                  strokeWidth="1.8"
                  strokeDasharray="5 3"
                  opacity="0.85"
                />

                {/* 3D Projected Floor Shadows Behind All Branches */}
                <g transform={`translate(${shadowOffsetX}, ${shadowOffsetY})`} opacity="0.45">
                  {TREE_SEGMENTS.map((seg) => {
                    const mx = (seg.x1 + seg.x2) / 2;
                    const d = `M ${seg.x1} ${seg.y1} C ${mx} ${seg.y1}, ${mx} ${seg.y2}, ${seg.x2} ${seg.y2}`;
                    return (
                      <path
                        key={`shadow-${seg.id}`}
                        d={d}
                        fill="none"
                        stroke="#000000"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                    );
                  })}
                </g>

                {/* 3D Volumetric Cylindrical Branches + Specular Rim Highlights + Animated DNA Flow */}
                {TREE_SEGMENTS.map((seg, idx) => {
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
                      <path
                        d={d}
                        fill="none"
                        stroke="rgba(148, 163, 184, 0.14)"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                      {progress > 0 && (
                        <>
                          {/* Primary 3D shaded tube */}
                          <path
                            d={d}
                            fill="none"
                            pathLength={100}
                            strokeDasharray="100"
                            strokeDashoffset={100 * (1 - progress)}
                            stroke={touchesSelected ? 'url(#tube-active)' : 'url(#tube-dim)'}
                            strokeWidth={touchesSelected ? '6.4' : '4.2'}
                            strokeLinecap="round"
                          />
                          {/* Glossy 3D top specular highlight */}
                          <path
                            d={d}
                            transform="translate(0, -1.2)"
                            fill="none"
                            pathLength={100}
                            strokeDasharray="100"
                            strokeDashoffset={100 * (1 - progress)}
                            stroke={
                              touchesSelected
                                ? 'rgba(204, 251, 241, 0.68)'
                                : 'rgba(148, 163, 184, 0.28)'
                            }
                            strokeWidth={touchesSelected ? '1.6' : '1'}
                            strokeLinecap="round"
                          />
                        </>
                      )}

                      {/* Live GPU-Composited 3D Bioluminescent Flow Particles */}
                      {flowParticles && progress >= 0.99 && (touchesSelected || idx % 2 === 0) && (
                        <circle
                          r={touchesSelected ? 4.3 : 2.9}
                          fill="url(#sphere-particle)"
                          opacity={touchesSelected ? 0.95 : 0.55}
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

                {/* Extinct Hominin Fossil 3D Twigs */}
                {showFossils &&
                  data.fossils.map((fos, fIdx) => {
                    const visible = currentMa <= fos.ma;
                    if (!visible) return null;
                    const sx = maToX(fos.ma);
                    const rawEx = maToX(fos.extinctMa);
                    const ex = fos.id === 'homo-erectus' ? Math.min(646, rawEx) : Math.min(660, rawEx);
                    const ty = fIdx % 2 === 0 ? 482 : 496;
                    const active = selectedFossilId === fos.id;
                    return (
                      <g
                        key={fos.id}
                        data-interactive-node=""
                        onClick={() => handleSelectFossil(fos.id)}
                        className="cursor-pointer"
                      >
                        <path
                          d={`M ${sx} 462 Q ${sx + 8} ${ty}, ${ex} ${ty}`}
                          fill="none"
                          stroke={active ? '#fb7185' : '#f59e0b'}
                          strokeWidth={active ? 2.8 : 2}
                        />
                        <circle
                          cx={ex}
                          cy={ty}
                          r={active ? 6.5 : 5}
                          fill="url(#sphere-fossil)"
                          stroke="#ffffff"
                          strokeWidth="1.2"
                        >
                          <title>{fos.name}</title>
                        </circle>
                        <text
                          x={ex - 9}
                          y={ty + 3.5}
                          textAnchor="end"
                          fontSize="10.5"
                          fontWeight="600"
                          fill={active ? '#fda4af' : '#fcd34d'}
                        >
                          †{fos.ma}Ma
                        </text>
                      </g>
                    );
                  })}

                {/* 7 Lit 3D Ancestor Spheres */}
                {data.ancestors.map((anc) => {
                  const pos = ANCESTOR_POS[anc.id];
                  const reached = currentMa <= anc.ma;
                  const active = !activeFossil && selectedAncestorId === anc.id;
                  return (
                    <g
                      key={anc.id}
                      data-interactive-node=""
                      onClick={() => handleSelectAncestor(anc.id)}
                      className="cursor-pointer"
                      filter="url(#drop-shadow-3d)"
                    >
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={active ? 10.5 : 8}
                        fill={active || reached ? 'url(#sphere-accent)' : 'url(#sphere-idle)'}
                        stroke={active ? '#ffffff' : '#5eead4'}
                        strokeWidth={active ? 2.2 : 1.2}
                      />
                      <rect
                        x={pos.x - 27}
                        y={pos.y + 12}
                        width="54"
                        height="20"
                        rx="6"
                        fill={active ? '#14b8a6' : '#0a1820'}
                        stroke={active ? '#ffffff' : 'rgba(94, 234, 212, 0.35)'}
                        strokeWidth="1.1"
                      />
                      <text
                        x={pos.x}
                        y={pos.y + 25.5}
                        textAnchor="middle"
                        fontSize="10.8"
                        fontWeight="700"
                        fill={active ? '#042f2e' : '#e2e8f0'}
                      >
                        {anc.ma} Ma
                      </text>
                    </g>
                  );
                })}

                {/* 8 Large High-Contrast 3D Bevelled Species Cards on 0 Ma */}
                {data.species.map((sp) => {
                  const y = SPECIES_Y[sp.id];
                  const reached = currentMa <= 0.1;
                  const isSelected = !activeFossil && sp.id === selectedSpeciesId;
                  const isHuman = sp.id === 'human';
                  const highlight = isSelected || isHuman;

                  return (
                    <g
                      key={sp.id}
                      data-interactive-node=""
                      onClick={() => handleSelectSpecies(sp.id)}
                      className="cursor-pointer"
                      opacity={reached ? 1 : 0.45}
                      filter="url(#drop-shadow-3d)"
                    >
                      <circle
                        cx={668}
                        cy={y}
                        r={highlight ? 6.2 : 4.6}
                        fill={highlight ? 'url(#sphere-accent)' : 'url(#sphere-idle)'}
                        stroke="#ffffff"
                        strokeWidth="1.1"
                      />
                      <rect
                        x="680"
                        y={y - 24}
                        width="286"
                        height="48"
                        rx="12"
                        fill={isSelected ? 'url(#card-3d-active)' : 'url(#card-3d-idle)'}
                        stroke={
                          isSelected
                            ? '#2dd4bf'
                            : isHuman
                              ? 'rgba(45, 212, 191, 0.55)'
                              : 'rgba(148, 163, 184, 0.32)'
                        }
                        strokeWidth={isSelected ? 2 : 1.2}
                      />
                      {/* Top bevel specular edge */}
                      <line
                        x1="692"
                        y1={y - 23}
                        x2="954"
                        y2={y - 23}
                        stroke="rgba(255, 255, 255, 0.2)"
                        strokeWidth="1"
                      />
                      <rect
                        x="686"
                        y={y - 19}
                        width="38"
                        height="38"
                        rx="9"
                        fill="#0d1e28"
                        stroke="rgba(148, 163, 184, 0.25)"
                      />
                      <g transform={`translate(686, ${y - 19})`}>
                        <PrimatePortrait speciesId={sp.id} />
                      </g>
                      <text
                        x="733"
                        y={y - 3}
                        fontSize="13.2"
                        fontWeight="700"
                        fill="#f8fafc"
                      >
                        {sp.name}
                      </text>
                      <text
                        x="733"
                        y={y + 15}
                        fontSize="11"
                        fontWeight="500"
                        fill={highlight ? '#5eead4' : '#94a3b8'}
                      >
                        {sp.dnaPercent.toFixed(1)}% DNA · {sp.chromosomes.split(' (')[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>
      )}
    </div>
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
