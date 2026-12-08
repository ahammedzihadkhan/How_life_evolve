import { useState, type ReactNode } from 'react';
import { ChevronDown, FlaskConical, HelpCircle, Maximize2, Minimize2 } from 'lucide-react';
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
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <div className="surface-card rounded-[16px]">
      <div className="px-4 py-3.5 sm:px-5 sm:py-4 hairline-b space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <FlaskConical
              className="mt-1 h-4 w-4 shrink-0 text-[var(--accent)]"
              strokeWidth={1.65}
            />
            <div className="min-w-0 space-y-1">
              <div className="font-code text-[10px] font-medium text-[var(--accent-ink)]">
                {isBn ? 'ইন্টারেক্টিভ ল্যাব টেমপ্লেট' : 'Interactive Lab Template'}
              </div>
              <h3 className="heading-balance font-display text-base sm:text-lg font-medium text-[var(--ink-primary)]">
                {title}
              </h3>
              <p className="prose-reading text-xs sm:text-sm text-[var(--ink-secondary)]">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {instructions && (
              <button
                type="button"
                aria-expanded={guideOpen}
                onClick={() => setGuideOpen((o) => !o)}
                className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                style={
                  guideOpen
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
                <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.65} />
                <span>{isBn ? 'নির্দেশিকা' : 'How to use'}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    guideOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}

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
                className="btn-transition hidden h-8 shrink-0 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] surface-tonal hover:text-[var(--ink-primary)] xl:inline-flex"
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

        {guideOpen && instructions && (
          <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {instructions}
          </div>
        )}
      </div>

      <div className="p-3.5 sm:p-5">{children}</div>
    </div>
  );
}
