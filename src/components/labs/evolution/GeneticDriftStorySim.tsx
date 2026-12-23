import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RefreshCw, StepForward, Zap } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { useInViewport } from '../../../hooks/useInViewport';

type SimTab = 'bottleneck' | 'buri' | 'kimura';

interface BottleneckPreset {
  id: 'pingelap' | 'seals' | 'founders';
  labelEn: string;
  labelBn: string;
  survivors: number;
  noteEn: string;
  noteBn: string;
}

const BOTTLENECK_PRESETS: BottleneckPreset[] = [
  {
    id: 'pingelap',
    labelEn: 'Pingelap Typhoon 1775 (N=20)',
    labelBn: 'পিঙ্গেলাপ ঘূর্ণিঝড় ১৭৭৫ (N=২০)',
    survivors: 20,
    noteEn: '20 survivors rebuilt an atoll population; rare CNGB3 color-blindness allele surged.',
    noteBn: 'মাত্র ২০ জন বেঁচে থাকা মানুষ দ্বীপ পুনর্গঠন করে; বিরল CNGB3 অ্যালিল দ্রুত বেড়ে যায়।',
  },
  {
    id: 'seals',
    labelEn: 'Elephant Seal Hunt (N=25)',
    labelBn: 'এলিফ্যান্ট সিল শিকার (N=২৫)',
    survivors: 25,
    noteEn: 'Late-1800s sealing squeezed tens of thousands down to ~20-100 survivors.',
    noteBn: '১৮০০-এর দশকের শেষভাগে শিকারের ফলে জনসংখ্যা নেমে আসে ~২০-১০০ জনে।',
  },
  {
    id: 'founders',
    labelEn: 'Small Island Founders (N=10)',
    labelBn: 'ক্ষুদ্র দ্বীপ প্রতিষ্ঠাতা (N=১০)',
    survivors: 10,
    noteEn: '10 random migrants lose rare variants immediately and skew common ones.',
    noteBn: '১০ জন অভিবাসী হঠাৎ আলাদা হলে দুর্লভ ভ্যারিয়েন্ট দ্রুত হারিয়ে যায়।',
  },
];

const ALLELES = [
  { id: 'teal', nameEn: 'Allele A (Teal)', nameBn: 'অ্যালিল A (টিল)', color: '#0f766e' },
  { id: 'amber', nameEn: 'Allele B (Amber)', nameBn: 'অ্যালিল B (অ্যাম্বার)', color: '#d97706' },
  { id: 'coral', nameEn: 'Allele C (Coral)', nameBn: 'অ্যালিল C (কোরাল)', color: '#e11d48' },
  { id: 'slate', nameEn: 'Allele D (Slate)', nameBn: 'অ্যালিল D (স্লেট)', color: '#4f46e5' },
] as const;

const JAR_TOTAL = 60;
const INITIAL_COUNTS = [15, 15, 15, 15];

function samplePopulation(sourceCounts: number[], drawSize: number): number[] {
  const total = sourceCounts.reduce((a, b) => a + b, 0);
  if (total <= 0) return [0, 0, 0, 0];
  const next = [0, 0, 0, 0];
  for (let i = 0; i < drawSize; i++) {
    let r = Math.random() * total;
    for (let k = 0; k < sourceCounts.length; k++) {
      r -= sourceCounts[k];
      if (r <= 0 || k === sourceCounts.length - 1) {
        next[k]++;
        break;
      }
    }
  }
  return next;
}

function generateBuriTrajectory(numLines = 107, gens = 19, geneCopies = 32): number[][] {
  const history: number[][] = [];
  let lines = Array.from({ length: numLines }, () => geneCopies / 2);
  history.push([...lines]);

  for (let g = 1; g <= gens; g++) {
    lines = lines.map((k) => {
      if (k === 0 || k === geneCopies) return k;
      const p = k / geneCopies;
      let nextK = 0;
      for (let draw = 0; draw < geneCopies; draw++) {
        if (Math.random() < p) nextK++;
      }
      return nextK;
    });
    history.push([...lines]);
  }
  return history;
}

export function GeneticDriftStorySim() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { ref: viewRef, isInView } = useInViewport<HTMLElement>();
  const [activeTab, setActiveTab] = useState<SimTab>('bottleneck');

  // Tab 1 state: Bottleneck Jar
  const [presetId, setPresetId] = useState<BottleneckPreset['id']>('pingelap');
  const [jarCounts, setJarCounts] = useState<number[]>(INITIAL_COUNTS);
  const [survivorSample, setSurvivorSample] = useState<number[] | null>(null);
  const [jarGen, setJarGen] = useState(0);
  const [bottleneckCount, setBottleneckCount] = useState(0);

  const activePreset =
    BOTTLENECK_PRESETS.find((p) => p.id === presetId) ?? BOTTLENECK_PRESETS[0];

  const handleTriggerBottleneck = () => {
    const survivors = samplePopulation(jarCounts, activePreset.survivors);
    const rebounded = samplePopulation(survivors, JAR_TOTAL);
    setSurvivorSample(survivors);
    setJarCounts(rebounded);
    setJarGen((g) => g + 1);
    setBottleneckCount((b) => b + 1);
  };

  const handleStepGen = () => {
    const next = samplePopulation(jarCounts, JAR_TOTAL);
    setSurvivorSample(null);
    setJarCounts(next);
    setJarGen((g) => g + 1);
  };

  const handleResetJar = () => {
    setJarCounts(INITIAL_COUNTS);
    setSurvivorSample(null);
    setJarGen(0);
    setBottleneckCount(0);
  };

  const jarMarbles = useMemo(() => {
    const items: Array<{ alleleIdx: number; x: number; y: number; color: string }> = [];
    let cursor = 0;
    const cols = 10;
    jarCounts.forEach((cnt, aIdx) => {
      for (let i = 0; i < cnt; i++) {
        const col = cursor % cols;
        const row = Math.floor(cursor / cols);
        items.push({
          alleleIdx: aIdx,
          x: 24 + col * 24 + (row % 2 === 0 ? 0 : 5),
          y: 24 + row * 22,
          color: ALLELES[aIdx].color,
        });
        cursor++;
      }
    });
    return items;
  }, [jarCounts]);

  const survivingAlleleCount = jarCounts.filter((c) => c > 0).length;

  // Tab 2 state: Peter Buri 107-Bottle Lab
  const [buriHistory, setBuriHistory] = useState<number[][]>(() => generateBuriTrajectory());
  const [buriGen, setBuriGen] = useState(0);
  const [buriPlaying, setBuriPlaying] = useState(false);

  useEffect(() => {
    if (!buriPlaying || activeTab !== 'buri' || !isInView) return;
    const id = window.setInterval(() => {
      setBuriGen((g) => {
        if (g >= 19) {
          setBuriPlaying(false);
          return 19;
        }
        return g + 1;
      });
    }, 450);
    return () => window.clearInterval(id);
  }, [buriPlaying, activeTab, isInView]);

  const buriSnapshot = useMemo(() => {
    const lineCounts = buriHistory[buriGen] ?? buriHistory[0];
    const bins = Array.from({ length: 9 }, () => 0); // p=0, 1..4, 5..8, ... 32
    let lostCount = 0;
    let fixedCount = 0;
    let hetSum = 0;

    lineCounts.forEach((k) => {
      const p = k / 32;
      hetSum += 2 * p * (1 - p);
      if (k === 0) {
        lostCount++;
        bins[0]++;
      } else if (k === 32) {
        fixedCount++;
        bins[8]++;
      } else {
        const idx = Math.min(7, Math.max(1, Math.floor((k / 32) * 7) + 1));
        bins[idx]++;
      }
    });

    const obsHet = hetSum / lineCounts.length;
    const theoHet = 0.5 * Math.pow(1 - 1 / 32, buriGen);
    return { bins, lostCount, fixedCount, obsHet, theoHet };
  }, [buriHistory, buriGen]);

  // Tab 3 state: Kimura Neutral Clock
  const [kimuraNe, setKimuraNe] = useState(500);
  const muPerMil = 2.0; // 2e-6 * 1e6 -> per million loci/sites visual index
  const newMutantsIndex = (2 * kimuraNe * muPerMil) / 1000;
  const fixProbPct = (1 / (2 * kimuraNe)) * 100;

  return (
    <section
      ref={viewRef}
      aria-label={isBn ? 'জেনেটিক ড্রিফট সিমুলেশন স্টুডিও' : 'Genetic Drift Simulation Studio'}
      className="space-y-4 font-ui"
    >
      {/* Header + 3 Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--hairline)] pb-3">
        <div>
          <div className="text-[11px] font-code text-[var(--accent-ink)]">
            {isBn ? 'লাইভ সিমুলেশন গ্রাফিক' : 'Interactive Simulation Graphic'}
          </div>
          <h4 className="font-display text-base sm:text-lg text-[var(--ink-primary)]">
            {isBn
              ? 'কীভাবে অন্ধ ভাগ্য অ্যালিল মুছে দেয় বা স্থায়ী করে'
              : 'Watch Blind Luck Erase or Fix Alleles'}
          </h4>
        </div>

        <div className="inline-flex flex-wrap gap-1 rounded-[10px] bg-[var(--bg-card)] p-1 hairline-all">
          {(
            [
              { id: 'bottleneck', en: 'Bottleneck Jar', bn: 'বটলনেক জার' },
              { id: 'buri', en: 'Buri 107 Flies', bn: 'বুরি ১০৭ মাছি' },
              { id: 'kimura', en: 'Kimura Clock', bn: 'কিমুরা ঘড়ি' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="btn-transition rounded-[7px] px-2.5 py-1.5 text-xs font-medium"
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                {isBn ? tab.bn : tab.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: BOTTLENECK & FOUNDER JAR */}
      {activeTab === 'bottleneck' && (
        <div className="space-y-4">
          {/* Scenario Selector + Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {BOTTLENECK_PRESETS.map((p) => {
                const selected = presetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPresetId(p.id)}
                    className="btn-transition rounded-[8px] px-2.5 py-1.5 text-xs font-medium hairline-all"
                    style={
                      selected
                        ? {
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-ink)',
                            borderColor: 'var(--accent)',
                          }
                        : {
                            backgroundColor: 'var(--bg-card)',
                            color: 'var(--ink-secondary)',
                          }
                    }
                  >
                    {isBn ? p.labelBn : p.labelEn}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleTriggerBottleneck}
                className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
                style={{ backgroundColor: '#b45309', color: '#ffffff' }}
              >
                <Zap className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>{isBn ? 'বটলনেক ঘটাও' : 'Trigger Bottleneck'}</span>
              </button>
              <button
                type="button"
                onClick={handleStepGen}
                className="btn-transition inline-flex items-center gap-1 rounded-[8px] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] hairline-all hover:border-[var(--accent)]"
              >
                <StepForward className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>{isBn ? '+১ প্রজন্ম' : '+1 Gen'}</span>
              </button>
              <button
                type="button"
                onClick={handleResetJar}
                className="btn-transition inline-flex items-center gap-1 rounded-[8px] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hairline-all hover:text-[var(--ink-primary)]"
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>{isBn ? 'রিসেট' : 'Reset'}</span>
              </button>
            </div>
          </div>

          <p className="text-xs text-[var(--ink-muted)]">
            {isBn ? activePreset.noteBn : activePreset.noteEn}
          </p>

          {/* Visual Jar + Live Allele Share Readout */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[270px_minmax(0,1fr)]">
            <div className="rounded-[12px] bg-[var(--bg-card)] p-3 hairline-all flex flex-col items-center justify-center">
              <svg
                viewBox="0 0 264 172"
                className="w-full max-w-[264px]"
                aria-label="Allele jar of 60 gene copies"
              >
                <rect
                  x="8"
                  y="8"
                  width="248"
                  height="156"
                  rx="14"
                  fill="none"
                  stroke="var(--hairline-strong)"
                  strokeWidth="1.5"
                />
                {jarMarbles.map((m, idx) => (
                  <circle
                    key={idx}
                    cx={m.x}
                    cy={m.y}
                    r="8.2"
                    fill={m.color}
                    fillOpacity="0.92"
                    stroke="#ffffff"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                ))}
              </svg>
              <div className="mt-1.5 flex w-full items-center justify-between px-1 font-code text-[11px] tabular-nums text-[var(--ink-muted)]">
                <span>
                  {isBn ? `প্রজন্ম ${jarGen}` : `Gen ${jarGen}`}
                </span>
                <span>
                  {isBn
                    ? `বটলনেক: ${bottleneckCount}`
                    : `Bottlenecks: ${bottleneckCount}`}
                </span>
                <span>
                  {isBn
                    ? `টিঁকে থাকা অ্যালিল: ${survivingAlleleCount}/4`
                    : `Active: ${survivingAlleleCount}/4`}
                </span>
              </div>
            </div>

            <div className="rounded-[12px] bg-[var(--bg-card)] p-3.5 hairline-all space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--ink-primary)]">
                  {isBn
                    ? 'জিন পুলে অ্যালিলের অংশ (শুরুতে প্রতিটি ২৫%)'
                    : 'Allele Shares in Population (Started 25% Each)'}
                </span>
                <span className="font-code text-[11px] tabular-nums text-[var(--ink-muted)]">
                  N = {JAR_TOTAL}
                </span>
              </div>

              <div className="space-y-2.5">
                {ALLELES.map((al, i) => {
                  const count = jarCounts[i];
                  const pct = Math.round((count / JAR_TOTAL) * 100);
                  const surv = survivorSample ? survivorSample[i] : null;
                  const extinct = count === 0;
                  return (
                    <div key={al.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: al.color }}
                          />
                          <span>{isBn ? al.nameBn : al.nameEn}</span>
                          {extinct && (
                            <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-code text-[10px] text-rose-600 dark:text-rose-300">
                              {isBn ? 'বিলুপ্ত' : 'Lost (0%)'}
                            </span>
                          )}
                        </span>
                        <span className="font-code text-[11px] tabular-nums text-[var(--ink-secondary)]">
                          {surv !== null && (
                            <span className="mr-2 text-[var(--ink-muted)]">
                              ({isBn ? 'বেঁচেছে' : 'surv'}: {surv}/{activePreset.survivors})
                            </span>
                          )}
                          {count}/{JAR_TOTAL} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: al.color,
                            transition: 'width 240ms var(--ease-ui)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PETER BURI (1956) 107-BOTTLE DROSOPHILA LAB */}
      {activeTab === 'buri' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (buriGen >= 19) setBuriGen(0);
                  setBuriPlaying((p) => !p);
                }}
                className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                {buriPlaying ? (
                  <Pause className="h-3.5 w-3.5" strokeWidth={1.8} />
                ) : (
                  <Play className="h-3.5 w-3.5" strokeWidth={1.8} />
                )}
                <span>
                  {buriPlaying
                    ? isBn
                      ? 'থামান'
                      : 'Pause'
                    : isBn
                      ? '১৯ প্রজন্ম চালান'
                      : 'Animate 19 Gens'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBuriPlaying(false);
                  setBuriHistory(generateBuriTrajectory());
                  setBuriGen(0);
                }}
                className="btn-transition inline-flex items-center gap-1 rounded-[8px] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hairline-all hover:text-[var(--ink-primary)]"
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>{isBn ? 'নতুন ১০৭ বোতল' : 'New 107 Bottles'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs font-code tabular-nums">
              <span className="text-[var(--ink-muted)]">
                {isBn ? 'প্রজন্ম:' : 'Gen:'} {buriGen}/19
              </span>
              <input
                type="range"
                min={0}
                max={19}
                value={buriGen}
                onChange={(e) => {
                  setBuriPlaying(false);
                  setBuriGen(Number(e.target.value));
                }}
                aria-label="Buri generation slider"
                className="w-28 accent-[var(--accent)]"
              />
            </div>
          </div>

          <div className="rounded-[12px] bg-[var(--bg-card)] p-3.5 hairline-all space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-[8px] bg-[var(--bg-raised)] px-2 py-2">
                <div className="text-[10.5px] text-[var(--ink-muted)]">
                  {isBn ? 'bw হারিয়েছে (0%)' : 'Lost bw (0%)'}
                </div>
                <div className="font-math text-sm font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                  {buriSnapshot.lostCount} / 107
                </div>
              </div>
              <div className="rounded-[8px] bg-[var(--bg-raised)] px-2 py-2">
                <div className="text-[10.5px] text-[var(--ink-muted)]">
                  {isBn ? 'হেটেরোজাইগোসিটি' : 'Mean Het (Obs / Theo)'}
                </div>
                <div className="font-math text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                  {buriSnapshot.obsHet.toFixed(3)} / {buriSnapshot.theoHet.toFixed(3)}
                </div>
              </div>
              <div className="rounded-[8px] bg-[var(--bg-raised)] px-2 py-2">
                <div className="text-[10.5px] text-[var(--ink-muted)]">
                  {isBn ? 'bw75 স্থায়ী (100%)' : 'Fixed bw75 (100%)'}
                </div>
                <div className="font-math text-sm font-semibold tabular-nums text-[var(--accent-ink)]">
                  {buriSnapshot.fixedCount} / 107
                </div>
              </div>
            </div>

            {/* 9-Bin Distribution Histogram */}
            <svg viewBox="0 0 360 124" className="w-full" aria-label="Buri 107-bottle histogram">
              {buriSnapshot.bins.map((cnt, idx) => {
                const maxH = 78;
                const h = Math.min(maxH, Math.max(2, (cnt / 107) * maxH * 1.4));
                const x = 14 + idx * 38;
                const y = 98 - h;
                const isEdge = idx === 0 || idx === 8;
                const fill =
                  idx === 0
                    ? '#e11d48'
                    : idx === 8
                      ? '#0f766e'
                      : 'var(--accent)';
                const opacity = isEdge ? 0.92 : 0.45;
                return (
                  <g key={idx}>
                    <rect
                      x={x}
                      y={y}
                      width="28"
                      height={h}
                      rx="4"
                      fill={fill}
                      fillOpacity={opacity}
                    />
                    <text
                      x={x + 14}
                      y={y - 5}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="var(--ink-secondary)"
                    >
                      {cnt}
                    </text>
                  </g>
                );
              })}
              <line
                x1="10"
                y1="99"
                x2="350"
                y2="99"
                stroke="var(--hairline-strong)"
                strokeWidth="1"
              />
              <text x="28" y="114" textAnchor="middle" fontSize="9.5" fill="var(--ink-muted)">
                0%
              </text>
              <text x="180" y="114" textAnchor="middle" fontSize="9.5" fill="var(--ink-muted)">
                50% (Start)
              </text>
              <text x="332" y="114" textAnchor="middle" fontSize="9.5" fill="var(--ink-muted)">
                100%
              </text>
            </svg>
          </div>
        </div>
      )}

      {/* TAB 3: KIMURA NEUTRAL CLOCK (k = mu) */}
      {activeTab === 'kimura' && (
        <div className="space-y-4">
          <div className="rounded-[12px] bg-[var(--bg-card)] p-4 hairline-all space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-[var(--ink-primary)]">
                {isBn
                  ? `কার্যকর জনসংখ্যা (Ne): ${kimuraNe.toLocaleString()}`
                  : `Effective Population Size (Ne): ${kimuraNe.toLocaleString()}`}
              </label>
              <input
                type="range"
                min={50}
                max={5000}
                step={50}
                value={kimuraNe}
                onChange={(e) => setKimuraNe(Number(e.target.value))}
                aria-label="Effective population size Ne"
                className="w-48 accent-[var(--accent)]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-[10px] bg-[var(--bg-raised)] p-3">
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {isBn ? 'প্রতি প্রজন্মে নতুন মিউটেশন (2Ne*mu)' : 'New Mutants / Gen (2Ne*mu)'}
                </div>
                <div className="mt-1 font-math text-base font-semibold tabular-nums text-[var(--accent-ink)]">
                  {newMutantsIndex.toFixed(2)} units
                </div>
              </div>
              <div className="rounded-[10px] bg-[var(--bg-raised)] p-3">
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {isBn ? 'স্থায়ী হওয়ার সম্ভাবনা 1/(2Ne)' : 'Fixation Chance 1/(2Ne)'}
                </div>
                <div className="mt-1 font-math text-base font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                  {fixProbPct.toFixed(4)}%
                </div>
              </div>
              <div className="rounded-[10px] bg-[var(--bg-raised)] p-3">
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {isBn ? 'চূড়ান্ত প্রতিস্থাপন হার k = mu' : 'Substitution Rate k = mu'}
                </div>
                <div className="mt-1 font-math text-base font-semibold tabular-nums text-[var(--ink-primary)]">
                  {muPerMil.toFixed(1)} x 10^-6 / gen
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              {isBn
                ? 'জনসংখ্যা বাড়লে নতুন নিরপেক্ষ মিউটেশন ততটাই বেশি জন্মায় (2Ne*mu), কিন্তু প্রতিটি মিউটেশনের স্থায়ী হওয়ার সুযোগ ঠিক ততটাই কমে যায় 1/(2Ne)। ফলে Ne কেটে গিয়ে আণবিক ঘড়ির গতি ধ্রুব থাকে।'
                : 'Slide Ne left or right: larger populations produce proportionally more neutral mutations (2Ne*mu), yet each one faces an inversely smaller fixation probability 1/(2Ne). Population size cancels out completely, keeping the molecular clock ticking at rate mu.'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
