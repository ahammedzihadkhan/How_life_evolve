import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Globe,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';
import { getBerkeleyStructure } from '../content/loader';
import { useLanguage } from '../context/LanguageContext';
import { OneZoomExplorer } from './OneZoomExplorer';
import { PrimateTreeLab } from './labs/evolution/PrimateTreeLab';

export type TreeRoomTab = 'primer' | 'onezoom' | 'misinterpretations' | 'field-guide';

interface TreeRoomViewProps {
  initialTab?: TreeRoomTab;
  onSelectTab?: (tab: TreeRoomTab) => void;
  onGoHome: () => void;
  onOpenEvo101: (unitId?: string) => void;
  onOpenProof: () => void;
}

function InteractiveTreePrimerDiagram({ isBn }: { isBn: boolean }) {
  const [swivelTopNode, setSwivelTopNode] = useState(false);

  const tips = swivelTopNode
    ? ['A · Human', 'B · Chimp', 'C · Gorilla', 'D · Monkey']
    : ['B · Chimp', 'A · Human', 'C · Gorilla', 'D · Monkey'];

  return (
    <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="text-xs font-medium text-[var(--ink-primary)]">
            {isBn
              ? 'নোড ঘোরালেও কেন সাধারণ পূর্বপুরুষ কখনো বদলায় না'
              : 'How swiveling a tree node preserves common ancestry'}
          </div>
          <p className="text-[11px] text-[var(--ink-muted)]">
            {isBn
              ? 'দেখো ওপরের সারিতে মানুষ ও শিম্পাঞ্জির অবস্থান উল্টে দিলেও MRCA-1 নোড একই থাকে।'
              : 'Rotating the sister node swaps Human & Chimp left-to-right at the tips while keeping MRCA-1 identical.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSwivelTopNode((v) => !v)}
          className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--on-accent)',
          }}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>
            {isBn ? 'MRCA-1 নোড ঘোরাও' : 'Rotate MRCA-1 Node'}
          </span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 640 215"
          className="svg-unbounded w-full min-w-[500px]"
          role="img"
          aria-label="Phylogenetic tree anatomy diagram showing root, internal nodes, and free sister branch rotation"
        >
          {/* Time Arrow on Left */}
          <line
            x1="44"
            y1="185"
            x2="44"
            y2="34"
            stroke="var(--ink-muted)"
            strokeWidth="1.4"
          />
          <polygon points="44,26 39,36 49,36" fill="var(--ink-muted)" />
          <text
            x="34"
            y="112"
            fontSize="10"
            fill="var(--ink-muted)"
            transform="rotate(-90 34 112)"
            textAnchor="middle"
          >
            {isBn ? 'সময় (অতীত -> বর্তমান)' : 'Time (Past -> Present)'}
          </text>

          {/* Root -> MRCA-3 */}
          <line
            x1="340"
            y1="196"
            x2="340"
            y2="164"
            stroke="var(--accent)"
            strokeWidth="3"
          />
          {/* Root -> D (Monkey) & Ancestor of Apes (MRCA-2) */}
          <polyline
            points="340,164 530,164 530,44"
            fill="none"
            stroke="var(--ink-muted)"
            strokeWidth="2.4"
          />
          <polyline
            points="340,164 260,164 260,120"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
          />

          {/* MRCA-2 -> C (Gorilla) & MRCA-1 (Human-Chimp) */}
          <polyline
            points="260,120 390,120 390,44"
            fill="none"
            stroke="var(--semantic-warn)"
            strokeWidth="2.5"
          />
          <polyline
            points="260,120 185,120 185,78"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
          />

          {/* MRCA-1 -> Sister Tips (Human & Chimp) */}
          <polyline
            points="185,78 115,78 115,44"
            fill="none"
            stroke="var(--semantic-pos)"
            strokeWidth="2.8"
          />
          <polyline
            points="185,78 255,78 255,44"
            fill="none"
            stroke="var(--semantic-pos)"
            strokeWidth="2.8"
          />

          {/* Tip Labels */}
          {[115, 255, 390, 530].map((tx, idx) => (
            <g key={tx}>
              <circle
                cx={tx}
                cy="42"
                r="5.5"
                fill={idx < 2 ? 'var(--semantic-pos)' : idx === 2 ? 'var(--semantic-warn)' : 'var(--ink-muted)'}
              />
              <text
                x={tx}
                y="24"
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="600"
                fill="var(--ink-primary)"
              >
                {tips[idx]}
              </text>
            </g>
          ))}

          {/* Annotated Nodes */}
          <circle cx="185" cy="78" r="6" fill="var(--accent)" stroke="var(--bg-card)" strokeWidth="2" />
          <text x="196" y="93" fontSize="10" fontWeight="600" fill="var(--accent-ink)">
            MRCA-1 ({swivelTopNode ? 'Swiveled' : 'Default'})
          </text>

          <circle cx="260" cy="120" r="5" fill="var(--accent)" />
          <text x="270" y="135" fontSize="10" fill="var(--ink-secondary)">
            MRCA-2
          </text>

          <circle cx="340" cy="164" r="5" fill="var(--accent)" />
          <text x="350" y="179" fontSize="10" fill="var(--ink-secondary)">
            {isBn ? 'মূল শিকড় (Root / MRCA-3)' : 'Root (Shared Ancestor MRCA-3)'}
          </text>
        </svg>
      </div>
    </div>
  );
}

function FieldGuideMiniTree({ styleId }: { styleId: string }) {
  if (styleId === 'rectangular') {
    return (
      <svg viewBox="0 0 140 72" className="w-32 h-16 shrink-0" aria-hidden="true">
        <path
          d="M12 42 H44 M44 20 V62 M44 20 H88 M88 10 V30 M88 10 H126 M88 30 H126 M44 62 H126"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
        />
      </svg>
    );
  }
  if (styleId === 'diagonal') {
    return (
      <svg viewBox="0 0 140 72" className="w-32 h-16 shrink-0" aria-hidden="true">
        <path
          d="M22 62 L98 12 M44 48 L22 12 M68 32 L48 12 M86 20 L114 12"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (styleId === 'circular') {
    return (
      <svg viewBox="0 0 140 72" className="w-32 h-16 shrink-0" aria-hidden="true">
        <circle cx="70" cy="36" r="24" fill="none" stroke="var(--hairline-strong)" strokeWidth="1" strokeDasharray="3 3" />
        {[0, 45, 90, 145, 200, 255, 310].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1="70"
              y1="36"
              x2={70 + Math.cos(rad) * 24}
              y2={36 + Math.sin(rad) * 24}
              stroke="var(--accent)"
              strokeWidth="1.8"
            />
          );
        })}
        <circle cx="70" cy="36" r="4" fill="var(--accent)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 140 72" className="w-32 h-16 shrink-0" aria-hidden="true">
      <path
        d="M70 64 V40 M70 40 L46 22 M70 40 L94 22 M46 22 L32 10 M46 22 L58 10 M94 22 L82 10 M94 22 L108 10"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="32" cy="10" r="3" fill="var(--semantic-pos)" />
      <circle cx="58" cy="10" r="3" fill="var(--semantic-pos)" />
      <circle cx="82" cy="10" r="3" fill="var(--semantic-warn)" />
      <circle cx="108" cy="10" r="3" fill="var(--semantic-pos)" />
    </svg>
  );
}

export function TreeRoomView({
  initialTab = 'primer',
  onSelectTab,
  onGoHome,
  onOpenEvo101,
  onOpenProof,
}: TreeRoomViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<TreeRoomTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const { treeRoom } = getBerkeleyStructure(lang);

  const changeTab = (next: TreeRoomTab) => {
    setTab(next);
    onSelectTab?.(next);
  };

  const tabs: Array<{ id: TreeRoomTab; en: string; bn: string }> = [
    {
      id: 'primer',
      en: 'How to Read Trees',
      bn: 'বিবর্তন বৃক্ষের মূল পাঠ',
    },
    {
      id: 'onezoom',
      en: 'OneZoom Life Tree (2.2M Species)',
      bn: 'OneZoom প্রাণবৃক্ষ (২২ লাখ প্রজাতি)',
    },
    {
      id: 'misinterpretations',
      en: 'Tree Misinterpretations + 40 Ma Tree',
      bn: 'ভুল ব্যাখ্যা ও প্রাইমেট বৃক্ষ',
    },
    {
      id: 'field-guide',
      en: 'Field Guide',
      bn: 'ফিল্ড গাইড',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1180px] px-2.5 py-3.5 sm:px-6 sm:py-8 space-y-5 sm:space-y-6 chapter-enter">
      <header className="surface-card rounded-[16px] p-3.5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isBn ? 'হোমপেজ (সিমুলেশন)' : 'Home (Live Simulators)'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenEvo101('history')}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
            >
              <span>{isBn ? 'বিবর্তন ১০১ · প্রাণের ইতিহাস' : 'Evo 101 · History of Life'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenProof}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
            >
              <span>{isBn ? 'প্রমাণ ও ল্যাব' : 'Proof & Labs'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-[11px] font-code text-[var(--accent-ink)]">
            <span aria-hidden="true" className="h-3 w-[2px] rounded-full bg-[var(--accent)]" />
            <GitBranch className="h-3.5 w-3.5" />
            <span>
              {isBn
                ? 'ট্রি রুম ও OneZoom প্রাণবৃক্ষ'
                : 'The Tree Room & OneZoom Life Tree'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {isBn
              ? 'বিবর্তন বৃক্ষ পড়ার সহজ নিয়ম ও ভুল ধারণা চেনার উপায়'
              : 'How to read evolutionary family trees and avoid ladder myths'}
          </h1>
          <p className="max-w-[74ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
            {isBn
              ? 'বিবর্তনের মই নয় বরং শাখাবৃক্ষ পড়তে শিখুন: কীভাবে নোড ঘোরাতে হয়, প্রাইমেটদের সাধারণ পূর্বপুরুষ কীভাবে কাজ করে এবং OneZoom-এ ২২ লাখ প্রজাতি কীভাবে জুম করে দেখতে হয়।'
              : 'Learn how evolutionary trees represent common ancestry rather than progress ladders, avoid the four classic reading mistakes, and explore both our 40 Ma Primate Cladogram and the 2.2M-species OneZoom Tree of Life.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--hairline)]">
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => changeTab(item.id)}
                className="btn-transition rounded-[8px] px-3 py-1.5 text-xs font-medium"
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                    : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
                }
              >
                {isBn ? item.bn : item.en}
              </button>
            );
          })}
        </div>
      </header>

      {tab === 'primer' && (
        <section className="space-y-5">
          <div className="surface-card-lifted rounded-[16px] p-5 sm:p-6">
            <InteractiveTreePrimerDiagram isBn={isBn} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {treeRoom.primerSteps.map((step, i) => (
              <article
                key={step.id}
                className="surface-card rounded-[14px] p-5 space-y-2"
              >
                <div className="font-code text-[11px] text-[var(--accent-ink)]">
                  {isBn ? `নিয়ম ${i + 1}` : `Principle 0${i + 1}`}
                </div>
                <h2 className="font-display text-lg text-[var(--ink-primary)]">
                  {step.title}
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {step.detail}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === 'onezoom' && (
        <section className="surface-card-lifted rounded-[16px] p-4 sm:p-6">
          <OneZoomExplorer variant="embedded" />
        </section>
      )}

      {tab === 'misinterpretations' && (
        <section className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            {treeRoom.misinterpretations.map((item) => (
              <article
                key={item.id}
                className="surface-card rounded-[14px] p-5 space-y-3"
              >
                <div className="inline-flex items-center gap-1.5 font-code text-[11px] text-[var(--semantic-neg)]">
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{isBn ? 'সাধারণ ভুল ধারণা' : 'Common Misreading'}</span>
                </div>
                <h2 className="font-display text-base sm:text-lg text-[var(--ink-primary)]">
                  {item.title}
                </h2>
                <p className="rounded-[8px] bg-[var(--bg-raised)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
                  {item.wrongIdea}
                </p>
                <div className="flex items-start gap-2 rounded-[8px] bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--accent-ink)]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{item.correction}</span>
                </div>
              </article>
            ))}
          </div>

          <div className="surface-card-lifted rounded-[16px] p-5 sm:p-6">
            <PrimateTreeLab />
          </div>
        </section>
      )}

      {tab === 'field-guide' && (
        <section className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            {treeRoom.fieldGuideStyles.map((style) => (
              <article
                key={style.id}
                className="surface-card rounded-[14px] p-5 flex items-center gap-4"
              >
                <FieldGuideMiniTree styleId={style.id} />
                <div className="min-w-0 space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-code text-[var(--accent-ink)]">
                    <Globe className="h-3 w-3" />
                    <span>{isBn ? 'ট্রি স্টাইল' : 'Tree Topology'}</span>
                  </div>
                  <h2 className="font-display text-base text-[var(--ink-primary)]">
                    {style.name}
                  </h2>
                  <p className="text-xs text-[var(--ink-secondary)]">{style.bestFor}</p>
                  <p className="text-[11px] text-[var(--ink-muted)]">{style.readingTip}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-[14px] p-5">
            <div className="space-y-1">
              <div className="text-sm font-medium text-[var(--ink-primary)]">
                {isBn
                  ? '২২ লাখ প্রজাতির প্রাণবৃক্ষ ঘুরে দেখুন'
                  : 'Explore all 2.2 million species interactively'}
              </div>
              <p className="text-xs text-[var(--ink-secondary)]">
                {isBn
                  ? 'একই পেজের ভেতরে OneZoom প্রাণবৃক্ষ ট্যাবে গিয়ে পুরো গাছ জুম করে দেখুন।'
                  : 'Switch to the OneZoom Life Tree tab above to zoom across the full fractal Tree of Life.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => changeTab('onezoom')}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <Globe className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>{isBn ? 'OneZoom প্রাণবৃক্ষ খুলুন' : 'Open OneZoom Life Tree'}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
