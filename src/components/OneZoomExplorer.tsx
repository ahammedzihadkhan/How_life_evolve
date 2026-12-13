import { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  ExternalLink,
  Globe,
  Maximize2,
  Minimize2,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useResizablePane } from '../hooks/useResizablePane';
import { ResizeSash } from './ResizeSash';

export interface OneZoomTaxonPreset {
  id: string;
  labelEn: string;
  labelBn: string;
  hintEn: string;
  hintBn: string;
  url: string;
}

const ONEZOOM_PRESETS: OneZoomTaxonPreset[] = [
  {
    id: 'all-life',
    labelEn: 'All Life (2.2M+)',
    labelBn: 'সমগ্র প্রাণবৃক্ষ',
    hintEn: 'Full fractal Tree of Life connecting all bacteria, archaea, plants, fungi, and animals.',
    hintBn: 'ব্যাকটেরিয়া, উদ্ভিদ, ছত্রাক ও প্রাণীসহ ২.২ মিলিয়নের বেশি প্রজাতির সম্পূর্ণ ফ্র্যাক্টাল প্রাণবৃক্ষ।',
    url: 'https://www.onezoom.org/life/',
  },
  {
    id: 'primates',
    labelEn: 'Primates',
    labelBn: 'প্রাইমেট বর্গ',
    hintEn: 'Great apes, gibbons, Old & New World monkeys, tarsiers, and lemurs sharing a common root.',
    hintBn: 'মানুষ, শিম্পাঞ্জি, গরিলা, ওরাংওটাং, গিবন, বানর ও লেমুরের অভিন্ন পূর্বপুরুষের শাখা।',
    url: 'https://www.onezoom.org/life/@Primates',
  },
  {
    id: 'homo-sapiens',
    labelEn: 'Homo sapiens',
    labelBn: 'মানুষ (H. sapiens)',
    hintEn: 'Humanity centered inside Hominidae alongside Pan (chimp/bonobo) and Gorilla.',
    hintBn: 'হোমিনিডি পরিবারের ভেতরে শিম্পাঞ্জি, বোনোবো ও গরিলার পাশে মানুষের অবস্থান।',
    url: 'https://www.onezoom.org/life/@Homo_sapiens',
  },
  {
    id: 'mammals',
    labelEn: 'Mammals',
    labelBn: 'স্তন্যপায়ী',
    hintEn: 'Explore placental, marsupial, and monotreme lineages splitting across continents.',
    hintBn: 'প্ল্যাসেন্টাল, মার্সুপিয়াল ও মনোট্রিম স্তন্যপায়ীদের বিবর্তন শাখা।',
    url: 'https://www.onezoom.org/life/@Mammalia',
  },
  {
    id: 'aves',
    labelEn: 'Birds (Aves)',
    labelBn: 'পাখি (Aves)',
    hintEn: 'Over 10,000 living theropod dinosaur descendants branched across every biome.',
    hintBn: 'ডাইনোসর থেকে উদ্ভূত ১০,০০০-এর বেশি জীবিত পাখির বিবর্তন মানচিত্র।',
    url: 'https://www.onezoom.org/life/@Aves',
  },
  {
    id: 'ecoli',
    labelEn: 'E. coli (LTEE)',
    labelBn: 'E. coli ব্যাকটেরিয়া',
    hintEn: 'Model bacterium behind Lenski’s 75,000-generation evolution experiment.',
    hintBn: 'লেনস্কির ৭৫,০০০ প্রজন্মের ঐতিহাসিক বিবর্তন পরীক্ষার মডেল ব্যাকটেরিয়া।',
    url: 'https://www.onezoom.org/life/@Escherichia_coli',
  },
  {
    id: 'plantae',
    labelEn: 'Plants',
    labelBn: 'উদ্ভিদ জগৎ',
    hintEn: 'Mosses, ferns, conifers, and flowering angiosperms tracing terrestrial green life.',
    hintBn: 'মস, ফার্ন, পাইন ও সপুষ্পক উদ্ভিদের সমগ্র শাখা-প্রশাখা।',
    url: 'https://www.onezoom.org/life/@Plantae',
  },
];

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 0.2;

function clampZoom(value: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(value.toFixed(2))));
}

interface OneZoomExplorerProps {
  variant?: 'embedded' | 'modal';
  onClose?: () => void;
}

export function OneZoomExplorer({
  variant = 'embedded',
  onClose,
}: OneZoomExplorerProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const [activePreset, setActivePreset] = useState<OneZoomTaxonPreset>(
    ONEZOOM_PRESETS[0]
  );
  const [hoveredPreset, setHoveredPreset] = useState<OneZoomTaxonPreset | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  const [isFrameHovered, setIsFrameHovered] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [hoverLensActive, setHoverLensActive] = useState(false);
  const [lensOrigin, setLensOrigin] = useState<{ x: number; y: number }>({
    x: 50,
    y: 50,
  });

  const lensOverlayRef = useRef<HTMLDivElement | null>(null);
  const isOverlay = variant === 'modal' || isExpanded;

  const {
    size: frameHeight,
    isDragging: isResizingFrame,
    sashProps: frameSashProps,
  } = useResizablePane({
    storageKey: 'hle_pane_onezoom_h',
    defaultSize: 540,
    min: 320,
    max: 860,
    orientation: 'horizontal',
  });

  useEffect(() => {
    if (!isOverlay && !hoverLensActive) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (hoverLensActive) {
          setHoverLensActive(false);
          return;
        }
        if (variant === 'modal') {
          onClose?.();
        } else if (isExpanded) {
          setIsExpanded(false);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOverlay, hoverLensActive, variant, isExpanded, onClose]);

  useEffect(() => {
    const el = lensOverlayRef.current;
    if (!el || !hoverLensActive) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      setZoomLevel((prev) => clampZoom(Math.max(1.2, prev + delta)));
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [hoverLensActive]);

  const effectiveZoom = hoverLensActive
    ? Math.max(1.6, zoomLevel)
    : zoomLevel > 1
      ? zoomLevel
      : isFrameHovered && variant === 'embedded' && !isExpanded
        ? 1.03
        : 1;

  const transformOrigin =
    hoverLensActive || zoomLevel > 1
      ? `${lensOrigin.x.toFixed(1)}% ${lensOrigin.y.toFixed(1)}%`
      : '50% 50%';

  const displayedHint = hoveredPreset ?? activePreset;

  const selectPreset = (preset: OneZoomTaxonPreset) => {
    setActivePreset(preset);
    setZoomLevel(1);
    setHoverLensActive(false);
    setLensOrigin({ x: 50, y: 50 });
  };

  const resetZoomState = () => {
    setZoomLevel(1);
    setHoverLensActive(false);
    setLensOrigin({ x: 50, y: 50 });
  };

  const toggleHoverLens = () => {
    setHoverLensActive((prev) => {
      const next = !prev;
      if (next && zoomLevel < 1.6) {
        setZoomLevel(1.6);
      } else if (!next && zoomLevel === 1.6) {
        setZoomLevel(1);
      }
      return next;
    });
  };

  const panelBody = (
    <div
      className={
        isOverlay
          ? 'surface-card-lifted flex h-full w-full flex-col overflow-hidden rounded-[16px]'
          : 'flex flex-col space-y-3'
      }
      onClick={(e) => e.stopPropagation()}
    >
      {/* Toolbar Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${
          isOverlay ? 'p-4 pb-3 hairline-b bg-[var(--bg-card)]' : ''
        }`}
      >
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-2 text-[11px] font-code text-[var(--accent-ink)]">
            <span
              aria-hidden="true"
              className="h-3 w-[2px] rounded-full bg-[var(--accent)]"
            />
            <Globe className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>
              {isBn
                ? 'OneZoom প্রাণবৃক্ষ এক্সপ্লোরার · ২.২ মিলিয়ন+ প্রজাতি'
                : 'OneZoom Tree of Life Explorer · 2.2M+ Living Species'}
            </span>
          </div>
          <h3 className="font-display text-base sm:text-lg text-[var(--ink-primary)]">
            {isBn
              ? 'ফ্র্যাক্টাল প্রাণবৃক্ষে যেকোনো প্রজাতি খুঁজে সরাসরি জুম করে দেখো'
              : 'Direct Interactive Window into the Fractal Tree of Life'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Optical Hover Lens & Zoom Controls */}
          <div className="inline-flex h-8 items-center rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-0.5">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => clampZoom(z - ZOOM_STEP))}
              disabled={effectiveZoom <= 1}
              aria-label={isBn ? 'জুম কমাও' : 'Zoom out OneZoom view'}
              className="btn-transition inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--ink-primary)] disabled:opacity-35"
            >
              <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>

            <button
              type="button"
              onClick={resetZoomState}
              title={isBn ? '১০০% জুমে ফেরাও' : 'Reset zoom to 100%'}
              className="btn-transition h-7 min-w-[46px] rounded-[6px] px-1.5 font-code text-[11px] tabular-nums text-[var(--ink-primary)] hover:bg-[var(--bg-card)]"
            >
              {Math.round(effectiveZoom * 100)}%
            </button>

            <button
              type="button"
              onClick={() => setZoomLevel((z) => clampZoom(z + ZOOM_STEP))}
              disabled={zoomLevel >= MAX_ZOOM}
              aria-label={isBn ? 'জুম বাড়াও' : 'Zoom in OneZoom view'}
              className="btn-transition inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--ink-primary)] disabled:opacity-35"
            >
              <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>
          </div>

          <button
            type="button"
            onClick={toggleHoverLens}
            aria-pressed={hoverLensActive}
            title={
              isBn
                ? 'হোভার ম্যাগনিফায়ার লেন্স: মাউস ঘুরিয়ে নির্দিষ্ট শাখা বড় করে দেখুন'
                : 'Hover Magnifier Lens: glide cursor to inspect any clade close up'
            }
            className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-medium"
            style={
              hoverLensActive
                ? {
                    backgroundColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                  }
                : {
                    backgroundColor: 'var(--bg-raised)',
                    color: 'var(--ink-primary)',
                    border: '1px solid var(--hairline)',
                  }
            }
          >
            <Crosshair className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span className="hidden sm:inline">
              {isBn ? 'হোভার লেন্স' : 'Hover Lens'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              resetZoomState();
              setReloadNonce((n) => n + 1);
            }}
            aria-label={isBn ? 'উইন্ডো রিলোড করো' : 'Reload OneZoom window'}
            className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCw className="h-3.5 w-3.5" strokeWidth={1.65} />
            <span className="hidden md:inline">{isBn ? 'রিলোড' : 'Reload'}</span>
          </button>

          {variant === 'embedded' && (
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              aria-expanded={isExpanded}
              className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
            >
              {isExpanded ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                  <span>{isBn ? 'ছোট করো' : 'Restore'}</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                  <span className="hidden sm:inline">{isBn ? 'বড় উইন্ডো' : 'Expand Window'}</span>
                </>
              )}
            </button>
          )}

          <a
            href={activePreset.url}
            target="_blank"
            rel="noreferrer"
            className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--on-accent)',
            }}
          >
            <span>{isBn ? 'onezoom.org-এ খোলো' : 'Open onezoom.org'}</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.7} />
          </a>

          {variant === 'modal' && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={isBn ? 'উইন্ডো বন্ধ করো' : 'Close Tree of Life window'}
              className="btn-transition inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" strokeWidth={1.7} />
            </button>
          )}
        </div>
      </div>

      {/* Direct Taxon Jump Bar + Hover Branch Preview */}
      <div
        className={`space-y-1.5 ${
          isOverlay ? 'px-4 py-2.5 hairline-b bg-[var(--bg-raised)]' : 'pt-1'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-code text-[11px] text-[var(--ink-muted)]">
              {isBn ? 'সরাসরি শাখায় যাও:' : 'Jump to branch:'}
            </span>
            {ONEZOOM_PRESETS.map((preset) => {
              const selected = activePreset.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset)}
                  onMouseEnter={() => setHoveredPreset(preset)}
                  onMouseLeave={() => setHoveredPreset(null)}
                  onFocus={() => setHoveredPreset(preset)}
                  onBlur={() => setHoveredPreset(null)}
                  aria-pressed={selected}
                  className="btn-transition rounded-[8px] px-2.5 py-1 text-xs font-medium"
                  style={
                    selected
                      ? {
                          backgroundColor: 'var(--accent)',
                          color: 'var(--on-accent)',
                        }
                      : {
                          backgroundColor: 'var(--bg-raised)',
                          color: 'var(--ink-secondary)',
                          border: '1px solid var(--hairline)',
                        }
                  }
                >
                  {isBn ? preset.labelBn : preset.labelEn}
                </button>
              );
            })}
          </div>

          <span className="truncate font-code text-[11px] text-[var(--ink-muted)]">
            {displayedHint.url}
          </span>
        </div>

        <p className="text-[11px] leading-snug text-[var(--ink-secondary)]">
          <span className="font-code font-medium text-[var(--accent-ink)] mr-1.5">
            {isBn ? displayedHint.labelBn : displayedHint.labelEn}:
          </span>
          {isBn ? displayedHint.hintBn : displayedHint.hintEn}
        </p>
      </div>

      {/* Live Embedded OneZoom Window with Optical Hover & Cursor-Zoom Stage */}
      <div
        onMouseEnter={() => setIsFrameHovered(true)}
        onMouseLeave={() => {
          setIsFrameHovered(false);
        }}
        className={`onezoom-frame relative overflow-hidden bg-[#141712] ${
          isOverlay
            ? 'min-h-0 flex-1'
            : 'w-full rounded-[12px] border'
        }`}
        style={{
          height: isOverlay ? undefined : frameHeight,
          borderColor:
            isFrameHovered || hoverLensActive
              ? 'var(--accent)'
              : 'var(--hairline-strong)',
          boxShadow:
            isFrameHovered && !isOverlay
              ? 'var(--shadow-card-lifted)'
              : undefined,
        }}
      >
        <div
          className="onezoom-stage h-full w-full"
          style={{
            transform: `scale(${effectiveZoom})`,
            transformOrigin,
          }}
        >
          <iframe
            key={`${activePreset.url}-${reloadNonce}`}
            src={activePreset.url}
            title={
              isBn
                ? `OneZoom প্রাণবৃক্ষ (${activePreset.labelBn})`
                : `OneZoom Tree of Life (${activePreset.labelEn})`
            }
            loading={variant === 'embedded' && !isExpanded ? 'lazy' : 'eager'}
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full w-full border-0"
          />
        </div>

        {/* Cursor-Follow Hover Magnifier Overlay */}
        {hoverLensActive && (
          <div
            ref={lensOverlayRef}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
              const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
              setLensOrigin({
                x: Math.min(100, Math.max(0, x)),
                y: Math.min(100, Math.max(0, y)),
              });
            }}
            onClick={() => setHoverLensActive(false)}
            role="button"
            tabIndex={0}
            aria-label={
              isBn
                ? 'হোভার লেন্স সক্রিয়: জুম দেখতে মাউস ঘোরান অথবা ক্লিক করে সরাসরি ভেতরে প্রবেশ করুন'
                : 'Hover Lens active: move pointer to pan zoom or click to interact directly'
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setHoverLensActive(false);
              }
            }}
            className="absolute inset-0 z-10 cursor-zoom-in"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#6ed49f]/85 shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
              style={{
                left: `${lensOrigin.x}%`,
                top: `${lensOrigin.y}%`,
                width: '108px',
                height: '108px',
                background:
                  'radial-gradient(circle, rgba(84, 185, 134, 0.14) 0%, transparent 70%)',
              }}
            />
            <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-2 rounded-[8px] border border-white/15 bg-[#141712]/85 px-2.5 py-1.5 font-code text-[11px] text-[#efe9e0] backdrop-blur-sm">
              <Crosshair className="h-3 w-3 text-[#6ed49f]" />
              <span>
                {isBn
                  ? `হোভার জুম ${Math.round(effectiveZoom * 100)}% · চাকা ঘোরান · ক্লিক করে ভেতরে যান`
                  : `Hover Zoom ${Math.round(effectiveZoom * 100)}% · Scroll wheel adjusts · Click to interact`}
              </span>
            </div>
          </div>
        )}

        {/* Floating Bottom-Right Hover & Zoom HUD */}
        <div
          className={`absolute bottom-3 right-3 z-20 inline-flex items-center gap-1 rounded-[10px] border border-white/15 bg-[#141712]/85 p-1 text-[#efe9e0] backdrop-blur-sm transition-opacity duration-200 ${
            isFrameHovered || hoverLensActive || zoomLevel > 1
              ? 'opacity-100'
              : 'opacity-75'
          }`}
        >
          <button
            type="button"
            onClick={() => setZoomLevel((z) => clampZoom(z - ZOOM_STEP))}
            disabled={effectiveZoom <= 1}
            aria-label={isBn ? 'জুম আউট' : 'Zoom out'}
            className="btn-transition inline-flex h-7 w-7 items-center justify-center rounded-[6px] hover:bg-white/10 disabled:opacity-35"
          >
            <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={resetZoomState}
            title={isBn ? 'জুম রিসেট' : 'Reset zoom'}
            className="btn-transition h-7 min-w-[44px] rounded-[6px] px-1.5 font-code text-[11px] tabular-nums hover:bg-white/10"
          >
            {Math.round(effectiveZoom * 100)}%
          </button>

          <button
            type="button"
            onClick={() => setZoomLevel((z) => clampZoom(z + ZOOM_STEP))}
            disabled={zoomLevel >= MAX_ZOOM}
            aria-label={isBn ? 'জুম ইন' : 'Zoom in'}
            className="btn-transition inline-flex h-7 w-7 items-center justify-center rounded-[6px] hover:bg-white/10 disabled:opacity-35"
          >
            <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>

          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/15" />

          <button
            type="button"
            onClick={toggleHoverLens}
            aria-pressed={hoverLensActive}
            className="btn-transition inline-flex h-7 items-center gap-1 rounded-[6px] px-2 text-[11px] font-medium"
            style={
              hoverLensActive
                ? { backgroundColor: '#54b986', color: '#102118' }
                : { color: '#efe9e0' }
            }
          >
            <Crosshair className="h-3 w-3" strokeWidth={1.7} />
            <span>{isBn ? 'লেন্স' : 'Lens'}</span>
          </button>
        </div>
      </div>

      {!isOverlay && (
        <ResizeSash
          orientation="horizontal"
          isDragging={isResizingFrame}
          label={isBn ? 'OneZoom উইন্ডোর উচ্চতা বদলাও' : 'Resize OneZoom tree panel height'}
          className="-mt-1"
          {...frameSashProps}
        />
      )}

      {/* Attribution Footer */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)] ${
          isOverlay ? 'px-4 py-2.5 hairline-t bg-[var(--bg-card)]' : ''
        }`}
      >
        <span>
          {isBn
            ? 'সরাসরি ভেতরে স্ক্রল বা পিঞ্চ করুন, অথবা উপরের হোভার লেন্স / জুম বাটন দিয়ে যেকোনো অংশ বড় করে দেখুন।'
            : 'Scroll/pinch natively inside the tree, or use Hover Lens and the + / - zoom controls to inspect fine branches.'}
        </span>
        <a
          href="https://www.onezoom.org/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-code text-[var(--accent-ink)] underline hover:opacity-80"
        >
          <span>OneZoom.org (Rosindell &amp; Harmon, 2012, PLoS Biology)</span>
          <ExternalLink className="h-2.5 w-2.5" />
        </a>
      </div>
    </div>
  );

  if (isOverlay) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isBn ? 'OneZoom প্রাণবৃক্ষ উইন্ডো' : 'OneZoom Tree of Life Window'}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-5 backdrop-blur-sm"
        onClick={() => {
          if (variant === 'modal') {
            onClose?.();
          } else {
            setIsExpanded(false);
          }
        }}
      >
        {panelBody}
      </div>
    );
  }

  return panelBody;
}
