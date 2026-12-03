import { useMemo, useState } from 'react';

const AA_LIST = ['A', 'R', 'N', 'D', 'C', 'Q', 'E', 'G', 'H', 'I', 'L', 'K', 'M', 'F', 'P', 'S', 'T', 'W', 'Y', 'V'] as const;

const AA_NAMES: Record<string, string> = {
  A: 'Alanine (Hydrophobic)',
  R: 'Arginine (+ Charged)',
  N: 'Asparagine (Polar)',
  D: 'Aspartate (- Charged)',
  C: 'Cysteine (Disulfide)',
  Q: 'Glutamine (Polar)',
  E: 'Glutamate (- Charged)',
  G: 'Glycine (Smallest)',
  H: 'Histidine (+ Charged)',
  I: 'Isoleucine (Branched)',
  L: 'Leucine (Hydrophobic)',
  K: 'Lysine (+ Charged)',
  M: 'Methionine (Sulfur)',
  F: 'Phenylalanine (Aromatic)',
  P: 'Proline (Rigid ring)',
  S: 'Serine (Polar -OH)',
  T: 'Threonine (Polar -OH)',
  W: 'Tryptophan (Large Aromatic)',
  Y: 'Tyrosine (Aromatic -OH)',
  V: 'Valine (Branched)',
};

const BLOSUM62_RAW: number[][] = [
  [4, -1, -2, -2, 0, -1, -1, 0, -2, -1, -1, -1, -1, -2, -1, 1, 0, -3, -2, 0],
  [-1, 5, 0, -2, -3, 1, 0, -2, 0, -3, -2, 2, -1, -3, -2, -1, -1, -3, -2, -3],
  [-2, 0, 6, 1, -3, 0, 0, 0, 1, -3, -3, 0, -2, -3, -2, 1, 0, -4, -2, -3],
  [-2, -2, 1, 6, -3, 0, 2, -1, -1, -3, -4, -1, -3, -3, -1, 0, -1, -4, -3, -3],
  [0, -3, -3, -3, 9, -3, -4, -3, -3, -1, -1, -3, -1, -2, -3, -1, -1, -2, -2, -1],
  [-1, 1, 0, 0, -3, 5, 2, -2, 0, -3, -2, 1, 0, -3, -1, 0, -1, -2, -1, -2],
  [-1, 0, 0, 2, -4, 2, 5, -2, 0, -3, -3, 1, -2, -3, -1, 0, -1, -3, -2, -2],
  [0, -2, 0, -1, -3, -2, -2, 6, -2, -4, -4, -2, -3, -3, -2, 0, -2, -2, -3, -3],
  [-2, 0, 1, -1, -3, 0, 0, -2, 8, -3, -3, -1, -2, -1, -2, -1, -2, -2, 2, -3],
  [-1, -3, -3, -3, -1, -3, -3, -4, -3, 4, 2, -3, 1, 0, -3, -2, -1, -3, -1, 3],
  [-1, -2, -3, -4, -1, -2, -3, -4, -3, 2, 4, -2, 2, 0, -3, -2, -1, -2, -1, 1],
  [-1, 2, 0, -1, -3, 1, 1, -2, -1, -3, -2, 5, -1, -3, -1, 0, -1, -3, -2, -2],
  [-1, -1, -2, -3, -1, 0, -2, -3, -2, 1, 2, -1, 5, 0, -2, -1, -1, -1, -1, 1],
  [-2, -3, -3, -3, -2, -3, -3, -3, -1, 0, 0, -3, 0, 6, -4, -2, -2, 1, 3, -1],
  [-1, -2, -2, -1, -3, -1, -1, -2, -2, -3, -3, -1, -2, -4, 7, -1, -1, -4, -3, -2],
  [1, -1, 1, 0, -1, 0, 0, 0, -1, -2, -2, 0, -1, -2, -1, 4, 1, -3, -2, -2],
  [0, -1, 0, -1, -1, -1, -1, -2, -2, -1, -1, -1, -1, -2, -1, 1, 5, -2, -2, 0],
  [-3, -3, -4, -4, -2, -2, -3, -2, -2, -3, -2, -3, -1, 1, -4, -3, -2, 11, 2, -3],
  [-2, -2, -2, -3, -2, -1, -2, -3, 2, -1, -1, -2, -1, 3, -3, -2, -2, 2, 7, -1],
  [0, -3, -3, -3, -1, -2, -2, -3, -3, 3, 1, -2, 1, -1, -2, -2, 0, -3, -1, 4],
];

function getBlosumScore(a: string, b: string): number {
  const i = AA_LIST.indexOf(a as (typeof AA_LIST)[number]);
  const j = AA_LIST.indexOf(b as (typeof AA_LIST)[number]);
  if (i === -1 || j === -1) return a === b ? 4 : -2;
  return BLOSUM62_RAW[i][j];
}

export function LocalAlignmentBlosumLab() {
  const [tab, setTab] = useState<'sw' | 'blosum'>('sw');
  const [seqA, setSeqA] = useState('KLMHEAGAWGEEQ');
  const [seqB, setSeqB] = useState('YYPAWHEAEZZ');
  const [gapPenalty, setGapPenalty] = useState(-4);
  const [selectedPair, setSelectedPair] = useState<[number, number]>([17, 17]);

  const a = useMemo(() => seqA.toUpperCase().replace(/[^ARNDCQEGHILKMFPSTWYV]/g, '').slice(0, 13) || 'HEAGAWG', [seqA]);
  const b = useMemo(() => seqB.toUpperCase().replace(/[^ARNDCQEGHILKMFPSTWYV]/g, '').slice(0, 12) || 'PAWHEAE', [seqB]);

  const swResult = useMemo(() => {
    const rows = a.length + 1;
    const cols = b.length + 1;
    const dp: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
    const ptr: string[][] = Array.from({ length: rows }, () => Array(cols).fill('zero'));

    let maxScore = 0;
    let maxPos: [number, number] = [0, 0];

    for (let i = 1; i < rows; i++) {
      for (let j = 1; j < cols; j++) {
        const sub = getBlosumScore(a[i - 1], b[j - 1]);
        const diag = dp[i - 1][j - 1] + sub;
        const up = dp[i - 1][j] + gapPenalty;
        const left = dp[i][j - 1] + gapPenalty;
        const best = Math.max(0, diag, up, left);
        dp[i][j] = best;
        if (best === 0) ptr[i][j] = 'zero';
        else if (best === diag) ptr[i][j] = 'diag';
        else if (best === up) ptr[i][j] = 'up';
        else ptr[i][j] = 'left';

        if (best > maxScore) {
          maxScore = best;
          maxPos = [i, j];
        }
      }
    }

    const path = new Set<string>();
    let [ci, cj] = maxPos;
    let alA = '';
    let alB = '';
    let mid = '';
    while (ci > 0 && cj > 0 && dp[ci][cj] > 0) {
      path.add(`${ci},${cj}`);
      const d = ptr[ci][cj];
      if (d === 'diag') {
        alA = a[ci - 1] + alA;
        alB = b[cj - 1] + alB;
        const sc = getBlosumScore(a[ci - 1], b[cj - 1]);
        mid = (a[ci - 1] === b[cj - 1] ? '|' : sc > 0 ? '+' : ' ') + mid;
        ci--;
        cj--;
      } else if (d === 'up') {
        alA = a[ci - 1] + alA;
        alB = '-' + alB;
        mid = ' ' + mid;
        ci--;
      } else {
        alA = '-' + alA;
        alB = b[cj - 1] + alB;
        mid = ' ' + mid;
        cj--;
      }
    }

    return { dp, maxScore, maxPos, path, alA, alB, mid };
  }, [a, b, gapPenalty]);

  const selA = AA_LIST[selectedPair[0]];
  const selB = AA_LIST[selectedPair[1]];
  const selScore = BLOSUM62_RAW[selectedPair[0]][selectedPair[1]];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('sw')}
          className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${tab === 'sw'
            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
            : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
            }`}
        >
          Smith-Waterman grid (BLOSUM62)
        </button>
        <button
          type="button"
          onClick={() => setTab('blosum')}
          className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${tab === 'blosum'
            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
            : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
            }`}
        >
          BLOSUM62 heatmap explorer
        </button>
      </div>

      {tab === 'sw' ? (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Protein 1 (vertical)
              </label>
              <input
                type="text"
                value={seqA}
                onChange={(e) => setSeqA(e.target.value)}
                className="font-code surface-card h-10 w-full rounded-[8px] px-3 text-xs uppercase text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Protein 2 (horizontal)
              </label>
              <input
                type="text"
                value={seqB}
                onChange={(e) => setSeqB(e.target.value)}
                className="font-code surface-card h-10 w-full rounded-[8px] px-3 text-xs uppercase text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div className="surface-raised rounded-[12px] p-3">
              <div className="flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Gap penalty</span>
                <span className="text-[var(--semantic-neg)] tabular-nums">{gapPenalty}</span>
              </div>
              <input
                type="range"
                min={-8}
                max={-1}
                value={gapPenalty}
                onChange={(e) => setGapPenalty(Number(e.target.value))}
                className="w-full accent-[var(--semantic-neg)]"
              />
            </div>
          </div>

          <div className="surface-card overflow-x-auto rounded-[12px] p-3">
            <table className="mx-auto border-collapse font-code text-xs">
              <thead>
                <tr>
                  <th className="h-8 w-8" />
                  <th className="h-8 w-9 text-[var(--ink-muted)]">–</th>
                  {b.split('').map((ch, j) => (
                    <th key={j} className="h-8 w-9 font-medium text-[var(--accent)]">
                      {ch}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {swResult.dp.map((row, i) => (
                  <tr key={i}>
                    <th className="h-9 w-8 font-medium text-[var(--semantic-warn)]">
                      {i === 0 ? '–' : a[i - 1]}
                    </th>
                    {row.map((val, j) => {
                      const onPath = swResult.path.has(`${i},${j}`);
                      const isPeak = i === swResult.maxPos[0] && j === swResult.maxPos[1];
                      const heat = swResult.maxScore > 0 ? Math.min(1, val / swResult.maxScore) : 0;
                      return (
                        <td key={j} className="p-0.5">
                          <div
                            style={
                              !onPath && val > 0
                                ? { backgroundColor: `rgba(27, 107, 86, ${heat * 0.25})` }
                                : undefined
                            }
                            className={`flex h-9 w-9 items-center justify-center rounded-[4px] border text-xs font-medium tabular-nums ${isPeak
                              ? 'border-amber-500 bg-amber-500 text-slate-950 ring-2 ring-amber-400/50'
                              : onPath
                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                                : val === 0
                                  ? 'border-[var(--hairline)] bg-[var(--bg-raised)] text-[var(--ink-muted)]'
                                  : 'border-[var(--hairline-strong)] text-[var(--ink-primary)]'
                              }`}
                          >
                            {val}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--accent)]">
              <span>Extracted local conserved island</span>
              <span className="tabular-nums">Peak score: {swResult.maxScore}</span>
            </div>
            <pre className="font-code text-sm leading-snug tracking-widest text-[var(--ink-primary)]">
              {`${swResult.alA || '—'}\n${swResult.mid}\n${swResult.alB || '—'}`}
            </pre>
            <p className="prose-reading mt-2 text-xs text-[var(--ink-secondary)]">
              Notice how the flanking mismatches clamp to 0, isolating the conserved domain cleanly.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="surface-card overflow-x-auto rounded-[12px] p-3">
            <table className="mx-auto border-collapse font-code text-[11px]">
              <thead>
                <tr>
                  <th className="h-6 w-6" />
                  {AA_LIST.map((aa, j) => (
                    <th
                      key={aa}
                      className={`h-6 w-7 font-medium ${selectedPair[1] === j ? 'text-[var(--semantic-warn)]' : 'text-[var(--ink-muted)]'
                        }`}
                    >
                      {aa}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {AA_LIST.map((aaRow, i) => (
                  <tr key={aaRow}>
                    <th
                      className={`h-6 w-6 font-medium ${selectedPair[0] === i ? 'text-[var(--semantic-warn)]' : 'text-[var(--ink-muted)]'
                        }`}
                    >
                      {aaRow}
                    </th>
                    {BLOSUM62_RAW[i].map((score, j) => {
                      const active = selectedPair[0] === i && selectedPair[1] === j;
                      const bgClass =
                        score >= 6
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                          : score > 0
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                            : score === 0
                              ? 'bg-[var(--bg-raised)] text-[var(--ink-secondary)]'
                              : 'bg-rose-500/10 text-[var(--semantic-neg)]';
                      return (
                        <td key={j} className="p-[1px]">
                          <button
                            type="button"
                            onClick={() => setSelectedPair([i, j])}
                            className={`btn-transition flex h-6 w-7 items-center justify-center rounded-[2px] font-medium tabular-nums ${bgClass} ${active ? 'relative z-10 ring-2 ring-amber-500' : ''
                              }`}
                          >
                            {score}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="surface-raised rounded-[12px] p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-code font-medium text-[var(--accent)]">
                  {selA} ↔ {selB}
                </span>
                <span className="mx-2 text-[var(--ink-muted)]">|</span>
                <span className="text-xs text-[var(--ink-secondary)]">
                  {AA_NAMES[selA]} &amp; {AA_NAMES[selB]}
                </span>
              </div>
              <div className="rounded-[8px] bg-[var(--accent)] px-3 py-1 text-xs font-medium text-[var(--accent-ink)] tabular-nums">
                BLOSUM62 score: {selScore > 0 ? `+${selScore}` : selScore}
              </div>
            </div>
            <p className="prose-reading mt-2 text-xs text-[var(--ink-secondary)]">
              {selScore >= 4
                ? 'Rare or strictly conserved identity — evolution strongly protects this residue, yielding a high bonus.'
                : selScore > 0
                  ? 'Conservative substitution — biochemically similar residues that preserve protein structure.'
                  : 'Non-conservative substitution — distinct size or charge causes a negative log-odds penalty.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
