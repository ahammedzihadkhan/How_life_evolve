import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Flame,
  MessageCircle,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  EVOLUTION_GOSSIP_ORDER,
  EVOLUTION_GOSSIP_STORIES,
  type GossipTopicId,
} from '../data/evolutionGossipStories';

interface EvolutionGossipViewProps {
  topicId: GossipTopicId;
  onSelectTopic: (id: GossipTopicId) => void;
  onBackToSim: () => void;
  onOpenChapter: (chapterId: string) => void;
}

export function EvolutionGossipView({
  topicId,
  onSelectTopic,
  onBackToSim,
  onOpenChapter,
}: EvolutionGossipViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const currentIdx = Math.max(0, EVOLUTION_GOSSIP_ORDER.indexOf(topicId));
  const resolvedId = EVOLUTION_GOSSIP_ORDER[currentIdx] ?? 'genetic-drift';
  const story = EVOLUTION_GOSSIP_STORIES[resolvedId];
  const prevId = currentIdx > 0 ? EVOLUTION_GOSSIP_ORDER[currentIdx - 1] : null;
  const nextId =
    currentIdx < EVOLUTION_GOSSIP_ORDER.length - 1
      ? EVOLUTION_GOSSIP_ORDER[currentIdx + 1]
      : null;

  const badge = isBn ? story.badgeBn : story.badgeEn;
  const title = isBn ? story.titleBn : story.titleEn;
  const subtitle = isBn ? story.subtitleBn : story.subtitleEn;
  const hook = isBn ? story.hookBn : story.hookEn;
  const teaParagraphs = isBn ? story.teaParagraphsBn : story.teaParagraphsEn;
  const receiptTitle = isBn ? story.realWorldReceiptTitleBn : story.realWorldReceiptTitleEn;
  const receiptBody = isBn ? story.realWorldReceiptBn : story.realWorldReceiptEn;
  const ruleLabel = isBn ? story.whisperedRuleLabelBn : story.whisperedRuleLabelEn;
  const ruleBody = isBn ? story.whisperedRuleBn : story.whisperedRuleEn;
  const rumor = isBn ? story.rumorBusterRumorBn : story.rumorBusterRumorEn;
  const truth = isBn ? story.rumorBusterTruthBn : story.rumorBusterTruthEn;
  const chapterLabel = isBn ? story.relatedChapterLabelBn : story.relatedChapterLabelEn;

  return (
    <div className="mx-auto max-w-[960px] space-y-6 pb-14">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToSim}
          className="btn-transition inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.8} />
          <span>{isBn ? 'বিটল সিমুলেশনে ফিরে যাও' : 'Back to Beetle Simulation'}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenChapter(story.relatedChapterId)}
          className="btn-transition inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-medium"
          style={{
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--accent-ink)',
          }}
        >
          <BookOpen className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>{chapterLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
        </button>
      </div>

      {/* 6-Story Topic Switcher Strip */}
      <nav
        aria-label={isBn ? 'বিবর্তন গসিপ গল্পসমূহ' : 'Evolution story topics'}
        className="surface-card rounded-[14px] p-2.5 flex flex-wrap gap-1.5"
      >
        {EVOLUTION_GOSSIP_ORDER.map((id, idx) => {
          const item = EVOLUTION_GOSSIP_STORIES[id];
          const active = id === resolvedId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTopic(id)}
              aria-current={active ? 'page' : undefined}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-medium"
              style={
                active
                  ? {
                      backgroundColor: 'var(--accent)',
                      color: 'var(--on-accent)',
                    }
                  : {
                      backgroundColor: 'var(--bg-raised)',
                      color: 'var(--ink-secondary)',
                    }
              }
            >
              <span className="font-code text-[10px] opacity-80 tabular-nums">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span>{isBn ? item.shortLabelBn : item.shortLabelEn}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Editorial Story Plate */}
      <article className="surface-card-lifted specimen-grid-bg rounded-[18px] p-5 sm:p-8 space-y-6">
        <header className="space-y-3 pb-5 border-b border-[var(--hairline)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-amber-soft)] px-3 py-1 text-[11px] font-medium text-[var(--accent-amber)]">
              <Flame className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>{badge}</span>
            </div>

            <div className="inline-flex items-center gap-1.5 font-code text-xs text-[var(--ink-muted)] tabular-nums">
              <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>
                {story.readMinutes} {isBn ? 'মিনিট পড়া' : 'min read'}
              </span>
            </div>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl leading-snug text-[var(--ink-primary)]">
            {title}
          </h1>

          <p className="prose-reading text-sm sm:text-base text-[var(--ink-secondary)]">
            {subtitle}
          </p>
        </header>

        {/* Conversational Lead / Hook */}
        <section className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)]">
            <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>{isBn ? 'মূল কথা' : 'The short version'}</span>
          </div>
          <p className="prose-reading text-justify text-sm sm:text-[15.5px] font-medium text-[var(--ink-primary)]">
            {hook}
          </p>
        </section>

        {/* Juicy Justified Story Body */}
        <div className="space-y-4">
          {teaParagraphs.map((para, idx) => (
            <p
              key={idx}
              className="prose-reading text-justify text-sm sm:text-[15.5px] text-[var(--ink-secondary)]"
            >
              {para}
            </p>
          ))}
        </div>

        {/* Real-World Nature Receipt */}
        <section
          className="surface-tonal rounded-[14px] p-4 sm:p-5 space-y-2 border-l-4"
          style={{ borderLeftColor: 'var(--accent-amber)' }}
        >
          <div className="font-code text-[11px] font-medium text-[var(--accent-amber)]">
            {isBn ? 'বাস্তব উদাহরণ' : 'Real-world example'}
          </div>
          <h2 className="font-display text-base sm:text-lg text-[var(--ink-primary)]">
            {receiptTitle}
          </h2>
          <p className="prose-reading text-justify text-xs sm:text-sm text-[var(--ink-secondary)]">
            {receiptBody}
          </p>
        </section>

        {/* Rule + Myth Buster Pair */}
        <div className="grid gap-4 md:grid-cols-2">
          <section className="surface-card rounded-[14px] p-4 sm:p-5 space-y-2">
            <div className="inline-flex items-center gap-1.5 font-code text-[11px] font-medium text-[var(--accent-ink)]">
              <Scale className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>{ruleLabel}</span>
            </div>
            <p className="prose-reading text-justify text-xs sm:text-sm text-[var(--ink-primary)]">
              {ruleBody}
            </p>
          </section>

          <section className="surface-card rounded-[14px] border border-[var(--accent-amber)]/45 p-4 sm:p-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 font-code text-[11px] font-medium text-[var(--semantic-neg)]">
                <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>{isBn ? 'ভুল গুজবে কান দেবেন না' : 'Do Not Fall for This Rumor'}</span>
              </div>
              <span
                className="rounded px-2 py-0.5 font-code text-[10px] font-medium"
                style={{
                  backgroundColor: 'var(--accent-amber-soft)',
                  color: 'var(--accent-amber)',
                }}
              >
                {isBn ? 'মিথ বাস্টার' : 'Myth Buster'}
              </span>
            </div>
            <p className="rounded-[8px] bg-[var(--bg-raised)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)]">
              {rumor}
            </p>
            <p className="prose-reading text-justify text-xs sm:text-sm text-[var(--ink-secondary)]">
              <strong className="mr-1 text-[var(--accent-ink)]">
                {isBn ? 'বৈজ্ঞানিক সত্য: ' : 'Fact: '}
              </strong>
              {truth}
            </p>
          </section>
        </div>
      </article>

      {/* Previous / Next Gossip Story Navigation */}
      <div className="grid gap-3 sm:grid-cols-2">
        {prevId ? (
          <button
            type="button"
            onClick={() => onSelectTopic(prevId)}
            className="btn-transition surface-card rounded-[14px] p-4 text-left hover:border-[var(--accent)] flex items-center justify-between gap-3"
          >
            <div className="min-w-0 space-y-0.5">
              <div className="font-code text-[11px] text-[var(--ink-muted)]">
                {isBn ? 'আগের গল্প' : 'Previous Story'}
              </div>
              <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                {isBn
                  ? EVOLUTION_GOSSIP_STORIES[prevId].shortLabelBn
                  : EVOLUTION_GOSSIP_STORIES[prevId].shortLabelEn}
              </div>
            </div>
            <ArrowLeft className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.8} />
          </button>
        ) : (
          <div />
        )}

        {nextId && (
          <button
            type="button"
            onClick={() => onSelectTopic(nextId)}
            className="btn-transition surface-card rounded-[14px] p-4 text-left hover:border-[var(--accent)] flex items-center justify-between gap-3"
          >
            <div className="min-w-0 space-y-0.5">
              <div className="font-code text-[11px] text-[var(--ink-muted)]">
                {isBn ? 'পরের গল্প' : 'Next Story'}
              </div>
              <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                {isBn
                  ? EVOLUTION_GOSSIP_STORIES[nextId].shortLabelBn
                  : EVOLUTION_GOSSIP_STORIES[nextId].shortLabelEn}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.8} />
          </button>
        )}
      </div>
    </div>
  );
}
