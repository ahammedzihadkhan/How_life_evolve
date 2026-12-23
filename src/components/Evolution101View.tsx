import { ArrowLeft, ArrowRight, Check, FlaskConical } from 'lucide-react';
import { getEvo101Units, type Evo101Unit } from '../content/loader';
import { useLanguage } from '../context/LanguageContext';
import type { ChapterData } from '../types/textbook';
import { CollapsibleDropdown } from './CollapsibleDropdown';
import { EvoDiagram } from './diagrams';
import type { ProofSectionTab } from './EvolutionProofView';
import { QuickCheck } from './QuickCheck';
import { VoiceReaderBar } from './VoiceReaderBar';

interface Evolution101ViewProps {
  unitId: string;
  onSelectUnit: (unitId: string) => void;
  completedChapters: string[];
  onToggleComplete: (chapterId: string) => void;
  chapters: ChapterData[];
  onGoHome: () => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenTreeRoom: (tab?: 'primer' | 'misinterpretations' | 'field-guide') => void;
  onOpenProof: (tab?: ProofSectionTab) => void;
  onOpenOneZoom: () => void;
  onOpenBooks?: () => void;
}

const LAB_LABELS: Partial<Record<Evo101Unit['labTarget'], { en: string; bn: string }>> = {
  primate: { en: 'Open the Tree Room', bn: 'ট্রি রুম খোলো' },
  ltee: { en: 'Run the 75,000-generation lab', bn: '৭৫,০০০ প্রজন্মের ল্যাব চালাও' },
  antibiotic: { en: 'Run the antibiotic resistance lab', bn: 'অ্যান্টিবায়োটিক প্রতিরোধ ল্যাব চালাও' },
  typo: { en: 'Open the DNA typo lab', bn: 'ডিএনএ টাইপো ল্যাব খোলো' },
  onezoom: { en: 'Explore the OneZoom tree of life', bn: 'OneZoom প্রাণবৃক্ষ ঘুরে দেখো' },
};

const unitText = (u: Evo101Unit) =>
  [u.title, u.summary, ...u.sections.flatMap((s) => [s.title, ...s.body]), u.keyIdea].join(' ');

export function Evolution101View({
  unitId,
  onSelectUnit,
  completedChapters,
  onToggleComplete,
  chapters,
  onGoHome,
  onSelectChapter,
  onOpenTreeRoom,
  onOpenProof,
  onOpenOneZoom,
  onOpenBooks,
}: Evolution101ViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const units = getEvo101Units(lang);
  const idx = Math.max(0, units.findIndex((u) => u.id === unitId));
  const unit = units[idx];
  const prev = units[idx - 1];
  const next = units[idx + 1];
  const doneId = `evo101:${unit.id}`;
  const isDone = completedChapters.includes(doneId);
  const lab = LAB_LABELS[unit.labTarget];
  const related = unit.chapterIds.flatMap((id) => chapters.find((c) => c.id === id) ?? []);

  const openLab = () => {
    if (unit.labTarget === 'primate') onOpenTreeRoom('misinterpretations');
    else if (unit.labTarget === 'onezoom') onOpenOneZoom();
    else onOpenProof('experiments');
  };

  const linkBtn =
    'btn-transition inline-flex min-h-10 items-center gap-1.5 rounded-[8px] border border-[var(--hairline-strong)] px-3.5 py-2 text-left text-[13px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]';
  const h2 = 'scroll-mt-24 text-[20px] font-medium text-[var(--ink-primary)]';

  return (
    <article key={unit.id} className="chapter-enter mx-auto w-full max-w-[820px] space-y-9 px-4 py-6 sm:px-6 sm:py-8">
      <header className="space-y-3">
        <nav className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[var(--ink-muted)]">
          <button type="button" onClick={onGoHome} className="underline hover:text-[var(--ink-primary)]">
            {isBn ? 'প্রচ্ছদ' : 'Home'}
          </button>
          <span aria-hidden="true">/</span>
          {onOpenBooks && (
            <>
              <button type="button" onClick={onOpenBooks} className="underline hover:text-[var(--ink-primary)]">
                {isBn ? 'বই ও কোর্স' : 'Books'}
              </button>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span>
            {isBn ? `বিবর্তন ১০১ · পাঠ ${idx + 1} / ${units.length} · ${unit.minutes} মিনিট` : `Evolution 101 · Lesson ${idx + 1} of ${units.length} · ${unit.minutes} min read`}
          </span>
        </nav>
        <h1 className="text-[28px] font-medium text-[var(--ink-primary)] sm:text-[32px]">{unit.title}</h1>
        <p className="text-[16px] text-[var(--ink-muted)]">{unit.subtitle}</p>
        <p className="text-[17px] text-[var(--ink-secondary)]">{unit.summary}</p>
        <VoiceReaderBar
          sourceId={`evo101-${unit.id}`}
          defaultVoiceLang={isBn ? 'bn' : 'en'}
          getTextBn={() => unitText(getEvo101Units('bn')[idx])}
          getTextEn={() => unitText(getEvo101Units('en')[idx])}
        />
      </header>

      {unit.sections.map((s, i) => (
        <section key={s.id} className="space-y-4">
          <h2 id={s.id} className={h2}>{s.title}</h2>
          {s.body.map((p) => (
            <p key={p} className="text-[16px] text-[var(--ink-secondary)]">{p}</p>
          ))}
          {s.visual && <EvoDiagram id={s.visual} isBn={isBn} />}
          {i === 1 && unit.photo && (
            <figure className="space-y-2">
              <img src={unit.photo.src} alt={unit.photo.alt} loading="lazy" className="max-h-[440px] w-full rounded-[14px] object-cover object-[50%_15%]" />
              <figcaption className="text-[13px] text-[var(--ink-muted)]">
                {unit.photo.caption}{' '}
                <a href={unit.photo.url} target="_blank" rel="noreferrer" className="underline">
                  {isBn ? 'ছবি' : 'Photo'}: {unit.photo.author}, {unit.photo.license}, Wikimedia Commons
                </a>
              </figcaption>
            </figure>
          )}
        </section>
      ))}

      <section className="space-y-4">
        <h2 id="evo101-words" className={h2}>{isBn ? 'মনে রাখার মতো' : 'Worth remembering'}</h2>
        <p className="rounded-[12px] bg-[var(--accent-soft)] p-4 text-[16px] font-medium text-[var(--ink-primary)]">{unit.keyIdea}</p>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {unit.keyWords.map((w) => (
            <div key={w.term} className="min-w-0">
              <dt className="text-[15px] font-medium text-[var(--ink-primary)]">{w.term}</dt>
              <dd className="text-[14px] text-[var(--ink-secondary)]">{w.meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-4">
        <h2 id="evo101-check" className={h2}>{isBn ? 'নিজেকে যাচাই করো' : 'Check yourself'}</h2>
        {unit.check.map((c, i) => (
          <QuickCheck key={`${unit.id}-${lang}-${i}`} item={c} label={isBn ? `প্রশ্ন ${['১', '২', '৩'][i]}` : `Question ${i + 1}`} isBn={isBn} />
        ))}
        <button
          type="button"
          onClick={() => onToggleComplete(doneId)}
          aria-pressed={isDone}
          className={linkBtn}
          style={isDone ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)' } : undefined}
        >
          <Check className="h-4 w-4 text-[var(--accent)]" />
          {isDone ? (isBn ? 'শেষ হয়েছে' : 'Finished') : isBn ? 'পাঠ শেষ বলে দাগ দাও' : 'Mark lesson as finished'}
        </button>
      </section>

      <section className="space-y-3">
        <h2 id="evo101-more" className={h2}>{isBn ? 'আরও গভীরে' : 'Go further'}</h2>
        <div className="flex flex-wrap gap-2">
          {lab && (
            <button type="button" onClick={openLab} className={linkBtn}>
              <FlaskConical className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              {isBn ? lab.bn : lab.en}
            </button>
          )}
          {related.map((c) => (
            <button key={c.id} type="button" onClick={() => onSelectChapter(c.id)} className={linkBtn}>
              {isBn ? 'অধ্যায়' : 'Chapter'}: {c.shortTitle}
            </button>
          ))}
        </div>
        <CollapsibleDropdown compact label={isBn ? 'তথ্যসূত্র' : 'Sources'} countLabel={String(unit.citations.length)}>
          <ol className="space-y-2 text-[13px] text-[var(--ink-secondary)]">
            {unit.citations.map((c) => (
              <li key={c.num} className="break-words">
                [{c.num}]{' '}
                <a href={c.url} target="_blank" rel="noreferrer" className="text-[var(--accent-ink)] underline">{c.text}</a>
              </li>
            ))}
          </ol>
        </CollapsibleDropdown>
      </section>

      <nav className="flex flex-wrap items-stretch justify-between gap-3 border-t border-[var(--hairline)] pt-5">
        {prev ? (
          <button type="button" onClick={() => onSelectUnit(prev.id)} className={linkBtn}>
            <ArrowLeft className="h-4 w-4 shrink-0" />
            {prev.shortTitle}
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={() => (next ? onSelectUnit(next.id) : onOpenProof('myths'))}
          className="btn-transition inline-flex min-h-10 items-center gap-1.5 rounded-[8px] px-4 py-2 text-left text-[13px] font-medium"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
        >
          {next ? `${isBn ? 'পরের পাঠ' : 'Next'}: ${next.shortTitle}` : isBn ? 'মিথ বাস্টারে যাও' : 'Go to the Myth Buster'}
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </nav>
    </article>
  );
}
