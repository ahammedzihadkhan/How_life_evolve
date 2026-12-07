import { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, StepForward } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

type BacteriaType = 'sensitive' | 'partial' | 'resistant';
type ProtocolMode = 'full' | 'early_stop' | 'none';

interface DishSnapshot {
  day: number;
  cells: BacteriaType[];
  drugActive: boolean;
}

const TOTAL_CELLS = 36;

// Deterministic initial colony: 31 sensitive, 4 partial, 1 resistant mutant already present before treatment.
const INITIAL_CELLS: BacteriaType[] = Array.from({ length: TOTAL_CELLS }, (_, idx) => {
  if (idx === 17) return 'resistant';
  if (idx === 7 || idx === 12 || idx === 24 || idx === 29) return 'partial';
  return 'sensitive';
});

function computeNextDay(prev: DishSnapshot, mode: ProtocolMode): DishSnapshot {
  const nextDay = prev.day + 1;
  const drugActive =
    mode === 'full' ? nextDay <= 10 : mode === 'early_stop' ? nextDay <= 4 : false;

  const counts = { sensitive: 0, partial: 0, resistant: 0 };
  for (const c of prev.cells) counts[c] += 1;

  let nextSen = counts.sensitive;
  let nextPar = counts.partial;
  let nextRes = counts.resistant;

  if (drugActive) {
    // Antibiotic eliminates sensitive cells fast, partial cells slowly, while freeing room for resistant cells.
    nextSen = Math.max(0, Math.floor(counts.sensitive * 0.42));
    nextPar = nextDay > 5 ? Math.max(0, Math.floor(counts.partial * 0.65)) : counts.partial;
    const growthRate = mode === 'early_stop' ? 1.35 : 1.15;
    nextRes = Math.min(TOTAL_CELLS, Math.max(counts.resistant, Math.round(counts.resistant * growthRate)));
  } else if (mode === 'early_stop' && nextDay > 4) {
    // Stopping early leaves hardy survivors without competition; resistant superbugs take over the colony.
    nextRes = Math.min(TOTAL_CELLS, Math.max(1, Math.round(counts.resistant * 1.65)));
    nextPar = Math.min(TOTAL_CELLS - nextRes, counts.partial + 1);
    nextSen = Math.max(0, TOTAL_CELLS - nextRes - nextPar);
  } else {
    // Without antibiotic pressure, sensitive strains replicate slightly faster because resistance carries a metabolic cost.
    nextSen = Math.min(TOTAL_CELLS, counts.sensitive + (counts.resistant > 1 ? 1 : 0));
    nextRes = Math.max(1, TOTAL_CELLS - nextSen - counts.partial);
    nextPar = Math.max(0, TOTAL_CELLS - nextSen - nextRes);
  }

  // Normalize exact 36 dish slots cleanly
  const normalizedRes = Math.min(TOTAL_CELLS, nextRes);
  const normalizedPar = Math.min(TOTAL_CELLS - normalizedRes, nextPar);
  const normalizedSen = Math.max(0, TOTAL_CELLS - normalizedRes - normalizedPar);

  const cells: BacteriaType[] = [];
  for (let i = 0; i < normalizedSen; i += 1) cells.push('sensitive');
  for (let i = 0; i < normalizedPar; i += 1) cells.push('partial');
  for (let i = 0; i < normalizedRes; i += 1) cells.push('resistant');

  // Spread strains deterministically across grid coordinates so spatial clusters look natural
  const spread: BacteriaType[] = new Array(TOTAL_CELLS);
  const stride = 7;
  for (let i = 0; i < TOTAL_CELLS; i += 1) {
    spread[(i * stride) % TOTAL_CELLS] = cells[i] ?? 'sensitive';
  }

  return { day: nextDay, cells: spread, drugActive };
}

export function AntibioticResistanceLab() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const [mode, setMode] = useState<ProtocolMode>('early_stop');
  const [history, setHistory] = useState<DishSnapshot[]>([
    { day: 1, cells: INITIAL_CELLS, drugActive: true },
  ]);
  const [isPlaying, setIsPlaying] = useState(false);

  const latest = history[history.length - 1];
  const counts = latest.cells.reduce(
    (acc, cur) => {
      acc[cur] += 1;
      return acc;
    },
    { sensitive: 0, partial: 0, resistant: 0 }
  );

  const resetDish = (nextMode: ProtocolMode = mode) => {
    setIsPlaying(false);
    setMode(nextMode);
    setHistory([
      {
        day: 1,
        cells: INITIAL_CELLS,
        drugActive: nextMode !== 'none',
      },
    ]);
  };

  const stepDay = () => {
    setHistory((prev) => {
      const cur = prev[prev.length - 1];
      if (cur.day >= 12) {
        setIsPlaying(false);
        return prev;
      }
      return [...prev, computeNextDay(cur, mode)];
    });
  };

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setHistory((prev) => {
        const cur = prev[prev.length - 1];
        if (cur.day >= 12) {
          setIsPlaying(false);
          return prev;
        }
        return [...prev, computeNextDay(cur, mode)];
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [isPlaying, mode]);

  const protocolBtnClass = (active: boolean) =>
    active
      ? 'bg-[var(--accent)] text-[var(--on-accent)]'
      : 'bg-[var(--bg-raised)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn
              ? 'পরীক্ষা ১: অ্যান্টিবায়োটিক কোর্স মাঝপথে থামালে কী ঘটে?'
              : 'Experiment 1: Why Stopping Antibiotics Early Breeds Superbugs'}
          </h3>
          <p className="text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'সবুজ = দুর্বল ব্যাকটেরিয়া · হলুদ = মাঝারি সহনশীল · লাল = শক্তিশালী মিউট্যান্ট (Baym et al., Science 2016)'
              : 'Green = drug-sensitive · Amber = partial tolerance · Red = resistant mutant (Baym et al., Science 2016)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => resetDish('early_stop')}
            className={`btn-transition rounded-[8px] px-3 py-1.5 text-xs font-medium ${protocolBtnClass(mode === 'early_stop')}`}
          >
            {isBn ? '৪ দিন পর ওষুধ বন্ধ' : 'Stop Early (Day 4)'}
          </button>
          <button
            type="button"
            onClick={() => resetDish('full')}
            className={`btn-transition rounded-[8px] px-3 py-1.5 text-xs font-medium ${protocolBtnClass(mode === 'full')}`}
          >
            {isBn ? 'পুরো ১০ দিন কোর্স' : 'Full 10-Day Course'}
          </button>
          <button
            type="button"
            onClick={() => resetDish('none')}
            className={`btn-transition rounded-[8px] px-3 py-1.5 text-xs font-medium ${protocolBtnClass(mode === 'none')}`}
          >
            {isBn ? 'ওষুধ ছাড়া' : 'No Antibiotic'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Petri Dish Grid */}
        <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-code">
            <span className="text-[var(--ink-primary)]">
              {isBn ? `দিন ${latest.day} / ১২` : `Day ${latest.day} / 12`}
            </span>
            <span
              className="rounded px-2 py-0.5 font-medium"
              style={{
                backgroundColor: latest.drugActive
                  ? 'var(--accent-soft)'
                  : 'rgba(185, 28, 28, 0.14)',
                color: latest.drugActive ? 'var(--accent-ink)' : 'var(--semantic-neg)',
              }}
            >
              {latest.drugActive
                ? isBn
                  ? 'অ্যান্টিবায়োটিক সক্রিয়'
                  : 'Antibiotic Active'
                : isBn
                  ? 'ওষুধ বন্ধ'
                  : 'No Drug Present'}
            </span>
          </div>

          <svg
            viewBox="0 0 260 260"
            className="mx-auto w-full max-w-[230px]"
            role="img"
            aria-label="Bacterial colony Petri dish simulation"
          >
            <circle
              cx="130"
              cy="130"
              r="122"
              fill="var(--bg-card)"
              stroke="var(--hairline-strong)"
              strokeWidth="2"
            />
            {latest.cells.map((cell, idx) => {
              const col = idx % 6;
              const row = Math.floor(idx / 6);
              const cx = 62 + col * 27;
              const cy = 62 + row * 27;
              const fill =
                cell === 'resistant'
                  ? 'var(--semantic-neg)'
                  : cell === 'partial'
                    ? 'var(--semantic-warn)'
                    : 'var(--semantic-pos)';
              return (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={cell === 'resistant' ? 9 : 7.5}
                  fill={fill}
                  opacity={0.92}
                />
              );
            })}
          </svg>

          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3.5 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? (isBn ? 'থামাও' : 'Pause') : isBn ? 'চালু করো' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={stepDay}
              className="btn-transition inline-flex h-9 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--ink-primary)]"
            >
              <StepForward className="h-3.5 w-3.5" />
              <span>{isBn ? '+১ দিন' : '+1 Day'}</span>
            </button>
            <button
              type="button"
              onClick={() => resetDish(mode)}
              className="btn-transition inline-flex h-9 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isBn ? 'রিসেট' : 'Reset'}</span>
            </button>
          </div>
        </div>

        {/* Live Counts & Plain Explanation */}
        <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h4 className="text-xs font-medium uppercase tracking-wide text-[var(--ink-muted)]">
              {isBn ? 'জীবাণু দলের পরিবর্তন' : 'Colony Composition'}
            </h4>

            <div className="space-y-2 text-xs">
              {[
                {
                  labelEn: 'Sensitive Bacteria',
                  labelBn: 'ওষুধ-সংবেদনশীল',
                  count: counts.sensitive,
                  color: 'var(--semantic-pos)',
                },
                {
                  labelEn: 'Partial Mutants',
                  labelBn: 'আংশিক সহনশীল',
                  count: counts.partial,
                  color: 'var(--semantic-warn)',
                },
                {
                  labelEn: 'Resistant Superbugs',
                  labelBn: 'ওষুধ-প্রতিরোধী সুপারবাগ',
                  count: counts.resistant,
                  color: 'var(--semantic-neg)',
                },
              ].map((row) => (
                <div key={row.labelEn} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">
                      {isBn ? row.labelBn : row.labelEn}
                    </span>
                    <span className="font-code font-medium text-[var(--ink-primary)]">
                      {row.count} / {TOTAL_CELLS}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.round((row.count / TOTAL_CELLS) * 100)}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
            <strong className="text-[var(--ink-primary)]">
              {isBn ? 'কেন এটি বিবর্তনের বাস্তব প্রমাণ: ' : 'Why this proves evolution matters: '}
            </strong>
            {mode === 'early_stop'
              ? isBn
                ? '৪ দিন পর সুস্থ বোধ করে ওষুধ বন্ধ করলে দুর্বল জীবাণুগুলো মরে যায়, কিন্তু লাল মিউট্যান্টরা বেঁচে গিয়ে পুরো প্লেট দখল করে।'
                : 'Stopping on Day 4 clears weak green cells while handing free space and nutrients to resistant red mutants.'
              : mode === 'full'
                ? isBn
                  ? 'পুরো ১০ দিন ওষুধ চালিয়ে গেলে সংবেদনশীল ও আংশিক দল নির্মূল হয় এবং শরীরে বাকি অংশ রোগপ্রতিরোধ ব্যবস্থা সামলে নেয়।'
                  : 'Completing the full 10-day course eliminates early partial mutants before they accumulate stronger resistance.'
                : isBn
                  ? 'ওষুধ না থাকলে সাধারণ সবুজ ব্যাকটেরিয়াই দ্রুত বাড়ে; প্রতিরোধী লাল মিউট্যান্ট তৈরি হতে বাড়তি শক্তি খরচ হয় বলে বিরল থাকে।'
                  : 'Without the drug filter, resistance carries an energy cost, so fast-growing green cells outnumber red mutants.'}
          </div>
        </div>
      </div>
    </div>
  );
}
