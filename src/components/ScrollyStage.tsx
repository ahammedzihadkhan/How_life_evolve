import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Sigma } from 'lucide-react';
import { MathFormula } from './MathFormula';

export interface ScrollyStepItem {
  id: string;
  eyebrow?: string;
  title: string;
  body: string;
  badge?: string;
  formulaLatex?: string;
  highlightNote?: string;
}

interface ScrollyStageProps {
  heading: string;
  subheading?: string;
  steps: ScrollyStepItem[];
  renderVisual: (activeIndex: number, activeStep: ScrollyStepItem) => ReactNode;
  accentColor?: 'emerald' | 'amber';
  onInspectStep?: (index: number, step: ScrollyStepItem) => void;
  isBn?: boolean;
}

export function ScrollyStage({
  heading,
  subheading,
  steps,
  renderVisual,
  accentColor = 'emerald',
  onInspectStep,
  isBn = false,
}: ScrollyStageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const stepRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setActiveIndex(0);
  }, [steps]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idxAttr = entry.target.getAttribute('data-scrolly-idx');
            const parsed = idxAttr ? Number(idxAttr) : NaN;
            if (!Number.isNaN(parsed)) {
              setActiveIndex(parsed);
            }
          }
        }
      },
      {
        rootMargin: '-28% 0px -48% 0px',
        threshold: 0.15,
      }
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [steps]);

  if (steps.length === 0) return null;

  const safeIndex = Math.min(Math.max(0, activeIndex), steps.length - 1);
  const activeStep = steps[safeIndex];
  const primaryHex = accentColor === 'amber' ? 'var(--accent-amber)' : 'var(--accent)';
  const primarySoft = accentColor === 'amber' ? 'var(--accent-amber-soft)' : 'var(--accent-soft)';
  const progressPct = Math.round(((safeIndex + 1) / steps.length) * 100);

  const selectStep = (nextIdx: number) => {
    const clamped = Math.min(Math.max(0, nextIdx), steps.length - 1);
    setActiveIndex(clamped);
  };

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display text-xl sm:text-2xl text-[var(--ink-primary)]">
          {heading}
        </h2>
        {subheading && (
          <p className="prose-reading text-justify text-xs sm:text-sm text-[var(--ink-secondary)]">
            {subheading}
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.1fr)] lg:items-start">
        {/* Left Scrolling Narrative Steps */}
        <div className="space-y-3">
          {steps.map((step, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={step.id}
                ref={(el) => {
                  stepRefs.current[idx] = el;
                }}
                data-scrolly-idx={idx}
                type="button"
                onClick={() => selectStep(idx)}
                aria-current={isActive ? 'step' : undefined}
                className="btn-transition block w-full rounded-[14px] border p-4 sm:p-5 text-left"
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--bg-card)',
                        borderColor: primaryHex,
                        boxShadow: 'var(--shadow-card-lifted)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--hairline)',
                        opacity: 0.88,
                      }
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="font-code text-[11px] font-medium tabular-nums"
                    style={{ color: isActive ? primaryHex : 'var(--ink-muted)' }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                    {step.eyebrow ? ` · ${step.eyebrow}` : ''}
                  </span>
                  {step.badge && (
                    <span
                      className="rounded-full px-2 py-0.5 font-code text-[10px] font-medium"
                      style={
                        isActive
                          ? { backgroundColor: primarySoft, color: primaryHex }
                          : { backgroundColor: 'var(--bg-card)', color: 'var(--ink-muted)' }
                      }
                    >
                      {step.badge}
                    </span>
                  )}
                </div>

                <h3 className="mt-1.5 font-display text-base sm:text-lg leading-snug text-[var(--ink-primary)]">
                  {step.title}
                </h3>

                <p className="prose-reading text-justify mt-1.5 text-xs sm:text-[13.5px] text-[var(--ink-secondary)]">
                  {step.body}
                </p>

                {step.highlightNote && (
                  <div className="mt-2.5 rounded-[8px] bg-[var(--bg-card)] px-3 py-1.5 text-[11px] text-[var(--ink-muted)] hairline-all">
                    {step.highlightNote}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Right Sticky Visual Specimen Plate */}
        <div className="surface-card-lifted specimen-grid-bg rounded-[16px] p-4 sm:p-5 space-y-4 lg:sticky lg:top-[84px]">
          <div className="space-y-2 pb-3 border-b border-[var(--hairline)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-code text-xs font-medium text-[var(--ink-primary)] tabular-nums">
                {isBn
                  ? `ধাপ ${safeIndex + 1} / ${steps.length}`
                  : `Step ${safeIndex + 1} / ${steps.length}`}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeIndex === 0}
                  onClick={() => selectStep(safeIndex - 1)}
                  aria-label={isBn ? 'আগের ধাপ' : 'Previous step'}
                  className="btn-transition inline-flex h-7 w-7 items-center justify-center rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-card)] text-[var(--ink-secondary)] disabled:opacity-40 hover:border-[var(--accent)]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
                <button
                  type="button"
                  disabled={safeIndex === steps.length - 1}
                  onClick={() => selectStep(safeIndex + 1)}
                  aria-label={isBn ? 'পরের ধাপ' : 'Next step'}
                  className="btn-transition inline-flex h-7 w-7 items-center justify-center rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-card)] text-[var(--ink-secondary)] disabled:opacity-40 hover:border-[var(--accent)]"
                >
                  <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: primaryHex,
                  transition: 'width 200ms ease',
                }}
              />
            </div>

            <div className="flex flex-wrap gap-1 pt-0.5">
              {steps.map((s, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectStep(idx)}
                    className="btn-transition rounded-[6px] px-2 py-0.5 font-code text-[10.5px] tabular-nums"
                    style={
                      isActive
                        ? { backgroundColor: primaryHex, color: 'var(--on-accent)' }
                        : { backgroundColor: 'var(--bg-card)', color: 'var(--ink-muted)' }
                    }
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-w-0">{renderVisual(safeIndex, activeStep)}</div>

          {activeStep.formulaLatex && (
            <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 py-2 overflow-x-auto">
              <MathFormula latex={activeStep.formulaLatex} displayMode />
            </div>
          )}

          {onInspectStep && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => onInspectStep(safeIndex, activeStep)}
                className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: primarySoft,
                  color: primaryHex,
                }}
              >
                <Sigma className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>{isBn ? 'গাণিতিক বিশ্লেষণ দেখো' : 'Inspect Math'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
