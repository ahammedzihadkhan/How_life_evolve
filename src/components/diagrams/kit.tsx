import type { ReactNode } from 'react';

export interface DiagramProps {
  isBn: boolean;
}

/** Shared card for every teaching diagram: drawing, controls, then one plain sentence. */
export function Figure({
  title,
  children,
  controls,
  note,
}: {
  title: string;
  children: ReactNode;
  controls?: ReactNode;
  note: ReactNode;
}) {
  return (
    <figure className="evo-diagram min-w-0 overflow-hidden rounded-[14px] border border-[var(--hairline-strong)] bg-[var(--bg-card)]">
      <div className="border-b border-[var(--hairline)] px-4 py-2.5 text-[13px] font-medium text-[var(--ink-primary)]">
        {title}
      </div>
      <div className="px-3 py-4 sm:px-4">{children}</div>
      {controls && (
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] px-4 py-3">
          {controls}
        </div>
      )}
      <figcaption
        aria-live="polite"
        className="border-t border-[var(--hairline)] bg-[var(--bg-raised)] px-4 py-3 text-[13px] text-[var(--ink-secondary)]"
      >
        {note}
      </figcaption>
    </figure>
  );
}

export function Btn({
  children,
  onClick,
  primary,
  pressed,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
  pressed?: boolean;
  disabled?: boolean;
}) {
  const on = primary || pressed;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      className="btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-40"
      style={{
        backgroundColor: on ? 'var(--accent)' : 'var(--bg-card)',
        color: on ? 'var(--on-accent)' : 'var(--ink-primary)',
        borderColor: on ? 'var(--accent)' : 'var(--hairline-strong)',
      }}
    >
      {children}
    </button>
  );
}

export function StepSlider({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="flex w-full items-center gap-3 text-[13px] text-[var(--ink-secondary)]">
      <span className="shrink-0">{label}</span>
      <input
        type="range"
        min={0}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="min-w-0 flex-1 accent-[var(--accent)]"
      />
    </label>
  );
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
export const num = (n: number | string, isBn: boolean) =>
  isBn ? String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]) : String(n);
