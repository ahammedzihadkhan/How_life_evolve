import { useMemo } from 'react';
import type { PaperItem } from '../types/paper';

interface PaperVisualCardProps {
  paper: PaperItem;
  variant?: 'compact' | 'detail';
  lang: 'en' | 'bn';
}

type VisualKind =
  | 'phylogenetics'
  | 'population-genetics'
  | 'molecular-evolution'
  | 'genomics'
  | 'bioinformatics'
  | 'antibiotic-resistance'
  | 'evolutionary-biology';

const TOPIC_META: Record<
  VisualKind,
  {
    enLabel: string;
    bnLabel: string;
    enCaption: string;
    bnCaption: string;
  }
> = {
  phylogenetics: {
    enLabel: 'Phylogenetic Tree',
    bnLabel: 'ফাইলোজেনেটিক ট্রি',
    enCaption: 'Schematic cladogram illustrating branching divergence and shared ancestry.',
    bnCaption: 'শাখাগত বিবর্তন ও সাধারণ পূর্বপুরুষ নির্দেশক প্রতীকী ফাইলোজেনেটিক ট্রি।',
  },
  'population-genetics': {
    enLabel: 'Allele Frequency Drift',
    bnLabel: 'অ্যালিল ফ্রিকোয়েন্সি ড্রিফট',
    enCaption: 'Simulated allele trajectories showing drift and selection toward fixation or loss.',
    bnCaption: 'জেনেটিক ড্রিফট ও প্রাকৃতিক নির্বাচনে অ্যালিলের হার পরিবর্তনের প্রতীকী গ্রাফ।',
  },
  'molecular-evolution': {
    enLabel: 'dN/dS Selection Track',
    bnLabel: 'dN/dS নির্বাচন ট্র্যাক',
    enCaption: 'Codon-level substitution ratio separating purifying (<1), neutral (1), and positive (>1) selection.',
    bnCaption: 'কোডন পর্যায়ে বিশুদ্ধকারী (<১), নিরপেক্ষ (১) ও ধনাত্মক (>১) নির্বাচনের প্রতীকী চিত্র।',
  },
  genomics: {
    enLabel: 'Genome Coverage & Variants',
    bnLabel: 'জিনোম কভারেজ ও ভ্যারিয়েন্ট',
    enCaption: 'Read-depth profile mapped over a schematic chromosome with a highlighted variant locus.',
    bnCaption: 'ক্রোমোজোমের ওপর রিড-ডেপথ কভারেজ ও ভ্যারিয়েন্ট অবস্থানের প্রতীকী নকশা।',
  },
  bioinformatics: {
    enLabel: 'Alignment Matrix (DP)',
    bnLabel: 'অ্যালাইনমেন্ট ম্যাট্রিক্স',
    enCaption: 'Dynamic-programming scoring grid with an optimal sequence traceback path.',
    bnCaption: 'ডায়নামিক প্রোগ্রামিং স্কোরিং গ্রিড ও সর্বোত্তম সিকোয়েন্স ট্রেসব্যাক পথ।',
  },
  'antibiotic-resistance': {
    enLabel: 'MIC Resistance Landscape',
    bnLabel: 'অ্যান্টিবায়োটিক প্রতিরোধ গ্র্যাডিয়েন্ট',
    enCaption: 'Stepwise drug concentration bands showing advancing resistant mutant lineages.',
    bnCaption: 'ধাপে ধাপে বাড়তি ওষুধের ঘনত্বে প্রতিরোধী মিউট্যান্ট বংশধারার অগ্রগতি।',
  },
  'evolutionary-biology': {
    enLabel: 'Adaptive Fitness Shift',
    bnLabel: 'অভিযোজনমূলক ফিটনেস পরিবর্তন',
    enCaption: 'Population trait distribution shifting across an adaptive peak under natural selection.',
    bnCaption: 'প্রাকৃতিক নির্বাচনের প্রভাবে বৈশিষ্ট্য বণ্টনের অভিযোজনমূলক স্থানান্তর।',
  },
};

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function resolveVisualKind(paper: PaperItem): VisualKind {
  const firstTopic = (paper.topics[0] || '').toLowerCase();
  if (firstTopic in TOPIC_META) return firstTopic as VisualKind;
  const hay = `${paper.title} ${paper.topics.join(' ')}`.toLowerCase();
  if (/(phylogen|clad|tree of life|ancestor|dinosaur|vertebrate|hominin|palaeo)/.test(hay)) {
    return 'phylogenetics';
  }
  if (/(antibiotic|antimicrobial|mrsa|carbapenem|resistance|drug-resistant)/.test(hay)) {
    return 'antibiotic-resistance';
  }
  if (/(alignment|blast|hmm|algorithm|de bruijn|needleman|bayesian|pipeline)/.test(hay)) {
    return 'bioinformatics';
  }
  if (/(coalescent|drift|allele|neutral theory|polygenic|population)/.test(hay)) {
    return 'population-genetics';
  }
  if (/(dn\/ds|codon|substitution|mutation rate|molecular evolution|ltee|ribozym)/.test(hay)) {
    return 'molecular-evolution';
  }
  if (/(genome|genomic|sequencing|rna|variant|transcriptom|enhancer|crispr|prophage)/.test(hay)) {
    return 'genomics';
  }
  return 'evolutionary-biology';
}

function renderSchematic(kind: VisualKind, rng: () => number) {
  const w = 420;
  const h = 175;

  if (kind === 'phylogenetics') {
    const tips = [24, 54, 84, 114, 148];
    const x1 = 120 + Math.round(rng() * 35);
    const x2 = 215 + Math.round(rng() * 35);
    const x3 = 285 + Math.round(rng() * 40);
    const yMidTop = (tips[0] + tips[1]) / 2;
    const yMidMid = (tips[2] + tips[3]) / 2;
    const yJoin = (yMidTop + yMidMid) / 2;
    const tipLabels = ['A', 'B', 'C', 'D', 'Out'];
    return (
      <g>
        <path
          d={`M 36 96 H 80 V ${tips[4]} H 352 M 80 ${tips[4]} V ${yJoin} H ${x1}`}
          fill="none"
          stroke="var(--ink-muted)"
          strokeWidth="2"
        />
        <path
          d={`M ${x1} ${yJoin} V ${yMidTop} H ${x2} V ${tips[0]} H 352 M ${x2} ${yMidTop} V ${tips[1]} H 352`}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.4"
        />
        <path
          d={`M ${x1} ${yJoin} V ${yMidMid} H ${x3} V ${tips[2]} H 352 M ${x3} ${yMidMid} V ${tips[3]} H 352`}
          fill="none"
          stroke="var(--accent-amber)"
          strokeWidth="2.2"
        />
        {[
          [80, yJoin],
          [x1, yJoin],
          [x2, yMidTop],
          [x3, yMidMid],
        ].map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="4"
            fill="var(--bg-card)"
            stroke={idx === 2 ? 'var(--accent)' : idx === 3 ? 'var(--accent-amber)' : 'var(--ink-primary)'}
            strokeWidth="2"
          />
        ))}
        {tips.map((ty, idx) => (
          <g key={ty}>
            <circle
              cx="352"
              cy={ty}
              r="3.8"
              fill={idx < 2 ? 'var(--accent)' : idx < 4 ? 'var(--accent-amber)' : 'var(--ink-muted)'}
            />
            <text x="364" y={ty + 3.5} fontSize="10" fill="var(--ink-secondary)" fontFamily="Arial, sans-serif">
              {tipLabels[idx]}
            </text>
          </g>
        ))}
        <text x="36" y="164" fontSize="9.5" fill="var(--ink-muted)" fontFamily="Arial, sans-serif">
          Time →
        </text>
      </g>
    );
  }

  if (kind === 'population-genetics') {
    const buildTrack = (start: number, drift: number) => {
      const pts: string[] = [];
      let p = start;
      for (let i = 0; i <= 20; i += 1) {
        const x = 36 + (i / 20) * 356;
        p = Math.max(0.03, Math.min(0.97, p + (rng() - 0.5 + drift) * 0.14));
        const y = 148 - p * 122;
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      }
      return pts.join(' ');
    };
    const p1 = buildTrack(0.28 + rng() * 0.12, 0.14);
    const p2 = buildTrack(0.52, 0.01);
    const p3 = buildTrack(0.62 - rng() * 0.12, -0.11);
    return (
      <g>
        <line x1="36" y1="26" x2="36" y2="148" stroke="var(--hairline-strong)" strokeWidth="1.2" />
        <line x1="36" y1="148" x2="392" y2="148" stroke="var(--hairline-strong)" strokeWidth="1.2" />
        <line x1="36" y1="87" x2="392" y2="87" stroke="var(--ink-muted)" strokeDasharray="4 4" strokeWidth="1" opacity="0.55" />
        <polyline points={p3} fill="none" stroke="var(--ink-muted)" strokeWidth="1.8" opacity="0.7" />
        <polyline points={p2} fill="none" stroke="var(--accent-amber)" strokeWidth="2.1" />
        <polyline points={p1} fill="none" stroke="var(--accent)" strokeWidth="2.6" />
        <text x="12" y="30" fontSize="9.5" fill="var(--ink-muted)" fontFamily="Arial, sans-serif">1.0</text>
        <text x="12" y="90" fontSize="9.5" fill="var(--ink-muted)" fontFamily="Arial, sans-serif">0.5</text>
        <text x="18" y="151" fontSize="9.5" fill="var(--ink-muted)" fontFamily="Arial, sans-serif">0</text>
        <text x="336" y="164" fontSize="9.5" fill="var(--ink-muted)" fontFamily="Arial, sans-serif">Generations →</text>
      </g>
    );
  }

  if (kind === 'molecular-evolution') {
    const bars = Array.from({ length: 18 }, (_, i) => {
      const peak = i === 5 || i === 12 || i === 13;
      const val = peak ? 1.25 + rng() * 1.15 : 0.18 + rng() * 0.72;
      return { i, val };
    });
    const yNeutral = 98;
    return (
      <g>
        <line x1="34" y1="146" x2="394" y2="146" stroke="var(--hairline-strong)" strokeWidth="1.2" />
        <line x1="34" y1={yNeutral} x2="394" y2={yNeutral} stroke="var(--ink-muted)" strokeDasharray="4 4" strokeWidth="1.1" />
        {bars.map(({ i, val }) => {
          const barH = Math.min(118, val * 48);
          const x = 42 + i * 19.2;
          const isPos = val > 1;
          return (
            <rect
              key={i}
              x={x}
              y={146 - barH}
              width="12"
              height={barH}
              rx="2.5"
              fill={isPos ? 'var(--accent-amber)' : 'var(--accent)'}
              opacity={isPos ? 0.92 : 0.65}
            />
          );
        })}
        <text x="36" y={yNeutral - 5} fontSize="9.5" fill="var(--ink-muted)" fontFamily="Arial, sans-serif">
          dN/dS = 1 (neutral)
        </text>
        <text x="322" y="164" fontSize="9.5" fill="var(--ink-muted)" fontFamily="Arial, sans-serif">Codon position →</text>
      </g>
    );
  }

  if (kind === 'genomics') {
    const pts: string[] = ['34,122'];
    for (let i = 0; i <= 34; i += 1) {
      const x = 34 + (i / 34) * 356;
      const peakA = Math.exp(-Math.pow(i - 10, 2) / 14) * 58;
      const peakB = Math.exp(-Math.pow(i - 23, 2) / 10) * 70;
      const noise = rng() * 14;
      const y = Math.max(22, 122 - peakA - peakB - noise);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    pts.push('390,122');
    const svX = 248 + Math.round(rng() * 34);
    return (
      <g>
        <polygon points={pts.join(' ')} fill="var(--accent-soft)" />
        <polyline points={pts.slice(1, -1).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2.2" />
        <rect x="34" y="136" width="356" height="12" rx="6" fill="var(--bg-card)" stroke="var(--hairline-strong)" />
        {[68, 128, 198, svX, 326].map((bx, idx) => (
          <rect
            key={bx}
            x={bx}
            y="136"
            width={idx === 3 ? 28 : 16}
            height="12"
            rx="2"
            fill={idx === 3 ? 'var(--accent-amber)' : 'var(--ink-muted)'}
            opacity={idx === 3 ? 0.9 : 0.35}
          />
        ))}
        <line x1={svX + 14} y1="24" x2={svX + 14} y2="136" stroke="var(--accent-amber)" strokeDasharray="3 3" strokeWidth="1.2" />
        <text x={svX + 18} y="34" fontSize="9.5" fill="var(--accent-amber)" fontFamily="Arial, sans-serif">
          SV locus
        </text>
        <text x="34" y="164" fontSize="9.5" fill="var(--ink-muted)" fontFamily="Arial, sans-serif">
          Read depth coverage · Genomic coordinates →
        </text>
      </g>
    );
  }

  if (kind === 'bioinformatics') {
    const cols = 8;
    const rows = 5;
    const cellW = 38;
    const cellH = 24;
    const startX = 62;
    const startY = 26;
    const basesA = ['A', 'T', 'G', 'C', 'A', 'G', 'T', 'C'];
    const basesB = ['A', 'G', 'C', 'A', 'T'];
    const pathSet = new Set<string>(['0,0', '1,1', '2,1', '3,2', '4,2', '5,3', '6,4', '7,4']);
    return (
      <g>
        {basesA.map((b, c) => (
          <text key={`c-${c}`} x={startX + c * cellW + cellW / 2} y="18" textAnchor="middle" fontSize="10" fill="var(--ink-secondary)" fontFamily="Arial, sans-serif">
            {b}
          </text>
        ))}
        {basesB.map((b, r) => (
          <text key={`r-${r}`} x={startX - 14} y={startY + r * cellH + 15} textAnchor="middle" fontSize="10" fill="var(--ink-secondary)" fontFamily="Arial, sans-serif">
            {b}
          </text>
        ))}
        {Array.from({ length: rows }).map((_, r) =>
          Array.from({ length: cols }).map((__, c) => {
            const onPath = pathSet.has(`${c},${r}`);
            const v = Math.round(rng() * 8 - 2) + (onPath ? 6 : 0);
            return (
              <g key={`${c}-${r}`}>
                <rect
                  x={startX + c * cellW}
                  y={startY + r * cellH}
                  width={cellW - 2}
                  height={cellH - 2}
                  rx="3"
                  fill={onPath ? 'var(--accent)' : 'var(--bg-card)'}
                  opacity={onPath ? 0.88 : 0.72}
                  stroke={onPath ? 'var(--accent)' : 'var(--hairline)'}
                />
                <text
                  x={startX + c * cellW + (cellW - 2) / 2}
                  y={startY + r * cellH + 15}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill={onPath ? 'var(--on-accent)' : 'var(--ink-muted)'}
                  fontFamily="Arial, sans-serif"
                >
                  {v > 0 ? `+${v}` : v}
                </text>
              </g>
            );
          })
        )}
        <text x="62" y="164" fontSize="9.5" fill="var(--ink-muted)" fontFamily="Arial, sans-serif">
          DP Alignment Traceback (Optimal Path)
        </text>
      </g>
    );
  }

  if (kind === 'antibiotic-resistance') {
    const bands = ['0×', '1×', '10×', '100×', '1000×'];
    return (
      <g>
        {bands.map((label, idx) => {
          const bx = 36 + idx * 70;
          const opacity = 0.06 + idx * 0.08;
          return (
            <g key={label}>
              <rect x={bx} y="24" width="66" height="122" rx="6" fill="var(--accent-amber)" opacity={opacity} />
              <rect x={bx} y="24" width="66" height="122" rx="6" fill="none" stroke="var(--hairline)" />
              <text x={bx + 33} y="161" textAnchor="middle" fontSize="9.5" fill="var(--ink-muted)" fontFamily="Arial, sans-serif">
                {label}
              </text>
            </g>
          );
        })}
        {[42, 74, 108].map((y0, idx) => {
          const reach = 180 + idx * 80 + Math.round(rng() * 35);
          return (
            <g key={y0}>
              <path
                d={`M 42 ${y0} C ${reach * 0.5} ${y0 + (rng() * 14 - 7)}, ${reach * 0.8} ${y0 + (rng() * 18 - 9)}, ${Math.min(378, reach)} ${y0}`}
                fill="none"
                stroke={idx === 2 ? 'var(--accent)' : 'var(--accent-amber)'}
                strokeWidth={idx === 2 ? 2.6 : 2}
              />
              <circle cx={Math.min(378, reach)} cy={y0} r="4.5" fill={idx === 2 ? 'var(--accent)' : 'var(--accent-amber)'} />
            </g>
          );
        })}
      </g>
    );
  }

  // evolutionary-biology: adaptive fitness shift
  const shift = 68 + Math.round(rng() * 36);
  const bell = (cx: number, amp: number, sigma: number) => {
    const pts: string[] = [];
    for (let x = 28; x <= 392; x += 6) {
      const y = 144 - amp * Math.exp(-Math.pow(x - cx, 2) / (2 * sigma * sigma));
      pts.push(`${x},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };
  const anc = bell(148, 86, 44);
  const sel = bell(148 + shift, 102, 42);
  return (
    <g>
      <line x1="28" y1="144" x2="392" y2="144" stroke="var(--hairline-strong)" strokeWidth="1.2" />
      <polygon points={`28,144 ${anc} 392,144`} fill="var(--ink-muted)" opacity="0.14" />
      <polyline points={anc} fill="none" stroke="var(--ink-muted)" strokeWidth="1.8" strokeDasharray="4 3" />
      <polygon points={`28,144 ${sel} 392,144`} fill="var(--accent-soft)" />
      <polyline points={sel} fill="none" stroke="var(--accent)" strokeWidth="2.6" />
      <line x1="152" y1="44" x2={148 + shift - 6} y2="44" stroke="var(--accent-amber)" strokeWidth="2" />
      <polygon points={`${148 + shift - 6},40 ${148 + shift + 2},44 ${148 + shift - 6},48`} fill="var(--accent-amber)" />
      <text x="116" y="162" fontSize="9.5" fill="var(--ink-muted)" fontFamily="Arial, sans-serif">Ancestral</text>
      <text x={128 + shift} y="162" fontSize="9.5" fill="var(--accent-ink)" fontFamily="Arial, sans-serif">Selected</text>
      <text x="148" y="34" fontSize="9.5" fill="var(--accent-amber)" fontFamily="Arial, sans-serif">Selection →</text>
      <rect x="0" y="0" width={w} height={h} fill="transparent" />
    </g>
  );
}

export function PaperVisualCard({
  paper,
  variant = 'compact',
  lang,
}: PaperVisualCardProps) {
  const isBn = lang === 'bn';
  const kind = useMemo(() => resolveVisualKind(paper), [paper.id, paper.title, paper.topics]);
  const meta = TOPIC_META[kind];
  const seed = useMemo(
    () => hashSeed(paper.doi || paper.id || paper.title),
    [paper.doi, paper.id, paper.title]
  );
  const year = paper.publishedAt ? paper.publishedAt.slice(0, 4) : '';
  const badge = paper.isNature
    ? `Nature${year ? ` · ${year}` : ''}`
    : paper.isPreprint
      ? `Preprint${year ? ` · ${year}` : ''}`
      : year || (paper.source || 'paper');

  if (variant === 'detail') {
    const rng = createRng(seed);
    return (
      <figure className="overflow-hidden rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] px-3.5 py-2 text-xs">
          <span className="font-medium text-[var(--ink-primary)]">
            {isBn ? meta.bnLabel : meta.enLabel}
          </span>
          <span className="font-code text-[11px] text-[var(--accent-ink)]">{badge}</span>
        </div>
        <div className="specimen-grid-bg p-3 sm:p-4">
          <svg
            viewBox="0 0 420 175"
            role="img"
            aria-label={isBn ? meta.bnLabel : meta.enLabel}
            className="mx-auto block w-full max-w-[580px] h-auto"
          >
            {renderSchematic(kind, rng)}
          </svg>
        </div>
        <figcaption className="border-t border-[var(--hairline)] px-3.5 py-2 text-[11px] text-[var(--ink-muted)]">
          {isBn ? meta.bnCaption : meta.enCaption}
        </figcaption>
      </figure>
    );
  }

  const rng = createRng(seed);
  return (
    <div className="relative overflow-hidden rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] specimen-grid-bg aspect-[16/10] w-full sm:w-[196px] shrink-0">
      <svg
        viewBox="0 0 420 175"
        role="img"
        aria-label={isBn ? meta.bnLabel : meta.enLabel}
        className="h-full w-full p-1.5"
      >
        {renderSchematic(kind, rng)}
      </svg>
      <span className="absolute left-2 top-2 rounded-full border border-[var(--hairline)] bg-[var(--bg-card)]/92 px-2 py-0.5 font-code text-[10px] font-medium text-[var(--ink-primary)]">
        {badge}
      </span>
    </div>
  );
}
