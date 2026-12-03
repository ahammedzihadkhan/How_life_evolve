import { Check, RotateCcw, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { QuizQuestion, QuizResult } from '../types/textbook';

interface QuizSectionProps {
  chapterId: string;
  questions: QuizQuestion[];
  savedResult?: QuizResult;
  onUpdateResult: (chapterId: string, result: QuizResult) => void;
}

export function QuizSection({
  chapterId,
  questions,
  savedResult,
  onUpdateResult,
}: QuizSectionProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const selectedAnswers = savedResult?.selectedAnswers ?? {};

  function handleSelect(questionId: string, optionIndex: number) {
    const nextSelected = { ...selectedAnswers, [questionId]: optionIndex };
    const score = questions.reduce((acc, q) => {
      return acc + (nextSelected[q.id] === q.correctIndex ? 1 : 0);
    }, 0);
    onUpdateResult(chapterId, {
      score,
      total: questions.length,
      selectedAnswers: nextSelected,
    });
  }

  function handleReset() {
    onUpdateResult(chapterId, {
      score: 0,
      total: questions.length,
      selectedAnswers: {},
    });
  }

  const answeredCount = Object.keys(selectedAnswers).length;
  const currentScore = questions.reduce(
    (acc, q) => acc + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0),
    0
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] px-5 py-3.5 surface-tonal">
        <div className="flex items-center gap-5 text-sm text-[var(--ink-secondary)]">
          <span>
            {isBn ? 'উত্তর দিয়েছ ' : 'Answered '}
            <strong className="font-code font-medium tabular-nums text-[var(--ink-primary)]">
              {answeredCount}/{questions.length}
            </strong>
          </span>
          <span>
            {isBn ? 'স্কোর ' : 'Score '}
            <strong
              className="font-code font-medium tabular-nums"
              style={{ color: 'var(--accent-ink)' }}
            >
              {currentScore}/{questions.length}
            </strong>
          </span>
        </div>

        {answeredCount > 0 && (
          <button
            type="button"
            onClick={handleReset}
            className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium surface-card text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{isBn ? 'আবার শুরু করো' : 'Reset quiz'}</span>
          </button>
        )}
      </div>

      <div className="divide-y divide-[var(--hairline)] surface-card rounded-[16px] overflow-hidden">
        {questions.map((q, qIdx) => {
          const picked = selectedAnswers[q.id];
          const hasPicked = picked !== undefined;
          const isCorrect = picked === q.correctIndex;

          return (
            <div key={q.id} className="p-5 sm:p-6">
              <div className="mb-4 flex items-start gap-3">
                <span className="mt-0.5 font-code text-xs tabular-nums text-[var(--ink-muted)]">
                  {String(qIdx + 1).padStart(2, '0')}
                </span>
                <p className="prose-reading font-medium text-[var(--ink-primary)]">
                  {q.question}
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => {
                  const selectedThis = picked === optIdx;
                  const isRightOption = optIdx === q.correctIndex;

                  let styleObj: React.CSSProperties = {
                    backgroundColor: 'var(--bg-page)',
                    borderColor: 'var(--hairline)',
                    color: 'var(--ink-primary)',
                  };

                  if (hasPicked) {
                    if (isRightOption) {
                      styleObj = {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--semantic-pos)',
                        color: 'var(--ink-primary)',
                      };
                    } else if (selectedThis) {
                      styleObj = {
                        backgroundColor: 'rgba(185, 28, 28, 0.08)',
                        borderColor: 'var(--semantic-neg)',
                        color: 'var(--ink-primary)',
                      };
                    } else {
                      styleObj = {
                        backgroundColor: 'transparent',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-muted)',
                        opacity: 0.72,
                      };
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelect(q.id, optIdx)}
                      style={styleObj}
                      className="btn-transition flex min-h-11 items-start gap-2.5 rounded-[10px] border px-3.5 py-2.5 text-left text-sm leading-relaxed hover:border-[var(--hairline-strong)]"
                    >
                      <span className="mt-0.5 font-code text-xs tabular-nums text-[var(--ink-muted)]">
                        {['A', 'B', 'C', 'D'][optIdx]}
                      </span>
                      <span className="prose-reading flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {hasPicked && (
                <div className="mt-4 flex items-start gap-2.5 rounded-[10px] px-4 py-3 text-sm surface-tonal">
                  {isCorrect ? (
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0"
                      strokeWidth={1.85}
                      style={{ color: 'var(--semantic-pos)' }}
                    />
                  ) : (
                    <X
                      className="mt-0.5 h-4 w-4 shrink-0"
                      strokeWidth={1.85}
                      style={{ color: 'var(--semantic-neg)' }}
                    />
                  )}
                  <div className="prose-reading text-[var(--ink-secondary)]">
                    <span className="mr-1.5 font-medium text-[var(--ink-primary)]">
                      {isCorrect
                        ? isBn
                          ? 'একদম ঠিক!'
                          : 'Correct.'
                        : isBn
                        ? 'আসল কারণ:'
                        : 'Explanation:'}
                    </span>
                    <span>{q.explanation}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
