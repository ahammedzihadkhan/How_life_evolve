import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Database,
  FileText,
  FlaskConical,
  GitBranch,
  GraduationCap,
  Layers,
  Network,
  ShieldCheck,
} from 'lucide-react';
import { getBerkeleyStructure } from '../content/loader';
import { useLanguage } from '../context/LanguageContext';
import type { ChapterData, TrackId, TrackMeta } from '../types/textbook';
import type { ProofSectionTab } from './EvolutionProofView';
import type { TreeRoomTab } from './TreeRoomView';

interface TeachLearnViewProps {
  tracks: TrackMeta[];
  chapters: ChapterData[];
  completedChapters: string[];
  onGoHome: () => void;
  onSelectTrack: (trackId: TrackId) => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenEvo101: (unitId?: string) => void;
  onOpenTreeRoom: (tab?: TreeRoomTab) => void;
  onOpenProof: (tab?: ProofSectionTab) => void;
  onOpenRoadmap: () => void;
  onOpenWorkbench: () => void;
  onOpenBlog: () => void;
}

export function TeachLearnView({
  tracks,
  chapters,
  completedChapters,
  onGoHome,
  onSelectTrack,
  onSelectChapter,
  onOpenEvo101,
  onOpenTreeRoom,
  onOpenProof,
  onOpenRoadmap,
  onOpenWorkbench,
  onOpenBlog,
}: TeachLearnViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const { teachLearn } = getBerkeleyStructure(lang);

  const runTarget = (target: string) => {
    switch (target) {
      case 'proof-stage0':
        onOpenProof('stage0');
        break;
      case 'proof-experiments':
        onOpenProof('experiments');
        break;
      case 'evo101-mechanisms':
        onOpenEvo101('mechanisms');
        break;
      case 'treeroom-misinterpretations':
        onOpenTreeRoom('misinterpretations');
        break;
      case 'roadmap':
        onOpenRoadmap();
        break;
      case 'workbench':
        onOpenWorkbench();
        break;
      default:
        onGoHome();
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1180px] px-2.5 py-3.5 sm:px-6 sm:py-8 space-y-5 sm:space-y-6 chapter-enter">
      {/* Header */}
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
              onClick={() => onOpenEvo101('intro')}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
            >
              <span>{isBn ? 'বিবর্তন ১০১' : 'Evolution 101'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenRoadmap}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>{isBn ? 'রোডম্যাপ' : 'Roadmap'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-[11px] font-code text-[var(--accent-ink)]">
            <span aria-hidden="true" className="h-3 w-[2px] rounded-full bg-[var(--accent)]" />
            <GraduationCap className="h-3.5 w-3.5" />
            <span>
              {isBn
                ? 'শেখানো ও শেখা · পাঠ্যক্রম নির্দেশিকা ও ডেটা ল্যাব'
                : 'Teach & Learn · Curriculum Guides, Conceptual Framework & Digging Data'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {isBn
              ? 'সব বয়স ও স্তরের জন্য বিবর্তন, জীববিজ্ঞান ও গবেষণা শেখার মঞ্চ'
              : 'Teach & Learn Evolution, Biology, and Quantitative Bioinformetrics'}
          </h1>
          <p className="max-w-[74ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
            {isBn
              ? 'একদম শুরু থেকে গবেষক পর্যায় পর্যন্ত ধাপে ধাপে শেখার গাইড, মূল ধারণা কাঠামো, হাতেকলমে Digging Data অনুশীলন এবং সব ৫টি বইয়ে সরাসরি প্রবেশ।'
              : 'Structured teaching pathways, a five-pillar conceptual framework, Digging Data investigations powered by live experiments and OpenAlex APIs, and instant access to all five interactive volumes.'}
          </p>
        </div>
      </header>

      {/* Level-Based Teaching & Study Guides */}
      <section className="space-y-3">
        <h2 className="font-display text-lg text-[var(--ink-primary)]">
          {isBn
            ? 'স্তর অনুযায়ী শেখা ও পড়ানোর গাইড'
            : 'Teaching & Study Guides by Level'}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {teachLearn.levelGuides.map((guide) => (
            <article
              key={guide.id}
              className="surface-card-lifted rounded-[14px] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="font-code text-[11px] text-[var(--accent-ink)]">
                  {guide.duration}
                </div>
                <h3 className="font-display text-base text-[var(--ink-primary)]">
                  {guide.audience}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {guide.goal}
                </p>
              </div>
              <button
                type="button"
                onClick={() => runTarget(guide.actionTarget)}
                className="btn-transition inline-flex items-center justify-between gap-2 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2 text-xs font-medium text-[var(--accent-ink)] hover:border-[var(--accent)]"
              >
                <span>{guide.actionLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Conceptual Framework */}
      <section className="surface-card rounded-[16px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--hairline)]">
          <div className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-primary)]">
            <Layers className="h-4 w-4 text-[var(--accent)]" />
            <span>{isBn ? 'মূল ধারণা কাঠামো (Conceptual Framework)' : 'Conceptual Framework (5 Big Ideas)'}</span>
          </div>
          <button
            type="button"
            onClick={() => onOpenProof('myths')}
            className="btn-transition inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{isBn ? '১০টি ভুল ধারণার জবাব' : 'Misconceptions & 10 Myths'}</span>
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-5">
          {teachLearn.conceptualFramework.map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => onSelectChapter(item.chapterId)}
              className="btn-transition flex flex-col justify-between gap-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3.5 text-left hover:border-[var(--accent)]"
            >
              <div className="space-y-1">
                <div className="font-code text-xs font-medium text-[var(--accent-ink)]">
                  {item.num}
                </div>
                <div className="text-xs font-medium text-[var(--ink-primary)] leading-snug">
                  {item.title}
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                  {item.detail}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 font-code text-[10px] text-[var(--accent-ink)]">
                <span>{isBn ? 'অধ্যায় খোলো' : 'Open chapter'}</span>
                <ArrowRight className="h-2.5 w-2.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Digging Data Investigations */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn ? 'হাতেকলমে ডেটা অনুসন্ধান (Digging Data)' : 'Digging Data Investigations'}
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {teachLearn.diggingDataActivities.map((act) => (
            <article
              key={act.id}
              className="surface-card rounded-[14px] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="font-code text-[11px] text-[var(--accent-ink)]">
                  {act.metric}
                </div>
                <h3 className="font-display text-base text-[var(--ink-primary)]">
                  {act.title}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {act.question}
                </p>
              </div>
              <button
                type="button"
                onClick={() => runTarget(act.target)}
                className="btn-transition inline-flex items-center justify-between gap-1.5 rounded-[8px] px-3 py-2 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--on-accent)',
                }}
              >
                <span>{act.actionLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Resource Shortcuts + All 5 Volumes */}
      <section className="surface-card rounded-[16px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--hairline)]">
          <h2 className="font-display text-base text-[var(--ink-primary)]">
            {isBn ? 'পূর্ণাঙ্গ গ্রন্থাগার ও ৫ খণ্ডের বই' : 'Teaching Library & All 5 Volumes'}
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenProof('glossary')}
              className="btn-transition inline-flex items-center gap-1 rounded-[8px] border border-[var(--hairline)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <BookOpen className="h-3 w-3 text-[var(--accent)]" />
              <span>{isBn ? 'সহজ শব্দকোষ' : 'Glossary'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenTreeRoom('primer')}
              className="btn-transition inline-flex items-center gap-1 rounded-[8px] border border-[var(--hairline)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <GitBranch className="h-3 w-3 text-[var(--accent)]" />
              <span>{isBn ? 'ট্রি রুম' : 'The Tree Room'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenBlog}
              className="btn-transition inline-flex items-center gap-1 rounded-[8px] border border-[var(--hairline)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <FileText className="h-3 w-3 text-[var(--accent)]" />
              <span>{isBn ? 'বিবর্তন ব্লগ ও সংবাদ' : 'Evo News & Blog'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenWorkbench}
              className="btn-transition inline-flex items-center gap-1 rounded-[8px] border border-[var(--hairline)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <Network className="h-3 w-3 text-[var(--accent)]" />
              <span>{isBn ? 'ডেটা ওয়ার্কবেঞ্চ' : 'Data Workbench'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenProof('experiments')}
              className="btn-transition inline-flex items-center gap-1 rounded-[8px] border border-[var(--hairline)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <FlaskConical className="h-3 w-3 text-[var(--accent)]" />
              <span>{isBn ? 'সব লাইভ ল্যাব' : 'All Proof Labs'}</span>
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {tracks.map((track, idx) => {
            const list = chapters.filter((c) => c.trackId === track.id);
            const done = list.filter((c) => completedChapters.includes(c.id)).length;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectTrack(track.id)}
                className="btn-transition rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 text-left hover:border-[var(--accent)] space-y-1"
              >
                <div className="flex items-center justify-between font-code text-[11px] text-[var(--accent-ink)]">
                  <span>{isBn ? `খণ্ড ${idx + 1}` : `Vol. ${idx + 1}`}</span>
                  <span className="tabular-nums text-[var(--ink-muted)]">
                    {done}/{list.length}
                  </span>
                </div>
                <div className="text-xs font-medium text-[var(--ink-primary)] line-clamp-1">
                  {isBn ? track.title : track.englishTitle}
                </div>
                <p className="text-[11px] text-[var(--ink-muted)] line-clamp-2">
                  {track.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
