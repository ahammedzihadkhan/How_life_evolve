import type { ReactNode } from 'react';
import { FlaskConical, Maximize2, Minimize2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface LabFrameProps {
  title: string;
  subtitle: string;
  instructions: string;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  children: ReactNode;
}

export function LabFrame({
  title,
  subtitle,
  instructions,
  isExpanded = false,
  onToggleExpand,
  children,
}: LabFrameProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  return (
    <div className="surface-card overflow-hidden rounded-[16px]">
      <div className="px-5 py-4 hairline-b">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <FlaskConical
              className="mt-1 h-4 w-4 shrink-0 text-[var(--accent)]"
              strokeWidth={1.65}
            />
            <div className="min-w-0 space-y-1">
              <h3 className="heading-balance text-base font-medium text-[var(--ink-primary)]">
                {title}
              </h3>
              <p className="prose-reading text-sm text-[var(--ink-secondary)]">
                {subtitle}
              </p>
              <p className="prose-reading pt-1 text-xs text-[var(--ink-muted)]">
                {instructions}
              </p>
            </div>
          </div>

          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              title={
                isExpanded
                  ? isBn
                    ? 'পাশাপাশি লেখার কলামের পাশে ফেরাও'
                    : 'Return simulation to split workbench side column'
                  : isBn
                  ? 'ল্যাবটি পুরো স্ক্রিন জুড়ে বড় করো'
                  : 'Expand simulation to full page width'
              }
              aria-label={
                isExpanded
                  ? isBn
                    ? 'পাশাপাশি ভিউ'
                    : 'Dock simulation beside notes'
                  : isBn
                  ? 'বড় ভিউ'
                  : 'Expand simulation full width'
              }
              className="btn-transition hidden shrink-0 items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] surface-tonal hover:text-[var(--ink-primary)] xl:inline-flex"
            >
              {isExpanded ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{isBn ? 'পাশাপাশি ভিউ' : 'Split view'}</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{isBn ? 'বড় করে দেখো' : 'Expand lab'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="p-5">{children}</div>
    </div>
  );
}
