import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  Check,
  ChevronDown,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { syncSvgAnimations, useInViewport } from '../../hooks/useInViewport';

export interface SimulationSelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  badge?: string;
  group?: string;
  swatchColor?: string;
  icon?: ReactNode;
}

interface SimulationSelectProps<T extends string> {
  label?: string;
  value: T;
  options: SimulationSelectOption<T>[];
  onChange: (nextValue: T) => void;
  align?: 'left' | 'right';
  compact?: boolean;
  fullWidth?: boolean;
  ariaLabel?: string;
  prefixIcon?: ReactNode;
}

export function SimulationSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  align = 'left',
  compact = false,
  fullWidth = false,
  ariaLabel,
  prefixIcon,
}: SimulationSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  // Preserve insertion order while grouping items that share a group header
  const groupedSections: Array<{ groupName: string | null; items: SimulationSelectOption<T>[] }> = [];
  for (const opt of options) {
    const gName = opt.group ?? null;
    const existing = groupedSections.find((s) => s.groupName === gName);
    if (existing) {
      existing.items.push(opt);
    } else {
      groupedSections.push({ groupName: gName, items: [opt] });
    }
  }

  return (
    <div
      ref={rootRef}
      className={`relative ${fullWidth ? 'w-full' : 'inline-block max-w-full'}`}
    >
      {label && (
        <div className="mb-1 text-[11px] font-medium text-[var(--ink-muted)]">
          {label}
        </div>
      )}

      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel ?? label ?? selected?.label}
        onClick={() => setOpen((o) => !o)}
        className={`btn-transition flex items-center justify-between gap-2 rounded-[9px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] text-left text-[var(--ink-primary)] hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
          fullWidth ? 'w-full' : 'max-w-full'
        } ${compact ? 'h-8 px-2.5 text-[11px]' : 'h-9 px-3 text-xs'}`}
      >
        <span className="flex min-w-0 items-center gap-2 font-medium">
          {prefixIcon && <span className="shrink-0 text-[var(--accent)]">{prefixIcon}</span>}
          {selected?.swatchColor && (
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
              style={{ backgroundColor: selected.swatchColor }}
            />
          )}
          {selected?.icon && <span className="shrink-0 text-[var(--accent)]">{selected.icon}</span>}
          <span className="truncate">{selected?.label ?? ''}</span>
          {selected?.badge && (
            <span className="hidden sm:inline-block shrink-0 rounded-[5px] bg-[var(--accent-soft)] px-1.5 py-0.5 font-code text-[10px] text-[var(--accent-ink)] tabular-nums">
              {selected.badge}
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          strokeWidth={1.8}
        />
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel ?? label ?? 'Options'}
          className={`surface-card absolute top-[calc(100%+6px)] z-50 min-w-[220px] max-w-[min(340px,calc(100vw-2rem))] max-h-[280px] overflow-y-auto rounded-[12px] border border-[var(--hairline-strong)] p-1.5 ${
            fullWidth ? 'w-full' : ''
          } ${align === 'right' ? 'right-0' : 'left-0'}`}
          style={{ boxShadow: 'var(--shadow-popover)' }}
        >
          {groupedSections.map((sec, sIdx) => (
            <div key={sec.groupName ?? `group-${sIdx}`} className={sIdx > 0 ? 'mt-1 pt-1 border-t border-[var(--hairline)]' : ''}>
              {sec.groupName && (
                <div className="px-2.5 py-1 font-code text-[10px] font-medium text-[var(--ink-muted)]">
                  {sec.groupName}
                </div>
              )}
              <div className="space-y-0.5">
                {sec.items.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`btn-transition flex w-full items-start justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs ${
                        isSelected
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                          : 'text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]'
                      }`}
                    >
                      <span className="flex min-w-0 items-start gap-2">
                        {opt.swatchColor && (
                          <span
                            aria-hidden="true"
                            className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                            style={{ backgroundColor: opt.swatchColor }}
                          />
                        )}
                        {opt.icon && (
                          <span className="mt-0.5 shrink-0 text-[var(--accent)]">{opt.icon}</span>
                        )}
                        <span className="min-w-0 space-y-0.5">
                          <span className="block font-medium leading-snug">{opt.label}</span>
                          {opt.description && (
                            <span className="block text-[11px] leading-snug text-[var(--ink-muted)]">
                              {opt.description}
                            </span>
                          )}
                        </span>
                      </span>

                      <span className="flex shrink-0 items-center gap-1.5 pt-0.5">
                        {opt.badge && (
                          <span className="rounded-[5px] border border-[var(--hairline)] bg-[var(--bg-card)] px-1.5 py-0.5 font-code text-[10px] text-[var(--ink-secondary)] tabular-nums">
                            {opt.badge}
                          </span>
                        )}
                        {isSelected && <Check className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={2.2} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface SimulationSegmentedOption<T extends string = string> {
  value: T;
  label: string;
  icon?: ReactNode;
  badge?: string;
  tone?: 'accent' | 'danger';
}

interface SimulationSegmentedMenuProps<T extends string> {
  value: T;
  options: SimulationSegmentedOption<T>[];
  onChange: (nextValue: T) => void;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  fullWidthMobile?: boolean;
}

export function SimulationSegmentedMenu<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  size = 'md',
  fullWidthMobile = false,
}: SimulationSegmentedMenuProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex flex-wrap items-center gap-1 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-1 ${
        fullWidthMobile ? 'w-full' : 'max-w-full'
      }`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const activeStyle =
          active && opt.tone === 'danger'
            ? { backgroundColor: 'var(--semantic-neg)', color: '#ffffff' }
            : active
              ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
              : { color: 'var(--ink-secondary)' };

        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`btn-transition inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[7px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
            } ${!active ? 'hover:text-[var(--ink-primary)]' : ''}`}
            style={activeStyle}
          >
            {opt.icon && <span className="shrink-0">{opt.icon}</span>}
            <span>{opt.label}</span>
            {opt.badge && (
              <span
                className="rounded-[5px] px-1.5 py-0.5 font-code text-[10px] tabular-nums"
                style={
                  active
                    ? { backgroundColor: 'rgba(255,255,255,0.2)', color: 'inherit' }
                    : { backgroundColor: 'var(--bg-card)', color: 'var(--ink-muted)' }
                }
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface SimulationMetricItem {
  label: string;
  value: string;
  icon?: ReactNode;
  tone?: 'default' | 'accent' | 'positive' | 'warn';
}

interface SimulationWindowProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  modeMenu?: ReactNode;
  primaryActions?: ReactNode;
  onReset?: () => void;
  resetLabel?: string;
  optionalControls?: ReactNode;
  optionalLabel?: string;
  optionalBadge?: string;
  defaultOptionsOpen?: boolean;
  metrics?: SimulationMetricItem[];
  children: ReactNode;
  footer?: ReactNode;
  bare?: boolean;
}

export function SimulationWindow({
  eyebrow,
  title,
  subtitle,
  icon,
  modeMenu,
  primaryActions,
  onReset,
  resetLabel,
  optionalControls,
  optionalLabel,
  optionalBadge,
  defaultOptionsOpen = false,
  metrics,
  children,
  footer,
  bare = false,
}: SimulationWindowProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [optionsOpen, setOptionsOpen] = useState(defaultOptionsOpen);
  const { ref: windowRef, isInView } = useInViewport<HTMLDivElement>();

  useEffect(() => {
    syncSvgAnimations(windowRef.current, isInView);
  }, [isInView, windowRef]);

  const metricColorClass = (tone: SimulationMetricItem['tone']) => {
    if (tone === 'accent') return 'text-[var(--accent-ink)]';
    if (tone === 'positive') return 'text-[var(--semantic-pos)]';
    if (tone === 'warn') return 'text-[var(--semantic-warn)]';
    return 'text-[var(--ink-primary)]';
  };

  return (
    <div
      ref={windowRef}
      data-viewport-paused={!isInView ? 'true' : undefined}
      className={
        bare
          ? 'min-w-0 max-w-full overflow-x-clip space-y-4'
          : 'surface-card-lifted min-w-0 max-w-full overflow-x-clip rounded-[16px] p-3.5 sm:p-5 space-y-4'
      }
    >
      {/* Unified Simulation Header */}
      <header className="space-y-2.5 pb-3 hairline-b text-left">
        {(eyebrow || optionalControls || onReset) && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            {eyebrow ? (
              <div className="font-ui flex min-w-0 flex-1 basis-[200px] items-start gap-1.5 text-left text-[11px] font-medium leading-snug text-[var(--accent-ink)]">
                <span
                  aria-hidden="true"
                  className="mt-[2px] h-3 w-[2px] shrink-0 rounded-full bg-[var(--accent)]"
                />
                {icon && <span className="mt-[1px] shrink-0">{icon}</span>}
                <span className="min-w-0">{eyebrow}</span>
              </div>
            ) : (
              <div />
            )}

            {(optionalControls || onReset) && (
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                {optionalControls && (
                  <button
                    type="button"
                    aria-expanded={optionsOpen}
                    onClick={() => setOptionsOpen((o) => !o)}
                    className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    style={
                      optionsOpen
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
                    <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.7} />
                    <span>{optionalLabel ?? (isBn ? 'অপশন' : 'Options')}</span>
                    {optionalBadge && (
                      <span className="rounded-[5px] bg-[var(--bg-card)] px-1.5 py-0.5 font-code text-[10px] text-[var(--ink-primary)] tabular-nums">
                        {optionalBadge}
                      </span>
                    )}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${
                        optionsOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                )}

                {onReset && (
                  <button
                    type="button"
                    onClick={onReset}
                    className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
                    <span>{resetLabel ?? (isBn ? 'রিসেট' : 'Reset')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex w-full items-start gap-2 text-left">
          {!eyebrow && icon && (
            <span className="mt-1 shrink-0 text-[var(--accent)]">{icon}</span>
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="font-display text-base sm:text-xl leading-snug text-[var(--ink-primary)]">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {(modeMenu || primaryActions) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            {modeMenu && <div className="min-w-0 max-w-full">{modeMenu}</div>}
            {primaryActions && (
              <div className="flex flex-wrap items-center gap-1.5">{primaryActions}</div>
            )}
          </div>
        )}
      </header>

      {/* Optional Selection & Parameter Container UI Drawer */}
      {optionalControls && optionsOpen && (
        <section
          aria-label={optionalLabel ?? (isBn ? 'অতিরিক্ত অপশন কন্টেইনার' : 'Optional settings container')}
          className="rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] p-3 sm:p-4 space-y-3"
        >
          {optionalControls}
        </section>
      )}

      {/* Standardized Telemetry KPI Strip */}
      {metrics && metrics.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(125px,1fr))] gap-2 text-xs">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="min-w-0 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-2"
            >
              <div className="font-ui flex items-center gap-1 text-[10.5px] leading-tight text-[var(--ink-muted)]">
                {m.icon && <span className="shrink-0">{m.icon}</span>}
                <span>{m.label}</span>
              </div>
              <div
                className={`mt-0.5 font-math text-sm font-semibold tabular-nums ${metricColorClass(
                  m.tone
                )}`}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Simulation Viewport / Canvas / Stage */}
      <div className="space-y-4">{children}</div>

      {/* Optional Footer Slot (Tables, Citations, Secondary Readouts) */}
      {footer && <div className="space-y-3 pt-1">{footer}</div>}
    </div>
  );
}
