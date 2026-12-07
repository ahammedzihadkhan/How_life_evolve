import { useState } from 'react';
import { GitBranch, RotateCcw, Sparkles } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

interface MutationEvent {
  pos: number;
  base: string;
  scope: 'shared_ab' | 'unique_a' | 'unique_c';
}

const ANCESTOR_SEQ = 'ATGGCTAGCTTAGGCATACG'.split('');

const INITIAL_TYPOS: MutationEvent[] = [
  { pos: 4, base: 'A', scope: 'shared_ab' },
  { pos: 11, base: 'T', scope: 'shared_ab' },
  { pos: 16, base: 'C', scope: 'shared_ab' },
];

export function DnaTypoTreeLab() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const [typos, setTypos] = useState<MutationEvent[]>(INITIAL_TYPOS);
  const [stepCount, setStepCount] = useState(0);

  const buildSeq = (target: 'a' | 'b' | 'c') => {
    const arr = [...ANCESTOR_SEQ];
    for (const ev of typos) {
      if (
        (ev.scope === 'shared_ab' && (target === 'a' || target === 'b')) ||
        (ev.scope === 'unique_a' && target === 'a') ||
        (ev.scope === 'unique_c' && target === 'c')
      ) {
        arr[ev.pos] = ev.base;
      }
    }
    return arr;
  };

  const seqA = buildSeq('a');
  const seqB = buildSeq('b');
  const seqC = buildSeq('c');

  const sharedABCount = seqA.filter((b, i) => b !== ANCESTOR_SEQ[i] && seqB[i] === b).length;

  const addNextTypo = () => {
    const extras: MutationEvent[] = [
      { pos: 2, base: 'C', scope: 'unique_c' },
      { pos: 8, base: 'G', scope: 'shared_ab' },
      { pos: 14, base: 'T', scope: 'unique_a' },
      { pos: 18, base: 'A', scope: 'shared_ab' },
    ];
    const next = extras[stepCount % extras.length];
    setTypos((prev) =>
      prev.some((p) => p.pos === next.pos && p.scope === next.scope) ? prev : [...prev, next]
    );
    setStepCount((c) => c + 1);
  };

  const renderRow = (label: string, sub: string, seq: string[], otherMatch?: string[]) => (
    <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--ink-primary)]">{label}</span>
        <span className="text-[11px] text-[var(--ink-muted)]">{sub}</span>
      </div>
      <div className="flex flex-wrap gap-1 font-code text-xs">
        {seq.map((base, idx) => {
          const isChanged = base !== ANCESTOR_SEQ[idx];
          const isSharedMatch = Boolean(isChanged && otherMatch && otherMatch[idx] === base);
          return (
            <span
              key={idx}
              title={`Position ${idx + 1}: ${base}`}
              className="inline-flex h-6 w-5 items-center justify-center rounded text-[11px] font-medium"
              style={
                isSharedMatch
                  ? { backgroundColor: 'var(--semantic-neg)', color: '#ffffff' }
                  : isChanged
                    ? { backgroundColor: 'var(--semantic-warn)', color: '#1b1d1a' }
                    : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
              }
            >
              {base}
            </span>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn
              ? 'পরীক্ষা ২: অভিন্ন ডিএনএ বানান ভুল কীভাবে পূর্বপুরুষ প্রমাণ করে (Git History উপমা)'
              : 'Experiment 2: Shared DNA Copy-Typos Prove Shared Ancestry'}
          </h3>
          <p className="text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'লাল অক্ষর = দুই প্রজাতির হুবহু একই স্থানে একই অকার্যকর বানান ভুল · হলুদ = নিজস্ব নতুন পরিবর্তন'
              : 'Red letters = identical broken typos at exact same coordinate · Amber = lineage-only typo'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addNextTypo}
            className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3.5 text-xs font-medium"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isBn ? '+ কপি টাইপো যোগ করো' : '+ Add Copy Typo'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTypos(INITIAL_TYPOS);
              setStepCount(0);
            }}
            className="btn-transition inline-flex h-9 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isBn ? 'রিসেট' : 'Reset'}</span>
          </button>
        </div>
      </div>

      <div className="space-y-2.5 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4">
        {renderRow(
          isBn ? 'আদি পূর্বপুরুষের ডিএনএ (Ancestor)' : 'Original Ancestor Sequence (Branch Root)',
          isBn ? '২০ অক্ষরের উদাহরণ' : '20-letter template',
          ANCESTOR_SEQ
        )}
        {renderRow(
          isBn ? 'প্রজাতি A (যেমন মানুষ)' : 'Species A (e.g., Human)',
          isBn ? 'পূর্বপুরুষ AB থেকে কপি' : 'Copied from Parent Branch AB',
          seqA,
          seqB
        )}
        {renderRow(
          isBn ? 'প্রজাতি B (যেমন শিম্পাঞ্জি)' : 'Species B (e.g., Chimpanzee)',
          isBn ? 'একই পূর্বপুরুষ AB থেকে কপি' : 'Copied from Same Parent Branch AB',
          seqB,
          seqA
        )}
        {renderRow(
          isBn ? 'প্রজাতি C (দূরবর্তী আত্মীয়)' : 'Species C (Distant Outgroup)',
          isBn ? 'আগেই আলাদা শাখায় গেছে' : 'Split earlier before AB typos occurred',
          seqC
        )}

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-[var(--ink-primary)]">
            <GitBranch className="h-4 w-4 text-[var(--accent)]" />
            <span>
              {isBn
                ? `প্রজাতি A ও B হুবহু একই অবস্থানে ${sharedABCount}টি অভিন্ন বানান ভুল বহন করছে।`
                : `Species A and B share ${sharedABCount} identical typos at exact same coordinates.`}
            </span>
          </div>
          <span className="font-code text-[11px] text-[var(--accent-ink)]">
            {isBn
              ? `দৈব মিলের সম্ভাবনা: 1 / ${(Math.pow(20, sharedABCount)).toLocaleString()}`
              : `Coincidence odds: < 1 in ${(Math.pow(20, sharedABCount)).toLocaleString()}`}
          </span>
        </div>
      </div>
    </div>
  );
}
