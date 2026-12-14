import type { ReactNode } from 'react';
import { BioinfoAnalogySvg, BioinfoMechanismSvg } from './visuals/BioinfoVisuals';
import { CellbioAnalogySvg, CellbioMechanismSvg } from './visuals/CellbioVisuals';
import { EvolutionAnalogySvg, EvolutionMechanismSvg } from './visuals/EvolutionVisuals';
import { FutuymaAnalogySvg, FutuymaMechanismSvg } from './visuals/FutuymaVisuals';
import { MolbioAnalogySvg, MolbioMechanismSvg } from './visuals/MolbioVisuals';

export function SvgShell({
  caption,
  children,
}: {
  caption: string;
  children: ReactNode;
}) {
  return (
    <figure className="space-y-2">
      <svg
        viewBox="0 0 640 175"
        className="w-full h-auto rounded-[10px] surface-tonal"
        role="img"
        aria-label={caption}
      >
        <defs>
          <marker
            id="vis-arrow"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L0,6 L7,3 z" fill="var(--accent)" />
          </marker>
          <marker
            id="vis-arrow-muted"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L0,6 L7,3 z" fill="var(--ink-muted)" />
          </marker>
        </defs>
        {children}
      </svg>
      <figcaption className="text-center text-xs text-[var(--ink-muted)]">
        {caption}
      </figcaption>
    </figure>
  );
}

export function DiagramBox({
  x,
  y,
  w,
  h,
  title,
  sub,
  highlight = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill={highlight ? 'var(--accent-soft)' : 'var(--bg-card)'}
        stroke={highlight ? 'var(--accent)' : 'var(--hairline-strong)'}
        strokeWidth={highlight ? 1.5 : 1}
      />
      <text
        x={x + w / 2}
        y={y + (sub ? h * 0.43 : h * 0.54)}
        textAnchor="middle"
        fill="var(--ink-primary)"
        fontSize="12"
        fontWeight="500"
      >
        {title}
      </text>
      {sub && (
        <text
          x={x + w / 2}
          y={y + h * 0.72}
          textAnchor="middle"
          fill="var(--ink-secondary)"
          fontSize="10"
          fontWeight="400"
        >
          {sub}
        </text>
      )}
    </g>
  );
}

export function AnalogyDiagram({ chapterId }: { chapterId: string }) {
  if (chapterId.startsWith('bioinfo-')) {
    return <BioinfoAnalogySvg chapterId={chapterId} />;
  }
  if (chapterId.startsWith('molbio-')) {
    return <MolbioAnalogySvg chapterId={chapterId} />;
  }
  if (chapterId.startsWith('evo-')) {
    return <EvolutionAnalogySvg chapterId={chapterId} />;
  }
  if (chapterId.startsWith('cell-')) {
    return <CellbioAnalogySvg chapterId={chapterId} />;
  }
  if (chapterId.startsWith('futuyma-')) {
    return <FutuymaAnalogySvg chapterId={chapterId} />;
  }
  return <BioinfoAnalogySvg chapterId={chapterId} />;
}

export function MechanismDiagram({ chapterId }: { chapterId: string }) {
  if (chapterId.startsWith('bioinfo-')) {
    return <BioinfoMechanismSvg chapterId={chapterId} />;
  }
  if (chapterId.startsWith('molbio-')) {
    return <MolbioMechanismSvg chapterId={chapterId} />;
  }
  if (chapterId.startsWith('evo-')) {
    return <EvolutionMechanismSvg chapterId={chapterId} />;
  }
  if (chapterId.startsWith('cell-')) {
    return <CellbioMechanismSvg chapterId={chapterId} />;
  }
  if (chapterId.startsWith('futuyma-')) {
    return <FutuymaMechanismSvg chapterId={chapterId} />;
  }
  return <BioinfoMechanismSvg chapterId={chapterId} />;
}
