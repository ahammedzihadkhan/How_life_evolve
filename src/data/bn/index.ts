import type { ChapterData, ChapterTranslation, Language } from '../../types/textbook';
import { BIOINFORMATICS_BN } from './bioinformatics';
import { BIOINFORMETRICS_BN } from './bioinformetrics';
import { CELLBIO_BN } from './cellbio';
import { EVOLUTION_BN } from './evolution';
import { MOLBIO_BN } from './molbio';

export const CHAPTERS_BN: Record<string, ChapterTranslation> = {
  ...MOLBIO_BN,
  ...EVOLUTION_BN,
  ...CELLBIO_BN,
  ...BIOINFORMATICS_BN,
  ...BIOINFORMETRICS_BN,
};

export function getLocalizedChapter(
  ch: ChapterData,
  lang: Language
): ChapterData {
  if (lang === 'en') return ch;
  const bn = CHAPTERS_BN[ch.id];
  if (!bn) return ch;

  return {
    ...ch,
    title: bn.title,
    shortTitle: bn.shortTitle,
    subtitle: bn.subtitle,
    visualPipeline: bn.visualPipeline ?? ch.visualPipeline,
    video:
      ch.video && bn.video
        ? {
            ...ch.video,
            title: bn.video.title,
            summary: bn.video.summary,
          }
        : ch.video,
    analogy: {
      ...ch.analogy,
      title: bn.analogy.title,
      story: bn.analogy.story,
      keyTakeaway: bn.analogy.keyTakeaway,
      sceneItems:
        bn.analogy.sceneItems.length === ch.analogy.sceneItems.length
          ? bn.analogy.sceneItems
          : ch.analogy.sceneItems,
    },
    lab: {
      ...ch.lab,
      title: bn.lab.title,
      subtitle: bn.lab.subtitle,
      instructions: bn.lab.instructions,
    },
    coreConcept: {
      ...ch.coreConcept,
      summary: bn.coreConcept.summary,
      formulas: ch.coreConcept.formulas.map((f, idx) => ({
        ...f,
        label: bn.coreConcept.formulas[idx]?.label ?? f.label,
        explanation: bn.coreConcept.formulas[idx]?.explanation ?? f.explanation,
      })),
      breakdowns: ch.coreConcept.breakdowns.map((b, idx) => ({
        ...b,
        title: bn.coreConcept.breakdowns[idx]?.title ?? b.title,
        detail: bn.coreConcept.breakdowns[idx]?.detail ?? b.detail,
      })),
      workflowSteps: ch.coreConcept.workflowSteps.map((ws, idx) => ({
        ...ws,
        title: bn.coreConcept.workflowSteps[idx]?.title ?? ws.title,
        description: bn.coreConcept.workflowSteps[idx]?.description ?? ws.description,
      })),
    },
    practicalExample: {
      ...ch.practicalExample,
      title: bn.practicalExample.title,
      description: bn.practicalExample.description,
    },
    quiz: ch.quiz.map((q, idx) => ({
      ...q,
      question: bn.quiz[idx]?.question ?? q.question,
      options: bn.quiz[idx]?.options ?? q.options,
      explanation: bn.quiz[idx]?.explanation ?? q.explanation,
    })),
  };
}
