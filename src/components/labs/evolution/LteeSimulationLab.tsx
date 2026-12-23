import { useEffect, useState } from 'react';
import { useInViewport } from '../../../hooks/useInViewport';
import {
  Calendar,
  ChevronRight,
  Dna,
  ExternalLink,
  FlaskConical,
  Lightbulb,
  Microscope,
  Pause,
  Play,
  Snowflake,
  TrendingUp,
} from 'lucide-react';
import { getLteeData } from '../../../content/loader';
import { useLanguage } from '../../../context/LanguageContext';
import { CollapsibleDropdown } from '../../CollapsibleDropdown';
import { SimulationSelect, SimulationWindow } from '../SimulationTemplate';

const MAX_GEN = 80000;

// Wiser et al. (Science 2013) power-law trajectory fit: W(t) = (0.00515*t + 1)^0.095
function computeMeanFitness(gen: number): number {
  return Number(Math.pow(0.00515 * gen + 1, 0.095).toFixed(3));
}

// Cell volume expands smoothly from 1.0x (1988 ancestor) up to ~2.05x
function computeCellScale(gen: number): number {
  return Number((1 + 1.05 * (1 - Math.exp(-gen / 22000))).toFixed(2));
}

// Reproducible 12-well outcomes for Blount et al. (2008) & Turner et al. (2015) freezer replays
const REPLAY_WELL_RESULTS: Record<string, Array<'cit+' | 'cit-' | 'coexist'>> = {
  'before-potentiation': Array(12).fill('cit-'),
  'after-potentiation': [
    'cit+',
    'cit-',
    'cit+',
    'cit-',
    'cit-',
    'cit+',
    'cit-',
    'cit+',
    'cit-',
    'cit-',
    'cit+',
    'cit-',
  ],
  'cit-minus-coexistence': Array(12).fill('coexist'),
};

export function LteeSimulationLab() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const data = getLteeData(lang);

  const [gen, setGen] = useState<number>(31500);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMult, setSpeedMult] = useState<1 | 3 | 5>(1);
  const [animTick, setAnimTick] = useState<number>(0);
  const [selectedFlaskId, setSelectedFlaskId] = useState<string>('Ara-3');
  const [replayId, setReplayId] = useState<
    'before-potentiation' | 'after-potentiation' | 'cit-minus-coexistence'
  >('after-potentiation');
  const [showDeepMechanism, setShowDeepMechanism] = useState<boolean>(true);

  useEffect(() => {
    if (!isPlaying || !isInView) return;
    const id = window.setInterval(() => {
      setAnimTick((t) => (t + 1) % 360);
      setGen((prev) => {
        if (prev >= MAX_GEN) {
          setIsPlaying(false);
          return MAX_GEN;
        }
        return Math.min(MAX_GEN, prev + 500 * speedMult);
      });
    }, 95);
    return () => window.clearInterval(id);
  }, [isPlaying, isInView, speedMult]);

  const meanFitness = computeMeanFitness(gen);
  const cellScale = computeCellScale(gen);
  const dailyTransfers = Math.round(gen / 6.64);
  const approxYear = Math.min(2025, Math.round(1988 + (gen / MAX_GEN) * 36.6));
  const selectedFlask = data.flasks.find((f) => f.id === selectedFlaskId) ?? data.flasks[2];
  const isCitUnlockedOnSelected =
    selectedFlask.citPlusGen !== null && gen >= selectedFlask.citPlusGen;
  const isMutatorOnSelected =
    selectedFlask.mutatorGen !== null && gen >= selectedFlask.mutatorGen;
  const isAra3CitPlus = gen >= 31500;
  const isAra3Potentiated = gen >= 20000;

  const activeMilestone =
    [...data.milestones].reverse().find((m) => gen >= m.gen) ?? data.milestones[0];

  const activeReplay =
    data.replayScenarios.find((r) => r.id === replayId) ?? data.replayScenarios[1];
  const replayWells =
    REPLAY_WELL_RESULTS[activeReplay.id] ?? REPLAY_WELL_RESULTS['after-potentiation'];

  const handleRestart = () => {
    setGen(0);
    setIsPlaying(true);
  };

  // Precompute Wiser et al. power-law curve (0 -> 80,000 gen)
  const curveSteps = Array.from({ length: 33 }, (_, i) => i * 2500);
  const mapGenX = (g: number) => 52 + (g / MAX_GEN) * 392;
  const mapFitY = (w: number) => 170 - ((w - 1.0) / 0.85) * 144;

  const fullPathD = curveSteps
    .map(
      (g, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${mapGenX(g).toFixed(1)} ${mapFitY(computeMeanFitness(g)).toFixed(1)}`
    )
    .join(' ');

  const liveSteps = curveSteps.filter((g) => g <= gen);
  if (liveSteps.length === 0 || liveSteps[liveSteps.length - 1] !== gen) {
    liveSteps.push(gen);
  }
  const livePathD = liveSteps
    .map(
      (g, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${mapGenX(g).toFixed(1)} ${mapFitY(computeMeanFitness(g)).toFixed(1)}`
    )
    .join(' ');
  const liveAreaD = `${livePathD} L ${mapGenX(gen).toFixed(1)} 170 L ${mapGenX(0).toFixed(1)} 170 Z`;

  // Smooth droplet phase (0..1) inside the daily pipette animation
  const dropPhase = (animTick % 24) / 24;

  return (
    <div ref={viewRef}>
    <SimulationWindow
      bare
      eyebrow={
        isBn
          ? 'লেনস্কি ও ব্যারিক LTEE ল্যাব · ১৯৮৮ থেকে ২০২৫ (৮০,০০০+ প্রজন্ম)'
          : 'Lenski & Barrick LTEE · 12 E. coli Flasks (1988 to 2025)'
      }
      title={
        isBn
          ? 'ল্যাবের ভেতরে লাইভ বিবর্তন (০ থেকে ৮০,০০০ প্রজন্ম সিমুলেশন)'
          : 'Inside the Longest-Running Evolution Experiment (0 to 80,000 Gen)'
      }
      subtitle={
        isBn
          ? 'একই পূর্বপুরুষ থেকে শুরু হওয়া ১২টি ফ্লাস্কে প্রতিদিন ১% ব্যাকটেরিয়া নতুন চিনির দ্রবণে রাখা হয়। স্লাইডার সরিয়ে দেখুন কীভাবে কোষ বড় হয়, ফিটনেস বাড়ে এবং ৩১,৫০০ প্রজন্মে Ara-3 সম্পূর্ণ নতুন সাইট্রেট খাবার খাওয়া শেখে।'
          : 'Twelve genetically identical flasks grow at 37 C and reset every day by moving 1% of cells into fresh low-sugar broth. Scrub through 80,000 generations to watch cells enlarge, DNA repair fail in half the lines, and Ara-3 invent aerobic citrate eating.'
      }
      icon={<FlaskConical className="h-3.5 w-3.5" />}
      onReset={handleRestart}
      resetLabel={isBn ? 'রিসেট (০)' : 'Reset (0)'}
      modeMenu={
        <SimulationSelect<string>
          ariaLabel={isBn ? 'গল্পের মাইলফলক নির্বাচন' : 'Jump to story milestone'}
          prefixIcon={<Calendar className="h-3.5 w-3.5" />}
          value={activeMilestone.id}
          onChange={(msId) => {
            const ms = data.milestones.find((m) => m.id === msId);
            if (!ms) return;
            setIsPlaying(false);
            setGen(ms.gen);
            if (ms.gen === 31500 || ms.gen === 20000 || ms.gen === 44000) {
              setSelectedFlaskId('Ara-3');
            }
          }}
          options={data.milestones.map((ms) => ({
            value: ms.id,
            label: ms.title,
            description: `${isBn ? 'বছর' : 'Year'} ${ms.year} · ${ms.proofTakeaway}`,
            badge:
              ms.gen === 0
                ? '0 gen'
                : `${(ms.gen / 1000).toFixed(ms.gen % 1000 === 0 ? 0 : 1)}k`,
          }))}
        />
      }
      primaryActions={
        <>
          <button
            type="button"
            onClick={() => {
              if (gen >= MAX_GEN && !isPlaying) setGen(0);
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
                : gen >= MAX_GEN
                  ? isBn
                    ? 'আবার চালাও'
                    : 'Replay'
                  : isBn
                    ? 'অ্যানিমেট'
                    : 'Animate Time'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSpeedMult((s) => (s === 1 ? 3 : s === 3 ? 5 : 1))}
            className="btn-transition inline-flex h-8 items-center rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 font-code text-xs text-[var(--ink-primary)]"
          >
            {speedMult}x {isBn ? 'গতি' : 'Speed'}
          </button>
        </>
      }
      optionalLabel={isBn ? 'ফ্লাস্ক ও রি-প্লে অপশন' : 'Flask & Replay Controls'}
      optionalBadge={selectedFlask.id}
      defaultOptionsOpen={false}
      optionalControls={
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SimulationSelect<string>
            label={isBn ? '১২টি ফ্লাস্ক থেকে বংশ নির্বাচন' : 'Inspect Flask Lineage (Ara-1..Ara+6)'}
            fullWidth
            prefixIcon={<FlaskConical className="h-3.5 w-3.5" />}
            value={selectedFlaskId}
            onChange={setSelectedFlaskId}
            options={data.flasks.map((f) => ({
              value: f.id,
              label: f.id,
              description: f.note,
              badge:
                f.citPlusGen !== null && gen >= f.citPlusGen
                  ? 'Cit+'
                  : f.mutatorGen !== null && gen >= f.mutatorGen
                    ? '100x Mutator'
                    : 'Ancestral',
            }))}
          />

          <SimulationSelect<
            'before-potentiation' | 'after-potentiation' | 'cit-minus-coexistence'
          >
            label={isBn ? '-৮০°C ফসিল রি-প্লে পরীক্ষা' : 'Freezer Replay Protocol (-80 C)'}
            fullWidth
            prefixIcon={<Snowflake className="h-3.5 w-3.5" />}
            value={replayId}
            onChange={setReplayId}
            options={data.replayScenarios.map((sc) => ({
              value: sc.id as
                | 'before-potentiation'
                | 'after-potentiation'
                | 'cit-minus-coexistence',
              label: sc.label,
              badge: `${sc.citPlusWells}/12`,
            }))}
          />
        </div>
      }
      metrics={[
        {
          label: isBn ? 'সময়কাল' : 'Year',
          value: String(approxYear),
          icon: <Calendar className="h-3 w-3" />,
        },
        {
          label: isBn ? 'দৈনিক স্থানান্তর' : 'Daily Transfers',
          value: dailyTransfers.toLocaleString(),
        },
        {
          label: isBn ? 'গড় ফিটনেস' : 'Mean Fitness',
          value: `${meanFitness.toFixed(2)}x`,
          tone: 'accent',
        },
        {
          label: isBn ? 'কোষের আয়তন' : 'Cell Size',
          value: `${cellScale.toFixed(2)}x`,
          tone: 'positive',
        },
      ]}
      footer={
        <div className="pt-2 border-t border-[var(--hairline)]">
          <CollapsibleDropdown
            compact
            label="References & Wikipedia Data Sources (LTEE)"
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
      }
    >
      {/* ============================================================
          TIMELINE SLIDER & MILESTONE JUMPS
         ============================================================ */}
      <div className="space-y-3 rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3.5">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="font-code text-[11px] text-[var(--ink-muted)] shrink-0">0</span>
          <input
            type="range"
            min={0}
            max={MAX_GEN}
            step={500}
            value={gen}
            onChange={(e) => {
              setIsPlaying(false);
              setGen(Number(e.target.value));
            }}
            aria-label="LTEE Generation slider from 0 to 80,000"
            className="flex-1 min-w-[160px]"
          />
          <span className="rounded-md bg-[var(--bg-card)] border border-[var(--hairline)] px-2.5 py-1 font-code text-xs font-semibold text-[var(--accent-ink)] shrink-0 tabular-nums">
            {gen.toLocaleString()} {isBn ? 'প্রজন্ম' : 'gen'}
          </span>
        </div>

        {/* Milestone Jump Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--hairline)]">
          <span className="text-[11px] font-medium text-[var(--ink-muted)] mr-1">
            {isBn ? 'মূল ধাপসমূহ:' : 'Story Milestones:'}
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
                  if (ms.gen === 31500 || ms.gen === 20000 || ms.gen === 44000) {
                    setSelectedFlaskId('Ara-3');
                  }
                }}
                className="btn-transition rounded-full border px-2.5 py-1 font-code text-[11px]"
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
                {ms.gen === 0 ? '0 (1988)' : `${(ms.gen / 1000).toFixed(ms.gen % 1000 === 0 ? 0 : 1)}k`}
                {ms.gen === 31500 ? ' · Cit+' : ms.gen === 44000 ? ' · Ara-7' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* ============================================================
          BEGINNER VISUAL PIPELINE: HOW THE DAILY 1:100 LAB WORKS
         ============================================================ */}
      <div className="overflow-x-auto rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-card)] p-3.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
            <Lightbulb className="h-3.5 w-3.5 text-[var(--semantic-warn)]" />
            <span>
              {isBn
                ? 'সহজ পদ্ধতি: প্রতিদিন কীভাবে ল্যাবে পরীক্ষাটি চালানো হয়?'
                : 'How It Works Visually: Inside One Daily LTEE Cycle'}
            </span>
          </span>
          <span className="font-code text-[11px] text-[var(--ink-muted)]">
            {isBn
              ? '১% স্থানান্তর = দিনে ৬.৬৪ প্রজন্ম · প্রতি ৫০০ প্রজন্মে হিমায়িত ফসিল'
              : '1% daily transfer = 6.64 generations/day · Freeze every 500 gen'}
          </span>
        </div>

        <svg
          viewBox="0 0 880 124"
          className="svg-unbounded w-full min-w-[660px]"
          role="img"
          aria-label="Three-step visual explanation of daily LTEE 1:100 bacterial dilution in DM25 broth and freezing samples at -80 degrees Celsius"
        >
          {/* Step 1: Yesterday's Saturated Flask */}
          <rect x="8" y="8" width="248" height="108" rx="12" fill="var(--bg-raised)" stroke="var(--hairline)" />
          <text x="22" y="28" fontSize="11" fontWeight="700" fill="var(--accent-ink)">
            {isBn ? '১. আজকের ফ্লাস্ক (৩৭°C)' : "1. Yesterday's Flask (37 C)"}
          </text>
          <text x="22" y="45" fontSize="9.5" fill="var(--ink-secondary)">
            {isBn ? '~৫০ কোটি কোষ খাবার শেষ করেছে' : '~500M cells finish daily sugar'}
          </text>
          {/* Flask icon graphic */}
          <polygon points="44,102 88,102 74,72 58,72" fill={isAra3CitPlus ? '#10b981' : 'var(--accent)'} opacity="0.72" />
          <path d="M58 56 L74 56 L72 70 L90 102 L42 102 L60 70 Z" fill="none" stroke="var(--ink-secondary)" strokeWidth="1.6" />
          <text x="104" y="82" fontSize="10" fontWeight="600" fill="var(--ink-primary)">
            {isBn ? 'মাত্র ০.১ মি.লি. (১%)' : 'Take 0.1 mL (1%)'}
          </text>
          <text x="104" y="96" fontSize="9.5" fill="var(--ink-muted)">
            {isBn ? 'বাকি ৯৯% ফেলে দেওয়া হয়' : 'Only fastest growers survive'}
          </text>

          {/* Animated Transfer Arrow 1 -> 2 */}
          <line x1="262" y1="62" x2="298" y2="62" stroke="var(--accent)" strokeWidth="2.2" strokeDasharray="4 3" />
          <circle
            cx={264 + dropPhase * 32}
            cy="62"
            r="4.5"
            fill="var(--accent)"
          />

          {/* Step 2: Fresh DM25 Broth (Low Glucose + Abundant Citrate) */}
          <rect x="304" y="8" width="308" height="108" rx="12" fill="var(--bg-raised)" stroke="var(--accent)" strokeWidth="1.2" />
          <text x="318" y="28" fontSize="11" fontWeight="700" fill="var(--accent-ink)">
            {isBn ? '২. নতুন DM25 খাবার (৯.৯ মি.লি.)' : '2. Fresh DM25 Broth (9.9 mL)'}
          </text>
          <text x="318" y="45" fontSize="9.5" fill="var(--ink-secondary)">
            {isBn ? '৬.৬৪ প্রজন্ম বৃদ্ধি / দিন (~২x কোষ বিভাজন ৬-৭ বার)' : '6.64 doublings/day before sugar runs out'}
          </text>
          {/* Visual Nutrient Legend: Little Blue Glucose vs Lots of Green Citrate */}
          <rect x="318" y="56" width="132" height="48" rx="8" fill="var(--bg-card)" stroke="var(--hairline)" />
          <circle cx="334" cy="73" r="4" fill="#38bdf8" />
          <circle cx="346" cy="76" r="4" fill="#38bdf8" />
          <text x="358" y="76" fontSize="9.5" fontWeight="600" fill="var(--ink-primary)">
            {isBn ? 'গ্লুকোজ (২৫ mg/L)' : 'Glucose (25 mg/L)'}
          </text>
          <text x="330" y="94" fontSize="9" fill="var(--ink-muted)">
            {isBn ? 'সবাই খায়, দ্রুত ফুরিয়ে যায়' : 'Small sugar ration, runs out fast'}
          </text>

          <rect x="458" y="56" width="142" height="48" rx="8" fill="var(--bg-card)" stroke="#10b981" strokeOpacity="0.45" />
          <polygon points="472,68 477,71 477,77 472,80 467,77 467,71" fill="#10b981" />
          <polygon points="484,68 489,71 489,77 484,80 479,77 479,71" fill="#10b981" />
          <text x="494" y="76" fontSize="9.5" fontWeight="600" fill="var(--semantic-pos)">
            {isBn ? 'সাইট্রেট (১১ গুণ!)' : 'Citrate (11x reserve)'}
          </text>
          <text x="468" y="94" fontSize="9" fill="var(--ink-muted)">
            {isAra3CitPlus
              ? isBn
                ? 'Ara-3 তালা ভেঙে খেতে শিখেছে!'
                : 'Ara-3 unlocked it at 31.5k!'
              : isBn
                ? 'অক্সিজেনে তালাবদ্ধ থাকে'
                : 'Locked while oxygen present'}
          </text>

          {/* Arrow 2 -> 3 */}
          <line x1="618" y1="62" x2="646" y2="62" stroke="var(--ink-muted)" strokeWidth="1.8" strokeDasharray="3 3" />

          {/* Step 3: Frozen Fossil Record */}
          <rect x="652" y="8" width="220" height="108" rx="12" fill="var(--bg-raised)" stroke="var(--hairline)" />
          <text x="666" y="28" fontSize="11" fontWeight="700" fill="#0284c7">
            {isBn ? '৩. হিমায়িত ফসিল (-৮০°C)' : '3. Frozen Fossil (-80 C)'}
          </text>
          <text x="666" y="45" fontSize="9.5" fill="var(--ink-secondary)">
            {isBn ? 'প্রতি ৫০০ প্রজন্ম (৭৫ দিনে) সংরক্ষণ' : 'Saved every 500 gen (75 days)'}
          </text>
          {/* Cryo vial graphic */}
          <rect x="670" y="60" width="20" height="42" rx="6" fill="#0ea5e9" fillOpacity="0.22" stroke="#0284c7" strokeWidth="1.6" />
          <rect x="668" y="56" width="24" height="7" rx="2" fill="#0284c7" />
          <text x="702" y="77" fontSize="9.5" fontWeight="600" fill="var(--ink-primary)">
            {isBn ? 'অতীতের টাইম ক্যাপসুল' : 'Revive Ancestors Anytime'}
          </text>
          <text x="702" y="92" fontSize="9" fill="var(--ink-muted)">
            {isBn
              ? `${Math.floor(gen / 500)}টি স্ন্যাপশট সংরক্ষিত`
              : `${Math.floor(gen / 500)} fossil snapshots banked`}
          </text>
        </svg>
      </div>

      {/* ============================================================
          INTERACTIVE 12-FLASK OPTICAL INCUBATOR RACK SVG
         ============================================================ */}
      <div className="overflow-x-auto rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[var(--ink-primary)]">
            {isBn
              ? '১২টি সমান্তরাল ফ্লাস্ক (যেকোনো ফ্লাস্কে ক্লিক করে ভেতরের তথ্য দেখুন)'
              : '12 Parallel DM25 Flasks (Click any flask to inspect its genome state)'}
          </span>
          <div className="flex flex-wrap items-center gap-3 font-code text-[10px]">
            <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#e11d48]" />
              {isBn ? 'Ara- (লাল কলোনি মার্কার)' : 'Ara- (Red TA marker)'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#64748b]" />
              {isBn ? 'Ara+ (সাদা কলোনি মার্কার)' : 'Ara+ (White TA marker)'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--semantic-warn)]">
              <span className="rounded bg-[var(--semantic-warn)] px-1 text-[#11181c] font-bold">MUT</span>
              {isBn ? 'হাইপারমিউটেটর' : 'DNA Repair Defect'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--semantic-pos)]">
              <span className="rounded bg-[#059669] px-1 text-white font-bold">Cit+</span>
              {isBn ? '৬x ঘন সাইট্রেট বৃদ্ধি' : '6x Citrate Bloom'}
            </span>
          </div>
        </div>

        <svg
          viewBox="0 0 880 292"
          className="svg-unbounded w-full min-w-[680px]"
          role="img"
          aria-label="12 LTEE Erlenmeyer flasks showing Ara- and Ara+ populations evolving over 80,000 generations"
        >
          <defs>
            <linearGradient id="citBloomGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#047857" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="araMinusGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.58" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="araPlusGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#475569" stopOpacity="0.82" />
            </linearGradient>
          </defs>

          {data.flasks.map((flask, idx) => {
            const row = Math.floor(idx / 6);
            const col = idx % 6;
            const cx = 82 + col * 142;
            const cyBase = row === 0 ? 124 : 258;
            const isSelected = selectedFlaskId === flask.id;
            const isMut = flask.mutatorGen !== null && gen >= flask.mutatorGen;
            const isCit = flask.citPlusGen !== null && gen >= flask.citPlusGen;
            const isAraMinus = flask.id.startsWith('Ara-');

            const turbidity = isCit ? 0.96 : 0.34 + ((meanFitness - 1) / 0.8) * 0.44;
            const fillRef = isCit
              ? 'url(#citBloomGrad)'
              : isAraMinus
                ? 'url(#araMinusGrad)'
                : 'url(#araPlusGrad)';
            const offset = ((animTick + idx * 39) % 100) / 100;

            return (
              <g
                key={flask.id}
                onClick={() => setSelectedFlaskId(flask.id)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <rect
                    x={cx - 50}
                    y={cyBase - 96}
                    width="100"
                    height="122"
                    rx="12"
                    fill="var(--accent-soft)"
                    opacity="0.38"
                    stroke="var(--accent)"
                    strokeWidth="1.8"
                  />
                )}

                {/* Liquid Body */}
                <polygon
                  points={`${cx - 33},${cyBase - 4} ${cx + 33},${cyBase - 4} ${
                    isCit ? cx + 21 : cx + 18
                  },${isCit ? cyBase - 48 : cyBase - 42} ${
                    isCit ? cx - 21 : cx - 18
                  },${isCit ? cyBase - 48 : cyBase - 42}`}
                  fill={fillRef}
                  opacity={Math.min(0.98, turbidity)}
                />

                {/* Swimming Bacteria Dots */}
                {(isCit ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3]).map((b) => {
                  const bx = cx - 20 + ((idx * 11 + b * 17) % 40);
                  const by = cyBase - 10 - ((offset * 30 + b * 8) % 30);
                  return (
                    <circle
                      key={b}
                      cx={bx}
                      cy={by}
                      r={isCit ? 2.4 : 1.7}
                      fill="#ffffff"
                      opacity={isCit ? 0.92 : 0.6}
                    />
                  );
                })}

                {/* Erlenmeyer Glass Outline */}
                <path
                  d={`M ${cx - 11} ${cyBase - 78} L ${cx + 11} ${cyBase - 78} L ${cx + 9} ${cyBase - 58} L ${cx + 34} ${cyBase - 4} C ${cx + 36} ${cyBase + 1}, ${cx + 32} ${cyBase + 4}, ${cx + 27} ${cyBase + 4} L ${cx - 27} ${cyBase + 4} C ${cx - 32} ${cyBase + 4}, ${cx - 36} ${cyBase + 1}, ${cx - 34} ${cyBase - 4} L ${cx - 9} ${cyBase - 58} Z`}
                  fill="none"
                  stroke={
                    isCit
                      ? '#059669'
                      : isSelected
                        ? 'var(--accent)'
                        : 'var(--ink-secondary)'
                  }
                  strokeWidth={isSelected || isCit ? 2.1 : 1.5}
                />

                {/* Foil Cap */}
                <rect
                  x={cx - 13}
                  y={cyBase - 84}
                  width="26"
                  height="7"
                  rx="2.5"
                  fill="var(--ink-muted)"
                  opacity="0.75"
                />

                {/* TA Marker Color Dot beside Flask Base */}
                <circle
                  cx={cx - 26}
                  cy={cyBase + 15}
                  r="3.5"
                  fill={isAraMinus ? '#e11d48' : '#cbd5e1'}
                  stroke="var(--ink-muted)"
                  strokeWidth="0.8"
                />

                {/* MUT Badge */}
                {isMut && (
                  <g>
                    <rect
                      x={cx + 14}
                      y={cyBase - 82}
                      width="29"
                      height="14"
                      rx="4"
                      fill="var(--semantic-warn)"
                    />
                    <text
                      x={cx + 28.5}
                      y={cyBase - 72}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fill="#11181c"
                    >
                      MUT
                    </text>
                  </g>
                )}

                {/* Cit+ Bloom Badge */}
                {isCit && (
                  <g>
                    <rect
                      x={cx - 43}
                      y={cyBase - 82}
                      width="29"
                      height="14"
                      rx="4"
                      fill="#059669"
                    />
                    <text
                      x={cx - 28.5}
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

                {/* Flask Name */}
                <text
                  x={cx + 4}
                  y={cyBase + 19}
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

        {/* Selected Flask Inspector Bar */}
        <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-code font-semibold text-[var(--accent-ink)]">
              {selectedFlask.id}
            </span>
            <span className="text-[var(--ink-secondary)]">{selectedFlask.note}</span>
            {selectedFlask.id === 'Ara-3' && gen >= 44000 && (
              <span className="rounded-full bg-[var(--bg-raised)] px-2 py-0.5 font-code text-[10px] text-[var(--accent-ink)] border border-[var(--hairline)]">
                {isBn ? '+১৩তম শাখা Ara-7 যুক্ত' : '+13th line Ara-7 spawned'}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 font-code text-[11px]">
            <span className="rounded bg-[var(--bg-raised)] px-2 py-0.5 text-[var(--ink-primary)] border border-[var(--hairline)]">
              {isMutatorOnSelected
                ? isBn
                  ? 'হাইপারমিউটেটর (~১০০x)'
                  : 'Hypermutator (~100x rate)'
                : isBn
                  ? 'স্বাভাবিক মেরামত হার'
                  : 'Normal Repair Rate'}
            </span>
            <span
              className="rounded px-2 py-0.5 font-medium"
              style={
                isCitUnlockedOnSelected
                  ? { backgroundColor: 'rgba(16, 185, 129, 0.2)', color: 'var(--semantic-pos)' }
                  : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-muted)' }
              }
            >
              {isCitUnlockedOnSelected
                ? isBn
                  ? 'Cit+ (৬x ঘনত্ব সক্রিয়)'
                  : 'Cit+ Active (6x Density)'
                : isBn
                  ? 'Cit- (শুধু গ্লুকোজ)'
                  : 'Cit- (Glucose Only)'}
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================
          DUAL GRAPHICAL ANALYTICS: POWER-LAW CURVE & MICROSCOPE + DNA CASSETTE
         ============================================================ */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Card A: Unbounded Power-Law Fitness Trajectory (0 -> 80k) */}
        <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
              <TrendingUp className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {isBn
                  ? 'ফিটনেস পাওয়ার-ল বৃদ্ধি (০ -> ৮০,০০০ প্রজন্ম)'
                  : 'Relative Fitness Power-Law Curve (0 to 80,000 Gen)'}
              </span>
            </span>
            <span className="rounded bg-[var(--bg-card)] px-2 py-0.5 font-code text-[11px] font-semibold text-[var(--accent-ink)] border border-[var(--hairline)]">
              W = {meanFitness.toFixed(2)}x
            </span>
          </div>

          <svg
            viewBox="0 0 465 205"
            className="svg-unbounded w-full"
            role="img"
            aria-label="Unbounded Wiser et al. power-law relative fitness curve from 0 to 80,000 generations"
          >
            <defs>
              <linearGradient id="fitAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines */}
            {[1.0, 1.25, 1.5, 1.75].map((yVal) => {
              const py = mapFitY(yVal);
              return (
                <g key={yVal}>
                  <line
                    x1="52"
                    y1={py}
                    x2="444"
                    y2={py}
                    stroke="var(--hairline)"
                    strokeDasharray="3 3"
                  />
                  <text x="46" y={py + 3} textAnchor="end" fontSize="9.5" fill="var(--ink-muted)">
                    {yVal.toFixed(2)}x
                  </text>
                </g>
              );
            })}

            {/* Threshold Guides: 20k Potentiation & 31.5k Cit+ */}
            <line
              x1={mapGenX(20000)}
              y1="26"
              x2={mapGenX(20000)}
              y2="170"
              stroke="var(--semantic-warn)"
              strokeDasharray="3 3"
              opacity="0.7"
            />
            <text x={mapGenX(20000)} y="18" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="var(--semantic-warn)">
              20k gltA
            </text>

            <line
              x1={mapGenX(31500)}
              y1="26"
              x2={mapGenX(31500)}
              y2="170"
              stroke="var(--semantic-pos)"
              strokeDasharray="4 3"
              opacity="0.75"
            />
            <text x={mapGenX(31500) + 4} y="32" fontSize="9" fontWeight="700" fill="var(--semantic-pos)">
              31.5k Cit+
            </text>

            {/* Area + Faint Full Trajectory + Live Curve */}
            <path d={liveAreaD} fill="url(#fitAreaGrad)" />
            <path
              d={fullPathD}
              fill="none"
              stroke="var(--hairline-strong)"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <path
              d={livePathD}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* Live Marker Dot */}
            <circle
              cx={mapGenX(gen)}
              cy={mapFitY(meanFitness)}
              r="5.5"
              fill="var(--accent)"
              stroke="var(--bg-card)"
              strokeWidth="2"
            />

            {/* X-axis Generation Labels */}
            {[0, 20000, 40000, 60000, 80000].map((tick) => (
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

          <p className="text-[11px] leading-relaxed text-[var(--ink-secondary)]">
            {isBn
              ? 'সহজ ব্যাখ্যা: রেখাটি সমতল হয়ে থেমে যায়নি। Wiser et al. (2013) প্রমাণ করেছেন যে পরিবেশ এক থাকলেও ব্যাকটেরিয়ার ফিটনেস পাওয়ার-ল সূত্র মেনে ৮০,০০০ প্রজন্ম পেরিয়েও বেড়েই চলেছে।'
              : 'Why it matters: Rather than hitting a flat plateau, fitness climbs on an unbounded power law even inside an unchanged broth past 80,000 generations.'}
          </p>
        </div>

        {/* Card B: Interactive Microscope Viewports & Visual Chromosome Switch */}
        <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
              <Microscope className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {isBn
                  ? 'মাইক্রোস্কোপে কোষের আকার ও জিন ডুপ্লিকেশন'
                  : 'Live Microscope Cell Comparison & rnk-citT Gene Switch'}
              </span>
            </span>
            <span className="font-code text-[11px] text-[var(--semantic-pos)]">
              {cellScale.toFixed(2)}x {isBn ? 'আয়তন' : 'Vol'}
            </span>
          </div>

          {/* Dual Circular Microscope Eyepieces */}
          <svg
            viewBox="0 0 440 120"
            className="w-full"
            role="img"
            aria-label="Dark-field microscope comparison between 1988 ancestor E. coli and evolved giant cell with citrate membrane channels"
          >
            {/* Left Eyepiece: Gen 0 Ancestor */}
            <rect x="6" y="4" width="206" height="112" rx="12" fill="var(--bg-card)" stroke="var(--hairline)" />
            <text x="109" y="21" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--ink-muted)">
              {isBn ? '১৯৮৮ আদি কোষ (১.০০x)' : 'Gen 0 Ancestor (1.00x)'}
            </text>
            <circle cx="109" cy="68" r="36" fill="#0f172a" stroke="var(--hairline-strong)" strokeWidth="2" />
            <rect x="92" y="61" width="34" height="14" rx="7" fill="#94a3b8" />
            {/* Locked green citrate hex bouncing outside membrane */}
            <polygon points="132,48 137,51 137,57 132,60 127,57 127,51" fill="#10b981" opacity="0.65" />
            <text x="109" y="96" textAnchor="middle" fontSize="8" fill="#cbd5e1">
              {isBn ? 'সাইট্রেট ঢুকতে পারে না' : 'Citrate blocked'}
            </text>

            {/* Right Eyepiece: Live Evolved Cell */}
            <rect x="228" y="4" width="206" height="112" rx="12" fill="var(--bg-card)" stroke={isAra3CitPlus ? '#059669' : 'var(--accent)'} strokeWidth="1.4" />
            <text x="331" y="21" textAnchor="middle" fontSize="9.5" fontWeight="600" fill={isAra3CitPlus ? 'var(--semantic-pos)' : 'var(--accent-ink)'}>
              {isBn ? `প্রজন্ম ${gen.toLocaleString()} (${cellScale.toFixed(2)}x)` : `Gen ${gen.toLocaleString()} (${cellScale.toFixed(2)}x)`}
            </text>
            <circle cx="331" cy="68" r="36" fill="#0f172a" stroke={isAra3CitPlus ? '#10b981' : 'var(--accent)'} strokeWidth="2" />
            {(() => {
              const w = Math.round(34 * (1 + (cellScale - 1) * 0.65));
              const h = Math.round(14 * (1 + (cellScale - 1) * 0.48));
              const rx = Math.round(h / 2);
              const x0 = 331 - w / 2;
              const y0 = 64 - h / 2;
              return (
                <g>
                  <rect
                    x={x0}
                    y={y0}
                    width={w}
                    height={h}
                    rx={rx}
                    fill={isAra3CitPlus ? '#10b981' : '#2dd4bf'}
                  />
                  {/* Membrane CitT channels glow & pull citrate inside when Cit+ >= 31,500 */}
                  {isAra3CitPlus && (
                    <g>
                      <rect x={331 - 5} y={y0 - 2} width="10" height="4" rx="1.5" fill="#fef08a" />
                      <polygon points="331,42 335,45 335,50 331,53 327,50 327,45" fill="#fef08a" />
                    </g>
                  )}
                </g>
              );
            })()}
            <text x="331" y="96" textAnchor="middle" fontSize="8" fill={isAra3CitPlus ? '#6ee7b7' : '#cbd5e1'}>
              {isAra3CitPlus
                ? isBn
                  ? 'CitT গেট খোলা (সাইট্রেট প্রবেশ করছে!)'
                  : 'CitT channel importing citrate'
                : isBn
                  ? 'বড় কোষ, দ্রুত গ্লুকোজ শোষণ'
                  : 'Plump cell, faster glucose'}
            </text>
          </svg>

          {/* Visual 3-Phase Genomic Cassette SVG Diagram */}
          <svg
            viewBox="0 0 440 108"
            className="w-full"
            role="img"
            aria-label="Chromosome diagram showing rnk aerobic promoter duplicated tandemly ahead of silent citT gene"
          >
            <rect x="2" y="2" width="436" height="104" rx="10" fill="var(--bg-card)" stroke="var(--hairline)" />
            <text x="14" y="20" fontSize="10" fontWeight="700" fill="var(--ink-primary)">
              {isAra3CitPlus
                ? isBn
                  ? 'ধাপ ১-৩ সক্রিয়: ২,৯৩৩ bp কপি rnk প্রমোটারকে citT জিনের সামনে বসিয়েছে'
                  : '3-Step Switch Unlocked: 2,933-bp Duplication Places rnk Before citT'
                : isAra3Potentiated
                  ? isBn
                    ? 'ধাপ ১ প্রস্তুত (২০k): gltA মিউটেশন Ara-3-কে প্রস্তুত করেছে'
                    : 'Phase 1 Ready (20k+): gltA Potentiation Primes Ara-3 Genome'
                  : isBn
                    ? 'আদি ক্রোমোজোম: অক্সিজেনে citT জিন বন্ধ থাকে (SILENT)'
                    : 'Original Chromosome: citT Remains Switched Off in Oxygen'}
            </text>

            {/* Chromosome Baseline Backbone */}
            <line x1="16" y1="56" x2="424" y2="56" stroke="var(--ink-muted)" strokeWidth="2.5" strokeLinecap="round" />

            {/* gltA Potentiation Badge */}
            <rect
              x="16"
              y="39"
              width="66"
              height="32"
              rx="6"
              fill={isAra3Potentiated ? 'rgba(217, 119, 6, 0.2)' : 'var(--bg-raised)'}
              stroke={isAra3Potentiated ? 'var(--semantic-warn)' : 'var(--hairline-strong)'}
            />
            <text x="49" y="53" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={isAra3Potentiated ? 'var(--semantic-warn)' : 'var(--ink-muted)'}>
              gltA
            </text>
            <text x="49" y="65" textAnchor="middle" fontSize="8" fill="var(--ink-muted)">
              {isAra3Potentiated ? 'Potentiated' : 'Wild-type'}
            </text>

            {/* Original Active rnk promoter */}
            <rect x="96" y="39" width="76" height="32" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="134" y="53" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--accent-ink)">
              rnk (ON)
            </text>
            <text x="134" y="65" textAnchor="middle" fontSize="8" fill="var(--ink-secondary)">
              O2 Promoter
            </text>

            {/* Original silent citT */}
            <rect x="184" y="39" width="76" height="32" rx="6" fill="var(--bg-raised)" stroke="var(--hairline-strong)" />
            <text x="222" y="53" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--ink-muted)">
              citT (OFF)
            </text>
            <text x="222" y="65" textAnchor="middle" fontSize="8" fill="var(--ink-muted)">
              Blocked in O2
            </text>

            {/* Tandem Copy Block (illuminates >= 31,500!) */}
            <rect
              x="276"
              y="36"
              width="148"
              height="38"
              rx="8"
              fill={isAra3CitPlus ? '#059669' : 'var(--bg-raised)'}
              stroke={isAra3CitPlus ? '#047857' : 'var(--hairline-strong)'}
              strokeDasharray={isAra3CitPlus ? undefined : '4 3'}
            />
            <text x="350" y="52" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={isAra3CitPlus ? '#ffffff' : 'var(--ink-muted)'}>
              {isAra3CitPlus ? '[rnk] -> [citT ON]' : 'Tandem CopySlot'}
            </text>
            <text x="350" y="65" textAnchor="middle" fontSize="8" fill={isAra3CitPlus ? '#d1fae5' : 'var(--ink-muted)'}>
              {isAra3CitPlus ? '2,933 bp + dctA Boost' : 'Waiting for 31.5k'}
            </text>

            {/* Bottom step labels */}
            <text x="49" y="92" textAnchor="middle" fontSize="8.5" fill="var(--ink-muted)">
              1. Potentiate
            </text>
            <text x="178" y="92" textAnchor="middle" fontSize="8.5" fill="var(--ink-muted)">
              2. Original Genes
            </text>
            <text x="350" y="92" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={isAra3CitPlus ? 'var(--semantic-pos)' : 'var(--ink-muted)'}>
              3. Actualize &amp; Refine
            </text>
          </svg>
        </div>
      </div>

      {/* ============================================================
          STORY MILESTONE EXPLANATION + -80 C FROZEN FOSSIL REPLAY PLATE
         ============================================================ */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Plain-Language Milestone Breakdown */}
        <div className="lg:col-span-6 rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-code text-[11px] font-semibold text-[var(--accent-ink)]">
              {activeMilestone.year} · {isBn ? 'প্রজন্ম' : 'Gen'} {activeMilestone.gen.toLocaleString()}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-ink)]">
              <Dna className="h-3 w-3" />
              <span>{isBn ? 'মূল প্রমাণ' : 'Key Proof'}</span>
            </span>
          </div>

          <h4 className="font-display text-lg text-[var(--ink-primary)]">
            {activeMilestone.title}
          </h4>

          <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-primary)]">
            {activeMilestone.summary}
          </p>

          <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--accent-ink)]">
            {activeMilestone.proofTakeaway}
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowDeepMechanism((s) => !s)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-ink)]"
            >
              <ChevronRight
                className="h-3.5 w-3.5"
                style={{
                  transform: showDeepMechanism ? 'rotate(90deg)' : 'rotate(0deg)',
                  transition: 'transform 150ms ease',
                }}
              />
              <span>
                {isBn ? 'জিন ও প্রক্রিয়ার বিস্তারিত ব্যাখ্যা' : 'Molecular Mechanism Details'}
              </span>
            </button>
            {showDeepMechanism && (
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                {activeMilestone.mechanism}
              </p>
            )}
          </div>
        </div>

        {/* Right: -80 C Frozen Fossil Replay 12-Well Microtiter Plate */}
        <div className="lg:col-span-6 rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
              <Snowflake className="h-4 w-4 text-[#0284c7]" />
              <span>
                {isBn
                  ? 'ইতিহাস পুনরায় চালানো: -৮০°C ফসিল রি-প্লে প্লেট'
                  : 'Rewind Evolution: -80 C Freezer Replay 12-Well Plate'}
              </span>
            </div>
            <span className="font-code text-[11px] text-[var(--semantic-pos)] font-medium">
              {activeReplay.citPlusWells} / 12
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {data.replayScenarios.map((sc) => {
              const active = replayId === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() =>
                    setReplayId(
                      sc.id as
                        | 'before-potentiation'
                        | 'after-potentiation'
                        | 'cit-minus-coexistence'
                    )
                  }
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

          {/* 12 Microtiter Plate Wells */}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] p-2.5 sm:p-3">
            {replayWells.map((state, wIdx) => {
              const isPos = state === 'cit+';
              const isCoexist = state === 'coexist';
              return (
                <div
                  key={wIdx}
                  className="flex flex-col items-center justify-center rounded-full aspect-square border font-code text-[10px] font-semibold"
                  style={
                    isPos
                      ? {
                          backgroundColor: 'rgba(16, 185, 129, 0.24)',
                          borderColor: '#059669',
                          color: 'var(--semantic-pos)',
                        }
                      : isCoexist
                        ? {
                            backgroundColor: 'rgba(14, 165, 233, 0.18)',
                            borderColor: '#0284c7',
                            color: '#0284c7',
                          }
                        : {
                            backgroundColor: 'var(--bg-raised)',
                            borderColor: 'var(--hairline-strong)',
                            color: 'var(--ink-muted)',
                          }
                  }
                >
                  <span>{isPos ? 'Cit+' : isCoexist ? 'Ara-7' : 'Cit-'}</span>
                </div>
              );
            })}
          </div>

          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {activeReplay.summary}
          </p>
        </div>
      </div>
    </SimulationWindow>
    </div>
  );
}
