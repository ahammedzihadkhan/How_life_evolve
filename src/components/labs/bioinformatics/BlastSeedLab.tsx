import { useMemo, useState } from 'react';

const DB_RECORDS = [
  {
    id: 'NP_000546 (TP53 Human)',
    seq: 'MEEPQSDPSVEPPLSQETFSDLWKLLPENNVLSPLPSQAMDDLMLSPDDIEQWFTEDPGP',
  },
  {
    id: 'XP_511200 (TP53 Chimp)',
    seq: 'MEEPQSDPSVEPPLSQETFSDLWKLLPENNVLSPLPSQAMDDLMLSPDDIEQWFTEDPGP',
  },
  {
    id: 'NP_035770 (Trp53 Mouse)',
    seq: 'MTAMEESQSDISLELPLSQETFSGLWKLLPPEDILPSPHCMDDLLLPQDVEEFFEGPSEA',
  },
  {
    id: 'WP_001244 (Bacterial Noise)',
    seq: 'MKLLVAGFTTAVALAQAGVTYKDGKTVTFAVGKPTADGKYTFDVKVGDKVTIKGGVTVA',
  },
];

const SIMPLE_SCORE = (a: string, b: string) => {
  if (a === b) return 4;
  const groups = ['KRH', 'DE', 'AVILMFYW', 'STNQCGP'];
  if (groups.some((g) => g.includes(a) && g.includes(b))) return 1;
  return -2;
};

export function BlastSeedLab() {
  const [query, setQuery] = useState('SQETFSDLWKLLPENN');
  const [kSize, setKSize] = useState(3);
  const [seedThreshold, setSeedThreshold] = useState(9);
  const [dbSizeMillions, setDbSizeMillions] = useState(50);
  const [stage, setStage] = useState<1 | 2 | 3>(1);

  const cleanQ = useMemo(
    () => query.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 24) || 'SQETFSDLWKLL',
    [query]
  );

  const analysis = useMemo(() => {
    const queryWords: { word: string; pos: number; selfScore: number }[] = [];
    for (let i = 0; i <= cleanQ.length - kSize; i++) {
      const w = cleanQ.slice(i, i + kSize);
      const selfScore = w.split('').reduce((acc, ch) => acc + SIMPLE_SCORE(ch, ch), 0);
      queryWords.push({ word: w, pos: i, selfScore });
    }

    const hitsByRecord = DB_RECORDS.map((rec) => {
      const seeds: { qPos: number; dbPos: number; qWord: string; dbWord: string; seedScore: number }[] = [];
      for (const qw of queryWords) {
        for (let j = 0; j <= rec.seq.length - kSize; j++) {
          const dbW = rec.seq.slice(j, j + kSize);
          let sc = 0;
          for (let x = 0; x < kSize; x++) {
            sc += SIMPLE_SCORE(qw.word[x], dbW[x]);
          }
          if (sc >= seedThreshold) {
            seeds.push({ qPos: qw.pos, dbPos: j, qWord: qw.word, dbWord: dbW, seedScore: sc });
          }
        }
      }

      let bestHsp = {
        qStart: 0,
        qEnd: 0,
        dbStart: 0,
        dbEnd: 0,
        rawScore: 0,
        qSlice: '',
        dbSlice: '',
      };

      for (const s of seeds) {
        let ql = s.qPos;
        let qr = s.qPos + kSize - 1;
        let dl = s.dbPos;
        let dr = s.dbPos + kSize - 1;
        let curScore = s.seedScore;
        let maxS = curScore;
        let bestBounds = { ql, qr, dl, dr };

        while (ql > 0 && dl > 0) {
          ql--;
          dl--;
          curScore += SIMPLE_SCORE(cleanQ[ql], rec.seq[dl]);
          if (curScore > maxS) {
            maxS = curScore;
            bestBounds = { ql, qr, dl, dr };
          }
          if (maxS - curScore > 6) break;
        }
        ql = bestBounds.ql;
        dl = bestBounds.dl;
        curScore = maxS;
        while (qr < cleanQ.length - 1 && dr < rec.seq.length - 1) {
          qr++;
          dr++;
          curScore += SIMPLE_SCORE(cleanQ[qr], rec.seq[dr]);
          if (curScore > maxS) {
            maxS = curScore;
            bestBounds = { ql, qr, dl, dr };
          }
          if (maxS - curScore > 6) break;
        }

        if (maxS > bestHsp.rawScore) {
          bestHsp = {
            qStart: bestBounds.ql,
            qEnd: bestBounds.qr,
            dbStart: bestBounds.dl,
            dbEnd: bestBounds.dr,
            rawScore: maxS,
            qSlice: cleanQ.slice(bestBounds.ql, bestBounds.qr + 1),
            dbSlice: rec.seq.slice(bestBounds.dl, bestBounds.dr + 1),
          };
        }
      }

      const K = 0.13;
      const lambda = 0.318;
      const m = cleanQ.length;
      const n = dbSizeMillions * 1_000_000;
      const eValue = bestHsp.rawScore > 0 ? K * m * n * Math.exp(-lambda * bestHsp.rawScore) : n;

      return { record: rec, seeds, bestHsp, eValue };
    });

    return { queryWords, hitsByRecord };
  }, [cleanQ, kSize, seedThreshold, dbSizeMillions]);

  function formatEVal(e: number): string {
    if (e < 0.001) return e.toExponential(2);
    if (e > 1000) return Math.round(e).toLocaleString();
    return e.toFixed(3);
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
            Query protein sequence
          </label>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="font-code surface-card h-10 w-full rounded-[8px] px-3 text-xs uppercase text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="surface-raised grid grid-cols-1 gap-2.5 rounded-[12px] p-3 sm:grid-cols-3">
          <div>
            <div className="text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
              Word k={kSize}
            </div>
            <input
              type="range"
              min={2}
              max={4}
              value={kSize}
              onChange={(e) => {
                const nk = Number(e.target.value);
                setKSize(nk);
                setSeedThreshold(nk * 3);
              }}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div>
            <div className="text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
              Seed T≥{seedThreshold}
            </div>
            <input type="range" min={4} max={16} value={seedThreshold} onChange={(e) => setSeedThreshold(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
          </div>
          <div>
            <div className="text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
              DB {dbSizeMillions}M
            </div>
            <input type="range" min={1} max={200} value={dbSizeMillions} onChange={(e) => setDbSizeMillions(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {[
          { id: 1 as const, label: 'Stage 1: k-mer seeds' },
          { id: 2 as const, label: 'Stage 2: HSP extend' },
          { id: 3 as const, label: 'Stage 3: E-value stats' },
        ].map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStage(s.id)}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-2 text-xs font-medium ${
              stage === s.id
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {analysis.hitsByRecord.map((item) => {
          const isSignificant = item.eValue < 1e-2;
          return (
            <div
              key={item.record.id}
              className="surface-card rounded-[12px] p-4"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-code text-xs font-medium text-[var(--ink-primary)]">
                  {item.record.id}
                </span>
                <div className="flex items-center gap-2">
                  <span className="surface-raised rounded-[4px] px-2 py-0.5 text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
                    Seeds: {item.seeds.length}
                  </span>
                  {stage >= 2 && (
                    <span className="rounded-[4px] bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent)] tabular-nums">
                      HSP score: {item.bestHsp.rawScore}
                    </span>
                  )}
                  {stage === 3 && (
                    <span
                      className={`rounded-[4px] px-2 py-0.5 text-xs font-medium tabular-nums ${
                        isSignificant
                          ? 'bg-[var(--accent-soft)] text-[var(--semantic-pos)]'
                          : 'bg-rose-500/10 text-[var(--semantic-neg)]'
                      }`}
                    >
                      E = {formatEVal(item.eValue)}
                    </span>
                  )}
                </div>
              </div>

              {stage === 1 && (
                <div className="text-xs text-[var(--ink-secondary)]">
                  {item.seeds.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {item.seeds.slice(0, 8).map((s, idx) => (
                        <span
                          key={idx}
                          className="font-code rounded-[4px] border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-[var(--semantic-warn)]"
                        >
                          {s.qWord}≈{s.dbWord} (T={s.seedScore})
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[var(--ink-muted)]">
                      No neighborhood seeds passed threshold T={seedThreshold}.
                    </span>
                  )}
                </div>
              )}

              {stage >= 2 && (
                <div className="surface-raised rounded-[8px] p-2.5 font-code text-xs">
                  {item.bestHsp.rawScore > 0 ? (
                    <>
                      <div>
                        <span className="text-[var(--ink-muted)]">Query: </span>
                        <span className="font-medium text-[var(--accent)]">
                          {item.bestHsp.qSlice}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--ink-muted)]">Sbjct: </span>
                        <span className="font-medium text-[var(--semantic-warn)]">
                          {item.bestHsp.dbSlice}
                        </span>
                      </div>
                    </>
                  ) : (
                    <span className="font-sans text-[var(--ink-muted)]">No seeds available to extend.</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
