import { useMemo, useState } from 'react';
import { ArrowRight, Dna, SlidersHorizontal } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface MiniAlignmentBenchProps {
  onOpenChapter: (chapterId: string) => void;
}

interface AlignmentPreset {
  id: string;
  labelEn: string;
  labelBn: string;
  seqA: string;
  seqB: string;
  noteEn: string;
  noteBn: string;
}

const PRESETS: AlignmentPreset[] = [
  {
    id: 'gulo',
    labelEn: 'Human vs Chimp GULO',
    labelBn: 'মানুষ বনাম শিম্পাঞ্জি GULO',
    seqA: 'ATGGCTAGCGTAC',
    seqB: 'ATGGCTACGTAC',
    noteEn: 'Shared 1-bp pseudogene deletion in both primate lineages.',
    noteBn: 'উভয় প্রাইমেট ধারায় একই অক্ষরের জিনগত বিচ্যুতি।',
  },
  {
    id: 'crispr',
    labelEn: 'CRISPR Cas9 Target',
    labelBn: 'CRISPR Cas9 টার্গেট',
    seqA: 'GCATGCTAGGCT',
    seqB: 'GCATCCTAGGCT',
    noteEn: 'Single nucleotide mismatch alters protospacer binding score.',
    noteBn: 'একটি মাত্র বেস পরিবর্তনে প্রোটোস্পেসার ম্যাচিং স্কোর বদলায়।',
  },
  {
    id: 'hbb',
    labelEn: 'Hemoglobin SNP',
    labelBn: 'হিমোগ্লোবিন SNP মিউটেশন',
    seqA: 'GTGCACCTGACT',
    seqB: 'GTGCACCTGGCT',
    noteEn: 'Glu -> Val codon swap causing sickle-trait malaria resistance.',
    noteBn: 'একটি কোডন বদলে ম্যালেরিয়া প্রতিরোধী সিকল-সেল বৈশিষ্ট্য আসে।',
  },
];

function computeNeedlemanWunsch(
  seqA: string,
  seqB: string,
  match: number,
  mismatch: number,
  gap: number
) {
  const n = seqA.length;
  const m = seqB.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  const ptr: Array<Array<'diag' | 'up' | 'left' | 'stop'>> = Array.from(
    { length: n + 1 },
    () => Array(m + 1).fill('stop')
  );

  for (let i = 1; i <= n; i++) {
    dp[i][0] = i * gap;
    ptr[i][0] = 'up';
  }
  for (let j = 1; j <= m; j++) {
    dp[0][j] = j * gap;
    ptr[0][j] = 'left';
  }

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const sub = seqA[i - 1] === seqB[j - 1] ? match : mismatch;
      const diag = dp[i - 1][j - 1] + sub;
      const up = dp[i - 1][j] + gap;
      const left = dp[i][j - 1] + gap;
      const best = Math.max(diag, up, left);
      dp[i][j] = best;
      ptr[i][j] = best === diag ? 'diag' : best === up ? 'up' : 'left';
    }
  }

  const outA: string[] = [];
  const outB: string[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const dir = ptr[i][j];
    if (dir === 'diag' && i > 0 && j > 0) {
      outA.push(seqA[i - 1]);
      outB.push(seqB[j - 1]);
      i--;
      j--;
    } else if (dir === 'up' && i > 0) {
      outA.push(seqA[i - 1]);
      outB.push('-');
      i--;
    } else if (j > 0) {
      outA.push('-');
      outB.push(seqB[j - 1]);
      j--;
    } else {
      break;
    }
  }

  const alignedA = outA.reverse();
  const alignedB = outB.reverse();
  let matches = 0;
  for (let k = 0; k < alignedA.length; k++) {
    if (alignedA[k] === alignedB[k] && alignedA[k] !== '-') matches++;
  }
  const identityPct =
    alignedA.length > 0 ? Math.round((matches / alignedA.length) * 100) : 0;

  return {
    alignedA,
    alignedB,
    score: dp[n][m],
    identityPct,
    matches,
  };
}

export function MiniAlignmentBench({ onOpenChapter }: MiniAlignmentBenchProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const [presetId, setPresetId] = useState<string>(PRESETS[0].id);
  const [matchScore, setMatchScore] = useState<number>(2);
  const [mismatchPenalty, setMismatchPenalty] = useState<number>(-1);
  const [gapPenalty, setGapPenalty] = useState<number>(-2);

  const activePreset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  const result = useMemo(
    () =>
      computeNeedlemanWunsch(
        activePreset.seqA,
        activePreset.seqB,
        matchScore,
        mismatchPenalty,
        gapPenalty
      ),
    [activePreset, matchScore, mismatchPenalty, gapPenalty]
  );

  return (
    <div
      className="relative z-10 w-full rounded-[14px] bg-[var(--bg-card)] p-3.5 sm:p-5 text-[var(--ink-primary)] space-y-4"
      style={{
        border: '1px solid var(--hairline-strong)',
        boxShadow: 'inset 0 1px 0 var(--specular)',
      }}
    >
      {/* Header + Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--hairline)]">
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
          <Dna className="h-4 w-4 text-[var(--accent-amber)]" strokeWidth={1.7} />
          <span>
            {isBn
              ? 'লাইভ নিডলম্যান-উনশ ডিএনএ অ্যালাইনমেন্ট'
              : 'Live Needleman-Wunsch DNA Bench'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => {
            const active = preset.id === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setPresetId(preset.id)}
                className="btn-transition rounded-[8px] px-2.5 py-1 text-[11px] font-medium"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent-amber-soft)',
                        color: 'var(--accent-amber)',
                        border: '1px solid var(--accent-amber)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        color: 'var(--ink-secondary)',
                        border: '1px solid var(--hairline)',
                      }
                }
              >
                {isBn ? preset.labelBn : preset.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scoring Controls */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <label className="flex items-center justify-between gap-2 rounded-[10px] bg-[var(--bg-raised)] px-3 py-2 text-xs hairline-all">
          <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
            <SlidersHorizontal className="h-3 w-3 text-[var(--accent)]" />
            {isBn ? 'ম্যাচ স্কোর' : 'Match'}
          </span>
          <input
            type="range"
            min={1}
            max={5}
            step={1}
            value={matchScore}
            onChange={(e) => setMatchScore(Number(e.target.value))}
            className="w-20 accent-[var(--accent)]"
          />
          <span className="font-code text-xs font-medium tabular-nums text-[var(--ink-primary)]">
            +{matchScore}
          </span>
        </label>

        <label className="flex items-center justify-between gap-2 rounded-[10px] bg-[var(--bg-raised)] px-3 py-2 text-xs hairline-all">
          <span className="text-[var(--ink-secondary)]">
            {isBn ? 'মিসম্যাচ' : 'Mismatch'}
          </span>
          <input
            type="range"
            min={-4}
            max={-1}
            step={1}
            value={mismatchPenalty}
            onChange={(e) => setMismatchPenalty(Number(e.target.value))}
            className="w-20 accent-[var(--accent-amber)]"
          />
          <span className="font-code text-xs font-medium tabular-nums text-[var(--semantic-neg)]">
            {mismatchPenalty}
          </span>
        </label>

        <label className="flex items-center justify-between gap-2 rounded-[10px] bg-[var(--bg-raised)] px-3 py-2 text-xs hairline-all">
          <span className="text-[var(--ink-secondary)]">
            {isBn ? 'গ্যাপ পেনাল্টি' : 'Gap'}
          </span>
          <input
            type="range"
            min={-5}
            max={-1}
            step={1}
            value={gapPenalty}
            onChange={(e) => setGapPenalty(Number(e.target.value))}
            className="w-20 accent-[var(--accent-amber)]"
          />
          <span className="font-code text-xs font-medium tabular-nums text-[var(--accent-amber)]">
            {gapPenalty}
          </span>
        </label>
      </div>

      {/* Live Aligned Base Strip */}
      <div className="rounded-[12px] bg-[var(--bg-deep)] p-3 hairline-all overflow-x-auto">
        <div className="inline-flex min-w-full flex-col gap-1.5 font-code text-xs sm:text-sm">
          <div className="flex items-center gap-1">
            <span className="w-16 shrink-0 text-[11px] text-[var(--ink-muted)]">Seq A</span>
            {result.alignedA.map((ch, idx) => {
              const other = result.alignedB[idx];
              const isMatch = ch === other && ch !== '-';
              const isGap = ch === '-' || other === '-';
              return (
                <span
                  key={`a-${idx}`}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] font-medium"
                  style={
                    isMatch
                      ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }
                      : isGap
                        ? { backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }
                        : { backgroundColor: 'var(--bg-card)', color: 'var(--semantic-neg)' }
                  }
                >
                  {ch}
                </span>
              );
            })}
          </div>

          <div className="flex items-center gap-1 text-[var(--ink-muted)]">
            <span className="w-16 shrink-0 text-[10px]">Match</span>
            {result.alignedA.map((ch, idx) => {
              const other = result.alignedB[idx];
              const symbol = ch === other && ch !== '-' ? '|' : ch === '-' || other === '-' ? ' ' : '·';
              return (
                <span key={`m-${idx}`} className="inline-flex w-7 shrink-0 justify-center text-xs">
                  {symbol}
                </span>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            <span className="w-16 shrink-0 text-[11px] text-[var(--ink-muted)]">Seq B</span>
            {result.alignedB.map((ch, idx) => {
              const other = result.alignedA[idx];
              const isMatch = ch === other && ch !== '-';
              const isGap = ch === '-' || other === '-';
              return (
                <span
                  key={`b-${idx}`}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] font-medium"
                  style={
                    isMatch
                      ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }
                      : isGap
                        ? { backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }
                        : { backgroundColor: 'var(--bg-card)', color: 'var(--semantic-neg)' }
                  }
                >
                  {ch}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Telemetry Footer & Deep Lab Jump */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-code text-[var(--ink-secondary)]">
            {isBn ? 'সর্বোচ্চ স্কোর: ' : 'DP Score: '}
            <strong className="text-[var(--ink-primary)]">{result.score}</strong>
          </span>
          <span className="font-code text-[var(--ink-secondary)]">
            {isBn ? 'সাদৃশ্য: ' : 'Identity: '}
            <strong className="text-[var(--accent-ink)]">{result.identityPct}%</strong>
          </span>
          <span className="text-[var(--ink-muted)]">
            {isBn ? activePreset.noteBn : activePreset.noteEn}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenChapter('bioinfo-ch4')}
          className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] hover:opacity-90"
        >
          <span>{isBn ? 'পূর্ণাঙ্গ DP ম্যাট্রিক্স ল্যাব খোলো' : 'Open Full DP Matrix Lab'}</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
