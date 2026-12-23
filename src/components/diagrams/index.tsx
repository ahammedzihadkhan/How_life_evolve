import type { ComponentType } from 'react';
import type { DiagramProps } from './kit';
import * as P from './ProcessDiagrams';
import * as S from './StructureDiagrams';

/** Diagram ids used by content/{en,bn}/evo101-course.json and evolution-proof.json. */
const DIAGRAMS: Record<string, ComponentType<DiagramProps>> = {
  selection: P.SelectionDiagram,
  mutation: P.MutationDiagram,
  shuffle: P.ShuffleDiagram,
  drift: P.DriftDiagram,
  geneflow: P.GeneFlowDiagram,
  finch: P.FinchDiagram,
  flasks: P.FlasksDiagram,
  split: P.SplitDiagram,
  resistance: P.ResistanceDiagram,
  dice: P.DiceDiagram,
  plate: P.PlateDiagram,
  duplication: P.DuplicationDiagram,
  bush: S.BushDiagram,
  timeline: S.TimelineDiagram,
  tree: S.TreeDiagram,
  primates: ({ isBn }) => <S.TreeDiagram isBn={isBn} primates />,
  limbs: S.LimbsDiagram,
  layers: S.LayersDiagram,
  calendar: S.CalendarDiagram,
  whale: S.WhaleDiagram,
  extinctions: S.ExtinctionsDiagram,
  eye: S.EyeDiagram,
  supports: S.SupportsDiagram,
};

export function EvoDiagram({ id, isBn }: { id: string; isBn: boolean }) {
  const Diagram = DIAGRAMS[id];
  return Diagram ? <Diagram isBn={isBn} /> : null;
}
