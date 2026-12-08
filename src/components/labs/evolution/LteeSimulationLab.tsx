import { useEffect, useState } from 'react';
import {
  Dna,
  ExternalLink,
  FlaskConical,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  TrendingUp,
} from 'lucide-react';
import { getLteeData } from '../../../content/loader';
import { useLanguage } from '../../../context/LanguageContext';
import { CollapsibleDropdown } from '../../CollapsibleDropdown';

// Wiser et al. (Science 2013) power-law trajectory fit: W(t) = (b*t + 1)^c
function computeMeanFitness(gen: number): number {
  return Number(Math.pow(0.00515 * gen + 1, 0.095).toFixed(3));
}

// Cell volume expands roughly smoothly from 1.0x up to ~2.05x across LTEE transfers
function computeCellScale(gen: number): number {
  return Number((1 + 1.05 * (1 - Math.exp(-gen / 22000))).toFixed(2));
}

// Reproducible well outcomes for Blount et al. (2008) replay scenarios
const REPLAY_WELL_RESULTS: Record<string, boolean[]> = {
  'before-potentiation': Array(12).fill(false),
  'after-potentiation': [true, false, true, false, false, true, false, true, false, false, true, false],
};

export function LteeSimulationLab() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const data = getLteeData(lang);

  const [gen, setGen] = useState<number>(31500);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMult, setSpeedMult] = useState<1 | 3>(1);
  const [bubblePhase, setBubblePhase] = useState<number>(0);
  const [selectedFlaskId, setSelectedFlaskId] = useState<string>('Ara-3');
  const [replayId, setReplayId] = useState<'before-potentiation' | 'after-potentiation'>(
    'after-potentiation'
  );

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setBubblePhase((p) => (p + 1) % 360);
      setGen((prev) => {
        if (prev >= 75000) {
          setIsPlaying(false);
          return 75000;
        }
        return Math.min(75000, prev + 500 * speedMult);
      });
    }, 110);
    return () => window.clearInterval(id);
  }, [isPlaying, speedMult]);

  const meanFitness = computeMeanFitness(gen);
  const cellScale = computeCellScale(gen);
  const approxYear = Math.min(2026, Math.round(1988 + (gen / 75000) * 35));
  const selectedFlask = data.flasks.find((f) => f.id === selectedFlaskId) ?? data.flasks[2];
  const isCitUnlockedOnSelected =
    selectedFlask.citPlusGen !== null && gen >= selectedFlask.citPlusGen;
  const isMutatorOnSelected =
    selectedFlask.mutatorGen !== null && gen >= selectedFlask.mutatorGen;

  // Pick closest active milestone <= gen
  const activeMilestone =
    [...data.milestones].reverse().find((m) => gen >= m.gen) ?? data.milestones[0];

  const activeReplay =
    data.replayScenarios.find((r) => r.id === replayId) ?? data.replayScenarios[1];
  const replayWells = REPLAY_WELL_RESULTS[activeReplay.id] ?? REPLAY_WELL_RESULTS['after-potentiation'];

  const handleRestart = () => {
    setGen(0);
    setIsPlaying(true);
  };

  // Precompute fitness curve points
  const curveSteps = Array.from({ length: 31 }, (_, i) => i * 2500);
  const mapGenX = (g: number) => 54 + (g / 75000) * 384;
  const mapFitY = (w: number) => 172 - ((w - 1.0) / 0.85) * 145;

  const fullPathD = curveSteps
    .map((g, idx) => `${idx === 0 ? 'M' : 'L'} ${mapGenX(g).toFixed(1)} ${mapFitY(computeMeanFitness(g)).toFixed(1)}`)
    .join(' ');

  const liveSteps = curveSteps.filter((g) => g <= gen);
  if (liveSteps.length === 0 || liveSteps[liveSteps.length - 1] !== gen) {
    liveSteps.push(gen);
  }
  const livePathD = liveSteps
    .map((g, idx) => `${idx === 0 ? 'M' : 'L'} ${mapGenX(g).toFixed(1)} ${mapFitY(computeMeanFitness(g)).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-code text-[10px] font-medium text-[var(--accent-ink)]">
            <FlaskConical className="h-3 w-3" />
            <span>
              {isBn
                ? 'রিচার্ড লেনস্কি LTEE · ১৯৮৮ থেকে চলমান ১২টি ফ্লাস্ক'
                : "Richard Lenski's LTEE · 12 Parallel E. coli Flasks Since 1988"}
            </span>
          </div>
          <h3 className="font-display text-xl text-[var(--ink-primary)]">
            {isBn
              ? 'লং-টার্ম ইভোলিউশন এক্সপেরিমেন্ট (০ -> ৭৫,০০০ প্রজন্ম অ্যানিমেশন)'
              : 'Long-Term Evolution Experiment Simulator (0 -> 75,000 Generations)'}
          </h3>
          <p className="text-xs text-[var(--ink-secondary)]">
            {isBn
              ? '১২টি অভিন্ন ফ্লাস্ক, প্রতিদিন স্থানান্তর, -৮০°C হিমায়িত ফসিল রেকর্ড এবং প্রজন্ম ৩১,৫০০-এ Ara-3 ফ্লাস্কে সম্পূর্ণ নতুন সাইট্রেট খাওয়ার বিবর্তন।'
              : 'Twelve initially identical bacterial flasks tracked across 75,000 generations, mutator bursts, power-law fitness rise, and the famous Cit+ innovation in Ara-3.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-code text-xs">
          <div className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-1.5">
            <span className="text-[var(--ink-muted)] mr-1.5">{isBn ? 'সাল:' : 'Year:'}</span>
            <span className="font-medium text-[var(--ink-primary)]">{approxYear}</span>
          </div>
          <div className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-1.5">
            <span className="text-[var(--ink-muted)] mr-1.5">{isBn ? 'ফিটনেস:' : 'Fitness:'}</span>
            <span className="font-medium text-[var(--accent-ink)]">{meanFitness.toFixed(2)}x</span>
          </div>
        </div>
      </div>

      {/* Controls + Timeline Slider */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (gen >= 75000 && !isPlaying) setGen(0);
              setIsPlaying((p) => !p);
            }}
            className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>
              {isPlaying
                ? isBn
                  ? 'থামাও'
                  : 'Pause'
                : gen >= 75000
                  ? isBn
                    ? 'আবার চালাও'
                    : 'Replay'
                  : isBn
                    ? 'চালাও (1988->)'
                    : 'Animate'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSpeedMult((s) => (s === 1 ? 3 : 1))}
            className="btn-transition inline-flex h-8 items-center rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 font-code text-xs text-[var(--ink-primary)]"
          >
            {speedMult}x {isBn ? 'গতি' : 'Speed'}
          </button>

          <button
            type="button"
            onClick={handleRestart}
            className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{isBn ? 'শুরু (0)' : 'Restart (0)'}</span>
          </button>
        </div>

        <div className="flex flex-1 min-w-[200px] max-w-md items-center gap-2.5 text-xs">
          <span className="font-code text-[11px] text-[var(--ink-muted)] shrink-0">0</span>
          <input
            type="range"
            min={0}
            max={75000}
            step={500}
            value={gen}
            onChange={(e) => {
              setIsPlaying(false);
              setGen(Number(e.target.value));
            }}
            aria-label="LTEE Generation slider from 0 to 75,000"
            className="w-full"
          />
          <span className="font-code text-[11px] font-medium text-[var(--accent-ink)] shrink-0">
            {gen.toLocaleString()} gen
          </span>
        </div>
      </div>

      {/* Milestone Jump Chips */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-[11px] text-[var(--ink-muted)] mr-1">
          {isBn ? 'গুরুত্বপূর্ণ ধাপ:' : 'Jump to Milestone:'}
        </span>
        {data.milestones.map((ms) => {
          const active = activeMilestone.id === ms.id;
          return (
            <button
              key={ms.id}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setGen(ms.gen);
                if (ms.gen === 31500) setSelectedFlaskId('Ara-3');
              }}
              className="btn-transition rounded-full border px-2.5 py-1 font-code text-[11px]"
              style={
                active
                  ? {
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent)',
                      color: 'var(--accent-ink)',
                    }
                  : {
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--hairline)',
                      color: 'var(--ink-secondary)',
                    }
              }
            >
              {ms.gen.toLocaleString()} {ms.gen === 31500 ? '· Cit+' : ''}
            </button>
          );
        })}
      </div>

      {/* ============================================================
          ANIMATED 12-FLASK INCUBATOR RACK SVG (ZERO TEXT OVERLAP)
         ============================================================ */}
      <div className="overflow-x-auto rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3">
        <svg
          viewBox="0 0 880 288"
          className="svg-unbounded w-full min-w-[680px]"
          role="img"
          aria-label="12 LTEE Erlenmeyer flasks showing Ara- and Ara+ populations evolving over 75,000 generations"
        >
          <text x="18" y="20" fontSize="11" fontWeight="600" fill="var(--ink-muted)">
            DM25 Incubator Rack (37 C · 1:100 Daily Transfer · Click any flask to inspect)
          </text>

          {data.flasks.map((flask, idx) => {
            const row = Math.floor(idx / 6);
            const col = idx % 6;
            const cx = 82 + col * 142;
            const cyBase = row === 0 ? 132 : 262;
            const isSelected = selectedFlaskId === flask.id;
            const isMut = flask.mutatorGen !== null && gen >= flask.mutatorGen;
            const isCit = flask.citPlusGen !== null && gen >= flask.citPlusGen;

            // Turbidity scales gently with fitness, and surges strongly when Ara-3 evolves Cit+!
            const liquidOpacity = isCit ? 0.92 : 0.28 + ((meanFitness - 1) / 0.8) * 0.35;
            const liquidColor = isCit
              ? '#10b981'
              : flask.id.startsWith('Ara-')
                ? 'var(--accent)'
                : '#64748b';

            // Deterministic gentle animated microbe shimmer when playing
            const offset = ((bubblePhase + idx * 45) % 100) / 100;

            return (
              <g
                key={flask.id}
                onClick={() => setSelectedFlaskId(flask.id)}
                className="cursor-pointer"
              >
                {/* Selection ring */}
                {isSelected && (
                  <rect
                    x={cx - 48}
                    y={cyBase - 96}
                    width="96"
                    height="118"
                    rx="10"
                    fill="var(--accent-soft)"
                    opacity="0.32"
                    stroke="var(--accent)"
                    strokeWidth="1.5"
                  />
                )}

                {/* Erlenmeyer Liquid Fill Trapezoid */}
                <polygon
                  points={`${cx - 32},${cyBase - 4} ${cx + 32},${cyBase - 4} ${cx + 18},${cyBase - 42} ${cx - 18},${cyBase - 42}`}
                  fill={liquidColor}
                  opacity={Math.min(0.95, liquidOpacity)}
                />

                {/* Animated Bacteria Micro-Colony Dots Inside Broth */}
                {[0, 1, 2, 3].map((b) => {
                  const bx = cx - 18 + ((idx * 7 + b * 13) % 36);
                  const by = cyBase - 10 - ((offset * 28 + b * 7) % 28);
                  return (
                    <circle
                      key={b}
                      cx={bx}
                      cy={by}
                      r={isCit ? 2.6 : 1.7}
                      fill="#ffffff"
                      opacity={isCit ? 0.9 : 0.55}
                    />
                  );
                })}

                {/* Erlenmeyer Glass Outline */}
                <path
                  d={`M ${cx - 11} ${cyBase - 78} L ${cx + 11} ${cyBase - 78} L ${cx + 9} ${cyBase - 58} L ${cx + 34} ${cyBase - 4} C ${cx + 36} ${cyBase + 1}, ${cx + 32} ${cyBase + 4}, ${cx + 27} ${cyBase + 4} L ${cx - 27} ${cyBase + 4} C ${cx - 32} ${cyBase + 4}, ${cx - 36} ${cyBase + 1}, ${cx - 34} ${cyBase - 4} L ${cx - 9} ${cyBase - 58} Z`}
                  fill="none"
                  stroke={isSelected ? 'var(--accent)' : 'var(--ink-secondary)'}
                  strokeWidth={isSelected ? 2.2 : 1.5}
                />

                {/* Foil Cap */}
                <rect
                  x={cx - 13}
                  y={cyBase - 84}
                  width="26"
                  height="7"
                  rx="2.5"
                  fill="var(--ink-muted)"
                  opacity="0.7"
                />

                {/* MUT Badge (Top Right of Neck, zero overlap) */}
                {isMut && (
                  <g>
                    <rect
                      x={cx + 14}
                      y={cyBase - 82}
                      width="28"
                      height="14"
                      rx="4"
                      fill="var(--semantic-warn)"
                    />
                    <text
                      x={cx + 28}
                      y={cyBase - 72}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fill="#1b1d1a"
                    >
                      MUT
                    </text>
                  </g>
                )}

                {/* Cit+ Bloom Badge (Top Left of Neck on Ara-3 >= 31,500) */}
                {isCit && (
                  <g>
                    <rect
                      x={cx - 42}
                      y={cyBase - 82}
                      width="28"
                      height="14"
                      rx="4"
                      fill="#059669"
                    />
                    <text
                      x={cx - 28}
                      y={cyBase - 72}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      Cit+
                    </text>
                  </g>
                )}

                {/* Flask Label cleanly below base */}
                <text
                  x={cx}
                  y={cyBase + 17}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isSelected ? 700 : 600}
                  fill={isSelected ? 'var(--accent-ink)' : 'var(--ink-primary)'}
                >
                  {flask.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Flask Inspector Strip */}
      <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-code font-medium text-[var(--accent-ink)]">
            {selectedFlask.id}
          </span>
          <span className="text-[var(--ink-secondary)]">{selectedFlask.note}</span>
        </div>
        <div className="flex items-center gap-2 font-code text-[11px]">
          <span className="rounded bg-[var(--bg-card)] px-2 py-0.5 text-[var(--ink-primary)] border border-[var(--hairline)]">
            {isMutatorOnSelected ? 'Hypermutator (Active)' : 'Wild-type Repair Rate'}
          </span>
          <span
            className="rounded px-2 py-0.5 font-medium"
            style={
              isCitUnlockedOnSelected
                ? { backgroundColor: 'rgba(16, 185, 129, 0.2)', color: 'var(--semantic-pos)' }
                : { backgroundColor: 'var(--bg-card)', color: 'var(--ink-muted)' }
            }
          >
            {isCitUnlockedOnSelected ? 'Cit+ (6x Density)' : 'Cit- (Glucose only)'}
          </span>
        </div>
      </div>

      {/* ============================================================
          DUAL ANALYTICS ROW: POWER-LAW CURVE & rnk-citT GENE VISUAL
         ============================================================ */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Card A: Wiser et al. Power-Law Fitness SVG */}
        <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
              <TrendingUp className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {isBn
                  ? 'ফিটনেস পাওয়ার-ল বৃদ্ধি (Wiser et al., Science 2013)'
                  : 'Relative Mean Fitness Power-Law (Wiser et al., 2013)'}
              </span>
            </span>
            <span className="font-code text-[11px] text-[var(--accent-ink)]">
              W = {meanFitness.toFixed(2)}x
            </span>
          </div>

          <svg viewBox="0 0 460 205" className="svg-unbounded w-full" role="img" aria-label="Power-law relative fitness curve from 0 to 75,000 generations">
            {/* Grid Lines */}
            {[1.0, 1.25, 1.5, 1.75].map((yVal) => {
              const py = mapFitY(yVal);
              return (
                <g key={yVal}>
                  <line x1="54" y1={py} x2="438" y2={py} stroke="var(--hairline)" strokeDasharray="3 3" />
                  <text x="46" y={py + 3} textAnchor="end" fontSize="9.5" fill="var(--ink-muted)">
                    {yVal.toFixed(2)}
                  </text>
                </g>
              );
            })}

            {/* Vertical 31,500 Cit+ Reference Line */}
            <line
              x1={mapGenX(31500)}
              y1="20"
              x2={mapGenX(31500)}
              y2="172"
              stroke="var(--semantic-pos)"
              strokeDasharray="4 3"
              opacity="0.7"
            />
            <text x={mapGenX(31500) + 4} y="30" fontSize="9" fontWeight="600" fill="var(--semantic-pos)">
              31.5k Cit+
            </text>

            {/* Full Faint Curve + Live Animated Curve */}
            <path d={fullPathD} fill="none" stroke="var(--hairline-strong)" strokeWidth="1.5" strokeDasharray="3 3" />
            <path d={livePathD} fill="none" stroke="var(--accent)" strokeWidth="2.8" strokeLinecap="round" />

            {/* Live Marker Dot */}
            <circle
              cx={mapGenX(gen)}
              cy={mapFitY(meanFitness)}
              r="5"
              fill="var(--accent)"
              stroke="var(--bg-card)"
              strokeWidth="1.8"
            />

            {/* X-axis Generation Labels */}
            {[0, 25000, 50000, 75000].map((tick) => (
              <text
                key={tick}
                x={mapGenX(tick)}
                y="190"
                textAnchor="middle"
                fontSize="9.5"
                fill="var(--ink-muted)"
              >
                {tick === 0 ? '0' : `${tick / 1000}k`}
              </text>
            ))}
          </svg>
        </div>

        {/* Card B: Cell Size & Genomic rnk-citT Duplication Visual */}
        <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
              <Dna className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {isBn
                  ? 'কোষের আকার বৃদ্ধি ও Ara-3-এর rnk-citT জিন কপি'
                  : 'Cell Size Expansion & Ara-3 rnk-citT Duplication'}
              </span>
            </span>
            <span className="font-code text-[11px] text-[var(--accent-ink)]">
              Size {cellScale.toFixed(2)}x
            </span>
          </div>

          {/* Microscope Rods */}
          <svg viewBox="0 0 440 82" className="w-full" role="img" aria-label="Comparison of ancestor E. coli cell size vs evolved E. coli cell size">
            <rect x="6" y="6" width="206" height="70" rx="8" fill="var(--bg-card)" stroke="var(--hairline)" />
            <text x="109" y="23" textAnchor="middle" fontSize="9.5" fill="var(--ink-muted)">
              Gen 0 Ancestor (1.00x vol)
            </text>
            <rect x="85" y="36" width="48" height="22" rx="11" fill="var(--ink-muted)" opacity="0.55" />

            <rect x="228" y="6" width="206" height="70" rx="8" fill="var(--bg-card)" stroke="var(--accent)" />
            <text x="331" y="23" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--accent-ink)">
              Gen {gen.toLocaleString()} ({cellScale.toFixed(2)}x vol)
            </text>
            {(() => {
              const w = Math.round(48 * (1 + (cellScale - 1) * 0.55));
              const h = Math.round(22 * (1 + (cellScale - 1) * 0.32));
              return (
                <rect
                  x={331 - w / 2}
                  y={47 - h / 2}
                  width={w}
                  height={h}
                  rx={h / 2}
                  fill={gen >= 31500 ? '#10b981' : 'var(--accent)'}
                />
              );
            })()}
          </svg>

          {/* Genomic Mechanism Strip: Silent citT -> Duplicated rnk-citT Promoter */}
          <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] p-3 space-y-2 text-[11px]">
            <div className="flex items-center justify-between font-code">
              <span className="text-[var(--ink-primary)] font-medium">
                {gen >= 31500
                  ? 'Gen >= 31,500 (Ara-3): rnk Promoter Copied Ahead of citT!'
                  : 'Gen < 31,500: citT Transporter Silent in Oxygen'}
              </span>
              <span
                className="font-medium"
                style={{ color: gen >= 31500 ? 'var(--semantic-pos)' : 'var(--ink-muted)' }}
              >
                {gen >= 31500 ? 'CITRATE ON' : 'SILENT'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 font-code text-[10px]">
              <span className="rounded bg-[var(--accent-soft)] px-2 py-1 text-[var(--accent-ink)]">
                rnk (Aerobic Promoter ON)
              </span>
              <span className="text-[var(--ink-muted)]">...</span>
              <span className="rounded bg-[var(--bg-raised)] px-2 py-1 text-[var(--ink-muted)]">
                citT (Original OFF)
              </span>
              {gen >= 31500 && (
                <>
                  <span className="text-[var(--semantic-pos)] font-bold">+{'>'} Tandem Copy:</span>
                  <span className="rounded bg-[#059669] px-2 py-1 text-white font-medium">
                    [rnk promoter] -&gt; [citT ACTIVE]
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================
          FROZEN FOSSIL "-80 C REWIND THE TAPE" MINI-EXPERIMENT
         ============================================================ */}
      <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
            <Snowflake className="h-4 w-4 text-[var(--accent)]" />
            <span>
              {isBn
                ? 'হিমাগার (-৮০°C) ফসিল রি-প্লে পরীক্ষা (Blount et al., PNAS 2008)'
                : 'Rewinding evolution with -80 C frozen bacterial fossils (Blount et al., 2008)'}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {data.replayScenarios.map((sc) => {
              const active = replayId === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setReplayId(sc.id as 'before-potentiation' | 'after-potentiation')}
                  className="btn-transition rounded-[8px] border px-2.5 py-1 text-[11px] font-medium"
                  style={
                    active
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
                  {sc.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
          {replayWells.map((isPositive, wIdx) => (
            <div
              key={wIdx}
              className="rounded-[8px] border py-2 text-center font-code text-[10px] font-medium"
              style={
                isPositive
                  ? {
                      backgroundColor: 'rgba(16, 185, 129, 0.2)',
                      borderColor: '#059669',
                      color: 'var(--semantic-pos)',
                    }
                  : {
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--hairline)',
                      color: 'var(--ink-muted)',
                    }
              }
            >
              {isPositive ? 'Cit+' : 'Cit-'}
            </div>
          ))}
        </div>

        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
          {activeReplay.summary}
        </p>
      </div>

      {/* Active Milestone Explanation Card */}
      <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-code text-[11px] font-medium text-[var(--accent-ink)]">
            {activeMilestone.year} · Gen {activeMilestone.gen.toLocaleString()}
          </span>
          <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-ink)]">
            {activeMilestone.proofTakeaway}
          </span>
        </div>
        <h4 className="font-display text-base text-[var(--ink-primary)]">
          {activeMilestone.title}
        </h4>
        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
          {activeMilestone.summary}
        </p>
        <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
          {activeMilestone.mechanism}
        </p>
      </div>

      {/* Primary English Citations */}
      <div className="pt-3 border-t border-[var(--hairline)]">
        <CollapsibleDropdown
          compact
          label="References (Long-Term Evolution Experiment)"
          countLabel={String(data.citations.length)}
        >
          <div className="space-y-1.5">
            {data.citations.map((cit) => (
              <div key={cit.num} className="text-[11px] leading-snug text-[var(--ink-secondary)]">
                <span className="font-code font-medium text-[var(--accent-ink)] mr-1.5">
                  [{cit.num}]
                </span>
                <a
                  href={cit.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--accent-ink)] underline hover:opacity-80"
                >
                  {cit.text}
                  <ExternalLink className="ml-1 inline h-2.5 w-2.5" />
                </a>
              </div>
            ))}
          </div>
        </CollapsibleDropdown>
      </div>
    </div>
  );
}
