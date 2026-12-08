import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface CollapsibleDropdownProps {
  label: string;
  countLabel?: string;
  metaBadge?: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
  compact?: boolean;
  id?: string;
  children: ReactNode;
}

export function CollapsibleDropdown({
  label,
  countLabel,
  metaBadge,
  icon,
  defaultOpen = false,
  open,
  onOpenChange,
  compact = false,
  id,
  children,
}: CollapsibleDropdownProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  const toggle = () => {
    const next = !isOpen;
    if (!isControlled) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  return (
    <div id={id} className="space-y-2.5">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        className={`btn-transition flex w-full items-center justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
          compact
            ? 'rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-2 text-xs hover:border-[var(--accent)]'
            : 'surface-card rounded-[12px] px-4 py-3 text-sm hover:border-[var(--accent)]'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2 font-medium text-[var(--ink-primary)]">
          {icon && <span className="shrink-0 text-[var(--accent)]">{icon}</span>}
          <span className="truncate">{label}</span>
          {countLabel && (
            <span className="shrink-0 rounded-[6px] bg-[var(--accent-soft)] px-2 py-0.5 font-code text-[11px] tabular-nums text-[var(--accent-ink)]">
              {countLabel}
            </span>
          )}
        </span>

        <span className="flex shrink-0 items-center gap-2">
          {metaBadge && (
            <span className="font-code text-[11px] tabular-nums text-[var(--ink-muted)]">
              {metaBadge}
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-[var(--ink-muted)] transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
            strokeWidth={1.7}
          />
        </span>
      </button>

      {isOpen && (
        <div
          className={
            compact
              ? 'rounded-[11px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] p-3 sm:p-3.5'
              : 'rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)]/65 p-3 sm:p-4'
          }
        >
          {children}
        </div>
      )}
    </div>
  );
}
