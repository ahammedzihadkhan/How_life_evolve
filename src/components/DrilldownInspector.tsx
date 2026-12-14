import { Cpu, Globe, X } from 'lucide-react';
import { MathFormula } from './MathFormula';

export interface DrilldownTerm {
  label: string;
  value: string;
  note?: string;
  isWinner?: boolean;
  tone?: 'accent' | 'amber' | 'neutral' | 'neg';
}

export interface DrilldownPayload {
  title: string;
  subtitle?: string;
  badge?: string;
  latex?: string;
  summary: string;
  terms?: DrilldownTerm[];
  computeSource?: 'fastapi' | 'local';
  footnote?: string;
}

interface DrilldownInspectorProps {
  payload: DrilldownPayload;
  onClose?: () => void;
  isBn?: boolean;
  className?: string;
}

export function DrilldownInspector({
  payload,
  onClose,
  isBn = false,
  className = '',
}: DrilldownInspectorProps) {
  const isFastApi = payload.computeSource === 'fastapi';

  return (
    <section
      aria-label={payload.title}
      className={`surface-card-lifted rounded-[14px] border-l-4 p-4 sm:p-5 space-y-3.5 ${className}`}
      style={{
        borderLeftColor: isFastApi ? 'var(--accent)' : 'var(--accent-amber)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {payload.badge && (
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-code text-[10.5px] font-medium text-[var(--accent-ink)]">
                {payload.badge}
              </span>
            )}
            {payload.computeSource && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-code text-[10.5px] font-medium"
                style={
                  isFastApi
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        color: 'var(--ink-secondary)',
                      }
                }
              >
                {isFastApi ? (
                  <Globe className="h-3 w-3" strokeWidth={1.7} />
                ) : (
                  <Cpu className="h-3 w-3" strokeWidth={1.7} />
                )}
                <span>
                  {isFastApi
                    ? isBn
                      ? 'FastAPI পাইথন যাচাইকৃত'
                      : 'FastAPI Python Verified'
                    : isBn
                      ? 'লোকাল ক্লায়েন্ট ইঞ্জিন'
                      : 'Client Engine'}
                </span>
              </span>
            )}
          </div>

          <h4 className="font-display text-base sm:text-lg leading-snug text-[var(--ink-primary)]">
            {payload.title}
          </h4>
          {payload.subtitle && (
            <p className="text-xs text-[var(--ink-muted)]">{payload.subtitle}</p>
          )}
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'ব্যাখ্যা বন্ধ করো' : 'Close math inspector'}
            className="btn-transition inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.8} />
          </button>
        )}
      </div>

      {payload.latex && (
        <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2.5 overflow-x-auto">
          <MathFormula latex={payload.latex} displayMode />
        </div>
      )}

      {payload.terms && payload.terms.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {payload.terms.map((term, idx) => {
            const borderColor = term.isWinner
              ? 'var(--accent)'
              : term.tone === 'amber'
                ? 'var(--accent-amber)'
                : term.tone === 'neg'
                  ? 'var(--semantic-neg)'
                  : 'var(--hairline)';
            const bgColor = term.isWinner
              ? 'var(--accent-soft)'
              : 'var(--bg-raised)';

            return (
              <div
                key={`${term.label}-${idx}`}
                className="rounded-[10px] border px-3 py-2.5 space-y-1"
                style={{
                  borderColor,
                  backgroundColor: bgColor,
                }}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
                    {term.label}
                  </span>
                  {term.isWinner && (
                    <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 font-code text-[9.5px] font-medium text-[var(--on-accent)]">
                      {isBn ? 'নির্বাচিত' : 'Winner'}
                    </span>
                  )}
                </div>
                <div className="font-code text-xs sm:text-sm font-medium text-[var(--ink-primary)] tabular-nums">
                  {term.value}
                </div>
                {term.note && (
                  <div className="text-[11px] leading-snug text-[var(--ink-muted)]">
                    {term.note}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="prose-reading text-justify text-xs sm:text-[13px] text-[var(--ink-secondary)]">
        {payload.summary}
      </p>

      {payload.footnote && (
        <div className="pt-2 border-t border-[var(--hairline)] font-code text-[11px] text-[var(--ink-muted)]">
          {payload.footnote}
        </div>
      )}
    </section>
  );
}
