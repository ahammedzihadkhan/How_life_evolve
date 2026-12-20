import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { apiSubmitPlacementQuiz } from '../db/apiClient';
import {
  MISCONCEPTION_PROMPTS,
  PLACEMENT_QUESTIONS,
  scorePlacementLocally,
} from '../data/placementQuiz';
import { getLearnerLevelLabel, type LearnerLevel } from '../types/profile';
import type { PlacementResult } from '../types/roadmap';

interface MisconceptionPlacementPanelProps {
  compact?: boolean;
  onOpenMyths: (mythId?: string) => void;
  onSelectRoadmap: (roadmapId: string) => void;
  onLevelRecommended?: (level: LearnerLevel, roadmapId: string) => void;
}

const ROADMAP_LABELS: Record<string, { en: string; bn: string }> = {
  'evolution-from-zero': {
    en: 'Path A: Evolution from Zero',
    bn: 'পথ ক: শূন্য থেকে বিবর্তন',
  },
  'bioinformatics-foundations': {
    en: 'Path B: Bioinformatics Foundations',
    bn: 'পথ খ: বায়োইনফরমেটিক্সের ভিত্তি',
  },
  'becoming-a-researcher': {
    en: 'Path C: Becoming a Researcher',
    bn: 'পথ গ: গবেষক হয়ে ওঠা',
  },
};

export function MisconceptionPlacementPanel({
  compact = false,
  onOpenMyths,
  onSelectRoadmap,
  onLevelRecommended,
}: MisconceptionPlacementPanelProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { actor, dbMode, updateMyProfile } = useAuth();

  const [section, setSection] = useState<'misconceptions' | 'quiz' | 'result'>('misconceptions');
  const [misconceptionAnswers, setMisconceptionAnswers] = useState<Record<string, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const answeredMcCount = Object.keys(misconceptionAnswers).length;
  const answeredQuizCount = Object.keys(quizAnswers).length;

  const handleScore = async () => {
    setSubmitting(true);
    try {
      const localScored = scorePlacementLocally(misconceptionAnswers, quizAnswers);
      let finalResult: PlacementResult = {
        misconception_score: localScored.misconceptionScore,
        misconception_total: MISCONCEPTION_PROMPTS.length,
        wrong_myth_ids: localScored.wrongMythIds,
        quiz_score: localScored.quizScore,
        quiz_total: PLACEMENT_QUESTIONS.length,
        total_score: localScored.misconceptionScore + localScored.quizScore,
        total_questions: MISCONCEPTION_PROMPTS.length + PLACEMENT_QUESTIONS.length,
        recommended_level: localScored.recommendedLevel,
        recommended_roadmap_id: localScored.recommendedRoadmapId,
      };

      if (dbMode === 'api') {
        const remote = await apiSubmitPlacementQuiz({
          misconception_answers: misconceptionAnswers,
          quiz_answers: quizAnswers,
          wrongMythIds: localScored.wrongMythIds,
        });
        if (remote) {
          finalResult = {
            ...finalResult,
            ...remote,
            wrong_myth_ids:
              remote.wrong_myth_ids && remote.wrong_myth_ids.length > 0
                ? remote.wrong_myth_ids
                : localScored.wrongMythIds,
          };
        }
      } else if (actor.role !== 'visitor') {
        await updateMyProfile({ learner_level: finalResult.recommended_level });
        finalResult.persisted = true;
      }

      setResult(finalResult);
      setSection('result');
      onLevelRecommended?.(
        finalResult.recommended_level,
        finalResult.recommended_roadmap_id
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setMisconceptionAnswers({});
    setQuizAnswers({});
    setResult(null);
    setSection('misconceptions');
  };

  return (
    <div
      className={`surface-card rounded-[16px] ${compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'} space-y-5`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--hairline)] pb-3.5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-amber-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-amber)]">
            <Compass className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>
              {isBn ? 'ভুল ধারণা যাচাই ও প্লেসমেন্ট কুইজ' : 'Misconception Check & Placement Quiz'}
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl text-[var(--ink-primary)]">
            {isBn
              ? 'আপনার শেখার শুরু কোথা থেকে হওয়া উচিত?'
              : 'Find your best starting path'}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            {isBn
              ? 'প্রথমে ৬টি প্রচলিত ধারণা যাচাই করুন, তারপর ৫টি প্রশ্নের উত্তর দিয়ে আপনার উপযুক্ত রোডম্যাপ জেনে নিন।'
              : 'Check 6 classic evolution statements, then answer 5 quick questions to unlock a recommended path.'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setSection('misconceptions')}
            className="btn-transition rounded-[8px] px-2.5 py-1.5 font-medium"
            style={
              section === 'misconceptions'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
            }
          >
            {isBn ? `১. ধারণা (${answeredMcCount}/6)` : `1. Myths (${answeredMcCount}/6)`}
          </button>
          <button
            type="button"
            onClick={() => setSection('quiz')}
            className="btn-transition rounded-[8px] px-2.5 py-1.5 font-medium"
            style={
              section === 'quiz'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
            }
          >
            {isBn ? `২. কুইজ (${answeredQuizCount}/5)` : `2. Quiz (${answeredQuizCount}/5)`}
          </button>
          {result && (
            <button
              type="button"
              onClick={() => setSection('result')}
              className="btn-transition rounded-[8px] px-2.5 py-1.5 font-medium"
              style={
                section === 'result'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
              }
            >
              {isBn ? 'ফলাফল' : 'Result'}
            </button>
          )}
        </div>
      </div>

      {/* Step 1: Misconception Check */}
      {section === 'misconceptions' && (
        <div className="space-y-3">
          {MISCONCEPTION_PROMPTS.map((item, idx) => {
            const chosen = misconceptionAnswers[item.id];
            const answered = chosen !== undefined;
            const correct = answered && chosen === item.isTrue;
            return (
              <div
                key={item.id}
                className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs sm:text-sm font-medium text-[var(--ink-primary)]">
                    <span className="mr-1.5 font-code text-[var(--accent-ink)]">
                      {idx + 1}.
                    </span>
                    {isBn ? item.statementBn : item.statementEn}
                  </p>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setMisconceptionAnswers((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="btn-transition rounded-[8px] border px-2.5 py-1 text-xs font-medium"
                      style={
                        chosen === true
                          ? {
                              backgroundColor: 'var(--accent)',
                              borderColor: 'var(--accent)',
                              color: 'var(--on-accent)',
                            }
                          : {
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--hairline)',
                              color: 'var(--ink-secondary)',
                            }
                      }
                    >
                      {isBn ? 'সত্য' : 'True'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMisconceptionAnswers((prev) => ({ ...prev, [item.id]: false }))
                      }
                      className="btn-transition rounded-[8px] border px-2.5 py-1 text-xs font-medium"
                      style={
                        chosen === false
                          ? {
                              backgroundColor: 'var(--accent)',
                              borderColor: 'var(--accent)',
                              color: 'var(--on-accent)',
                            }
                          : {
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--hairline)',
                              color: 'var(--ink-secondary)',
                            }
                      }
                    >
                      {isBn ? 'মিথ্যা' : 'False'}
                    </button>
                  </div>
                </div>

                {answered && (
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] px-3 py-2 text-xs"
                    style={{
                      backgroundColor: correct
                        ? 'var(--accent-soft)'
                        : 'var(--accent-amber-soft)',
                      color: correct ? 'var(--accent-ink)' : 'var(--accent-amber)',
                    }}
                  >
                    <span className="inline-flex items-start gap-1.5">
                      {correct ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                      ) : (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                      )}
                      <span>{isBn ? item.takeawayBn : item.takeawayEn}</span>
                    </span>
                    {!correct && (
                      <button
                        type="button"
                        onClick={() => onOpenMyths(item.mythId)}
                        className="inline-flex shrink-0 items-center gap-1 font-medium underline"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.8} />
                        <span>{isBn ? 'মিথ বাস্টারে পড়ুন' : 'Open Myth Buster'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setSection('quiz')}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] px-4 text-xs sm:text-sm font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <span>{isBn ? 'প্লেসমেন্ট কুইজে যান' : 'Next: 5-Question Quiz'}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: 5-Question Placement Quiz */}
      {section === 'quiz' && (
        <div className="space-y-4">
          {PLACEMENT_QUESTIONS.map((q, idx) => {
            const selected = quizAnswers[q.id];
            const options = isBn ? q.optionsBn : q.optionsEn;
            return (
              <div
                key={q.id}
                className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3.5 sm:p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs sm:text-sm font-medium text-[var(--ink-primary)]">
                    <span className="mr-1.5 font-code text-[var(--accent-ink)]">
                      Q{idx + 1}.
                    </span>
                    {isBn ? q.questionBn : q.questionEn}
                  </p>
                  <span className="shrink-0 rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-muted)] border border-[var(--hairline)]">
                    {getLearnerLevelLabel(q.tier, isBn)}
                  </span>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {options.map((opt, optIdx) => {
                    const active = selected === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className="btn-transition rounded-[8px] border px-3 py-2 text-left text-xs font-medium"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--accent-soft)',
                                borderColor: 'var(--accent)',
                                color: 'var(--accent-ink)',
                              }
                            : {
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--hairline)',
                                color: 'var(--ink-secondary)',
                              }
                        }
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSection('misconceptions')}
              className="btn-transition h-9 rounded-[8px] border border-[var(--hairline)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
            >
              {isBn ? 'পূর্ববর্তী ধাপে ফিরুন' : 'Back to Myths'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleScore}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] px-5 text-xs sm:text-sm font-medium disabled:opacity-60"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.8} />
              <span>
                {submitting
                  ? isBn
                    ? 'মূল্যায়ন চলছে...'
                    : 'Scoring...'
                  : isBn
                    ? 'ফলাফল ও প্রস্তাবিত পথ দেখুন'
                    : 'Get My Recommended Path'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Results */}
      {section === 'result' && result && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="surface-tonal rounded-[12px] p-3.5">
              <div className="text-[11px] text-[var(--ink-muted)]">
                {isBn ? 'ভুল ধারণা যাচাই' : 'Misconception Check'}
              </div>
              <div className="mt-1 font-code text-lg font-medium text-[var(--ink-primary)] tabular-nums">
                {result.misconception_score} / {result.misconception_total}
              </div>
            </div>
            <div className="surface-tonal rounded-[12px] p-3.5">
              <div className="text-[11px] text-[var(--ink-muted)]">
                {isBn ? 'প্লেসমেন্ট কুইজ' : 'Placement Quiz'}
              </div>
              <div className="mt-1 font-code text-lg font-medium text-[var(--ink-primary)] tabular-nums">
                {result.quiz_score} / {result.quiz_total}
              </div>
            </div>
            <div className="surface-tonal rounded-[12px] p-3.5">
              <div className="text-[11px] text-[var(--ink-muted)]">
                {isBn ? 'প্রস্তাবিত স্তর' : 'Recommended Level'}
              </div>
              <div className="mt-1 text-base font-medium text-[var(--accent-ink)]">
                {getLearnerLevelLabel(result.recommended_level, isBn)}
              </div>
            </div>
          </div>

          <div
            className="rounded-[12px] border p-4 flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent)',
            }}
          >
            <div>
              <div className="text-xs font-medium text-[var(--accent-ink)]">
                {isBn ? 'আপনার জন্য সেরা রোডম্যাপ' : 'Recommended Learning Roadmap'}
              </div>
              <div className="mt-0.5 font-display text-lg text-[var(--ink-primary)]">
                {isBn
                  ? ROADMAP_LABELS[result.recommended_roadmap_id]?.bn ?? result.recommended_roadmap_id
                  : ROADMAP_LABELS[result.recommended_roadmap_id]?.en ?? result.recommended_roadmap_id}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectRoadmap(result.recommended_roadmap_id)}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] px-4 text-xs sm:text-sm font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <span>{isBn ? 'এই পথ শুরু করুন' : 'Start This Path'}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
            </button>
          </div>

          {result.wrong_myth_ids.length > 0 && (
            <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-amber)]">
                <HelpCircle className="h-4 w-4" strokeWidth={1.8} />
                <span>
                  {isBn
                    ? 'এই ভুল ধারণাগুলো প্রথমে পড়ে নিন:'
                    : 'Review these myths in Myth Busters:'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {result.wrong_myth_ids.map((mythId) => {
                  const prompt = MISCONCEPTION_PROMPTS.find((m) => m.mythId === mythId);
                  return (
                    <button
                      key={mythId}
                      type="button"
                      onClick={() => onOpenMyths(mythId)}
                      className="btn-transition inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-card)] px-3 py-1 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
                    >
                      <ShieldAlert className="h-3.5 w-3.5 text-[var(--accent-amber)]" strokeWidth={1.8} />
                      <span>
                        {prompt
                          ? isBn
                            ? `মিথ: ${mythId}`
                            : `Myth: ${mythId}`
                          : mythId}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleReset}
              className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>{isBn ? 'আবার দিন' : 'Retake Check'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
