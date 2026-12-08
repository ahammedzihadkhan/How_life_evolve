import { useEffect, useState } from 'react';
import {
  ExternalLink,
  Globe,
  Maximize2,
  Minimize2,
  RotateCw,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface OneZoomTaxonPreset {
  id: string;
  labelEn: string;
  labelBn: string;
  url: string;
}

const ONEZOOM_PRESETS: OneZoomTaxonPreset[] = [
  {
    id: 'all-life',
    labelEn: 'All Life (2.2M+)',
    labelBn: 'সমগ্র প্রাণবৃক্ষ',
    url: 'https://www.onezoom.org/life/',
  },
  {
    id: 'primates',
    labelEn: 'Primates',
    labelBn: 'প্রাইমেট বর্গ',
    url: 'https://www.onezoom.org/life/@Primates',
  },
  {
    id: 'homo-sapiens',
    labelEn: 'Homo sapiens',
    labelBn: 'মানুষ (H. sapiens)',
    url: 'https://www.onezoom.org/life/@Homo_sapiens',
  },
  {
    id: 'mammals',
    labelEn: 'Mammals',
    labelBn: 'স্তন্যপায়ী',
    url: 'https://www.onezoom.org/life/@Mammalia',
  },
  {
    id: 'aves',
    labelEn: 'Birds (Aves)',
    labelBn: 'পাখি (Aves)',
    url: 'https://www.onezoom.org/life/@Aves',
  },
  {
    id: 'ecoli',
    labelEn: 'E. coli (LTEE)',
    labelBn: 'E. coli ব্যাকটেরিয়া',
    url: 'https://www.onezoom.org/life/@Escherichia_coli',
  },
  {
    id: 'plantae',
    labelEn: 'Plants',
    labelBn: 'উদ্ভিদ জগৎ',
    url: 'https://www.onezoom.org/life/@Plantae',
  },
];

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
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  const isOverlay = variant === 'modal' || isExpanded;

  useEffect(() => {
    if (!isOverlay) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (variant === 'modal') {
          onClose?.();
        } else {
          setIsExpanded(false);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOverlay, variant, onClose]);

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
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            aria-label={isBn ? 'উইন্ডো রিলোড করো' : 'Reload OneZoom window'}
            className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCw className="h-3.5 w-3.5" strokeWidth={1.65} />
            <span className="hidden sm:inline">{isBn ? 'রিলোড' : 'Reload'}</span>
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
                  <span>{isBn ? 'বড় উইন্ডো' : 'Expand Window'}</span>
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

      {/* Direct Taxon Jump Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${
          isOverlay ? 'px-4 py-2.5 hairline-b bg-[var(--bg-raised)]' : 'pt-1'
        }`}
      >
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
                onClick={() => setActivePreset(preset)}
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
          {activePreset.url}
        </span>
      </div>

      {/* Live Embedded OneZoom Window */}
      <div
        className={
          isOverlay
            ? 'relative min-h-0 flex-1 bg-[#141712]'
            : 'relative h-[560px] w-full overflow-hidden rounded-[12px] border border-[var(--hairline-strong)] bg-[#141712] sm:h-[640px]'
        }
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

      {/* Attribution Footer */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)] ${
          isOverlay ? 'px-4 py-2.5 hairline-t bg-[var(--bg-card)]' : ''
        }`}
      >
        <span>
          {isBn
            ? 'মাউস স্ক্রল বা পিঞ্চ করে যেকোনো প্রজাতির ভেতর জুম করুন এবং সাধারণ পূর্বপুরুষের মিল দেখুন।'
            : 'Scroll or pinch inside the canvas to zoom seamlessly between clades and inspect shared ancestors.'}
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
