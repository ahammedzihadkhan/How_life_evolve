import { useState } from 'react';
import { Check, Circle } from 'lucide-react';
import type { Evo101Check } from '../content/loader';

/** One question with instant feedback. `onAnswer` fires on every pick. */
export function QuickCheck({
  item,
  label,
  isBn,
  onAnswer,
}: {
  item: Evo101Check;
  label: string;
  isBn: boolean;
  onAnswer?: (right: boolean) => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const right = picked === item.answer;
  return (
    <fieldset className="min-w-0 space-y-2 rounded-[12px] border border-[var(--hairline-strong)] p-4">
      <legend className="px-1 text-[13px] text-[var(--ink-muted)]">
        {label}
      </legend>
      <p className="text-[15px] font-medium text-[var(--ink-primary)]">{item.q}</p>
      {item.options.map((o, i) => {
        const shown = picked !== null && (i === item.answer || i === picked);
        const color = i === item.answer ? 'var(--semantic-pos)' : 'var(--semantic-neg)';
        return (
          <button
            key={o}
            type="button"
            onClick={() => {
              setPicked(i);
              onAnswer?.(i === item.answer);
            }}
            aria-pressed={picked === i}
            className="btn-transition flex min-h-11 w-full items-center gap-2.5 rounded-[9px] border px-3 py-2 text-left text-[14px] text-[var(--ink-primary)] hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            style={{ borderColor: shown ? color : 'var(--hairline-strong)', borderWidth: shown ? 2 : 1 }}
          >
            {shown && i === item.answer ? (
              <Check className="h-4 w-4 shrink-0" style={{ color }} />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" strokeWidth={1.5} />
            )}
            <span className="min-w-0">{o}</span>
          </button>
        );
      })}
      <p aria-live="polite" className="min-h-6 text-[14px] text-[var(--ink-secondary)]">
        {picked !== null && (
          <>
            <strong className="text-[var(--ink-primary)]">
              {right ? (isBn ? 'ঠিক। ' : 'Right. ') : isBn ? 'এটা নয়। ' : 'Not that one. '}
            </strong>
            {item.why}
          </>
        )}
      </p>
    </fieldset>
  );
}
