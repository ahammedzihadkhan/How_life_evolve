import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, FlaskConical } from 'lucide-react';
import type { EvolutionMyth } from '../content/loader';
import { useLanguage } from '../context/LanguageContext';
import { CollapsibleDropdown } from './CollapsibleDropdown';
import { EvoDiagram } from './diagrams';
import { num } from './diagrams/kit';
import { QuickCheck } from './QuickCheck';

const STORE = 'hle_myths_busted';
const LAB_FOR: Record<string, { en: string; bn: string }> = {
  'monkeys-still-here': { en: 'Open the primate tree lab', bn: 'প্রাইমেট বৃক্ষ ল্যাব খোলো' },
  'never-observed': { en: "Open Lenski's 75,000-generation lab", bn: 'লেনস্কির ৭৫,০০০ প্রজন্মের ল্যাব খোলো' },
  'does-not-affect-daily-life': { en: 'Open the antibiotic resistance lab', bn: 'অ্যান্টিবায়োটিক প্রতিরোধ ল্যাব খোলো' },
};

function loadBusted(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(STORE) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function MythBuster({ myths, onOpenLab }: { myths: EvolutionMyth[]; onOpenLab: () => void }) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [busted, setBusted] = useState<string[]>(loadBusted);
  const [open, setOpen] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const myth = myths[idx];
  const answered = open.includes(myth.id);
  const score = myths.filter((m) => busted.includes(m.id)).length;
  const lab = LAB_FOR[myth.id];

  const go = (i: number) => {
    setIdx(i);
    document.getElementById('myth-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const answer = (right: boolean) => {
    setOpen((o) => (o.includes(myth.id) ? o : [...o, myth.id]));
    if (!right || busted.includes(myth.id)) return;
    const next = [...busted, myth.id];
    setBusted(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      // Private browsing: the score simply lasts until the page closes.
    }
  };

  return (
    <section className="space-y-5">
      <header className="space-y-3">
        <h2 className="text-[22px] font-medium text-[var(--ink-primary)]">
          {isBn ? 'মিথ বাস্টার' : 'Myth Buster'}
        </h2>
        <p className="max-w-[680px] text-[15px] text-[var(--ink-secondary)]">
          {isBn
            ? 'দশটা কথা প্রায়ই শোনা যায়, দশটাই ভুল। আগে নিজে উত্তর দাও, তারপর ছবিটা নেড়েচেড়ে দেখো কেন ভুল।'
            : "Ten things people often say about evolution, all of them wrong. Answer first, then play with the diagram and find out why."}
        </p>
        <div className="flex items-center gap-3">
          <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--bg-deep)]">
            <div
              className="h-full rounded-full bg-[var(--accent)]"
              style={{ width: `${(score / myths.length) * 100}%`, transition: 'width 500ms' }}
            />
          </div>
          <span className="shrink-0 text-[14px] font-medium text-[var(--ink-primary)]">
            {isBn ? `${num(score, true)}/${num(myths.length, true)} ভাঙা হয়েছে` : `${score} of ${myths.length} busted`}
          </span>
        </div>
        <ol className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {myths.map((m, i) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setIdx(i)}
                aria-current={i === idx ? 'step' : undefined}
                aria-label={`${m.myth}${busted.includes(m.id) ? (isBn ? ' (ভাঙা হয়েছে)' : ' (busted)') : ''}`}
                className="btn-transition flex h-11 w-full items-center justify-center rounded-[9px] border text-[14px] font-medium text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                style={{
                  borderColor: i === idx ? 'var(--accent)' : 'var(--hairline-strong)',
                  borderWidth: i === idx ? 2 : 1,
                  backgroundColor: busted.includes(m.id) ? 'var(--accent-soft)' : 'var(--bg-card)',
                }}
              >
                {busted.includes(m.id) ? <Check className="h-4 w-4 text-[var(--accent)]" /> : num(i + 1, isBn)}
              </button>
            </li>
          ))}
        </ol>
      </header>

      <article
        key={myth.id}
        id="myth-card"
        className="chapter-enter surface-card scroll-mt-24 space-y-5 rounded-[16px] p-4 sm:p-6"
      >
        <div className="space-y-1">
          <p className="text-[13px] font-medium text-[var(--semantic-neg)]">
            {isBn ? `মিথ ${num(idx + 1, true)}` : `Myth ${idx + 1}`}
          </p>
          <h3 className="text-[20px] font-medium text-[var(--ink-primary)] sm:text-[24px]">{myth.myth}</h3>
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <QuickCheck
            key={`${myth.id}-${lang}`}
            item={myth.check}
            label={isBn ? 'তোমার কী মনে হয়?' : 'What do you think?'}
            isBn={isBn}
            onAnswer={answer}
          />
          <div className="min-w-0 space-y-3">
            <p className="text-[15px] text-[var(--ink-secondary)]">
              <strong className="text-[var(--ink-primary)]">{isBn ? 'করে দেখো। ' : 'Try it. '}</strong>
              {myth.tryIt}
            </p>
            <EvoDiagram id={myth.visual} isBn={isBn} />
          </div>
        </div>

        {answered ? (
          <div className="chapter-enter space-y-4">
            <p className="rounded-[12px] bg-[var(--accent-soft)] p-4 text-[16px] font-medium text-[var(--ink-primary)]">
              {myth.shortAnswer}
            </p>
            <p className="max-w-[760px] text-[16px] text-[var(--ink-secondary)]">{myth.evidenceStory}</p>

            {myth.photo && (
              <figure className="overflow-hidden rounded-[12px] border border-[var(--hairline)]">
                <img src={myth.photo.src} alt={myth.photo.alt} loading="lazy" className="max-h-[320px] w-full object-cover" />
                <figcaption className="space-y-1 p-3 text-[13px] text-[var(--ink-secondary)]">
                  <p>{myth.photo.caption}</p>
                  <p className="text-[var(--ink-muted)]">{myth.photo.credit}</p>
                </figcaption>
              </figure>
            )}

            {myth.realLifeExamples && (
              <div className="grid gap-3 sm:grid-cols-2">
                {myth.realLifeExamples.map((ex) => (
                  <div key={ex.title} className="min-w-0 space-y-1 rounded-[12px] border border-[var(--hairline-strong)] p-4">
                    <div className="text-[13px] text-[var(--accent-ink)]">{ex.domain}</div>
                    <h4 className="text-[15px] font-medium text-[var(--ink-primary)]">{ex.title}</h4>
                    <p className="text-[14px] text-[var(--ink-secondary)]">{ex.detail}</p>
                  </div>
                ))}
              </div>
            )}

            {lab && (
              <button
                type="button"
                onClick={onOpenLab}
                className="btn-transition inline-flex min-h-10 items-center gap-1.5 rounded-[8px] border border-[var(--hairline-strong)] px-3.5 py-2 text-[13px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
              >
                <FlaskConical className="h-4 w-4 text-[var(--accent)]" />
                {isBn ? lab.bn : lab.en}
              </button>
            )}

            <CollapsibleDropdown compact label={isBn ? 'তথ্যসূত্র' : 'Sources'} countLabel={String(myth.citations.length)}>
              <ol className="space-y-2 text-[13px] text-[var(--ink-secondary)]">
                {myth.citations.map((c) => (
                  <li key={c.num} className="break-words">
                    [{c.num}]{' '}
                    <a href={c.url} target="_blank" rel="noreferrer" className="text-[var(--accent-ink)] underline">
                      {c.text}
                    </a>
                  </li>
                ))}
              </ol>
            </CollapsibleDropdown>
          </div>
        ) : (
          <p className="text-[14px] text-[var(--ink-muted)]">
            {isBn ? 'একটা উত্তর বেছে নিলে পুরো গল্পটা খুলবে।' : 'Pick an answer to open the full story.'}
          </p>
        )}

        <nav className="flex flex-wrap justify-between gap-3 border-t border-[var(--hairline)] pt-4">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => go(idx - 1)}
            className="btn-transition inline-flex min-h-10 items-center gap-1.5 rounded-[8px] border border-[var(--hairline-strong)] px-3.5 py-2 text-[13px] font-medium text-[var(--ink-primary)] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            {isBn ? 'আগের মিথ' : 'Previous myth'}
          </button>
          <button
            type="button"
            onClick={() => go((idx + 1) % myths.length)}
            className="btn-transition inline-flex min-h-10 items-center gap-1.5 rounded-[8px] px-4 py-2 text-[13px] font-medium"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            {idx === myths.length - 1 ? (isBn ? 'শুরু থেকে' : 'Back to the first') : isBn ? 'পরের মিথ' : 'Next myth'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </nav>
      </article>
    </section>
  );
}
