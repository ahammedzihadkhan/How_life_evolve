import { useEffect, useMemo, useState } from 'react';
import { useInViewport } from '../../../hooks/useInViewport';
import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';

interface CodonInfo {
  aa: string;
  label: string;
  prop: 'start' | 'hydrophobic' | 'polar' | 'positive' | 'negative' | 'stop';
}

const CODON_TABLE: Record<string, CodonInfo> = {
  AUG: { aa: 'Met (M)', label: 'Methionine (Start)', prop: 'start' },
  UUU: { aa: 'Phe (F)', label: 'Phenylalanine', prop: 'hydrophobic' },
  UUC: { aa: 'Phe (F)', label: 'Phenylalanine', prop: 'hydrophobic' },
  UUA: { aa: 'Leu (L)', label: 'Leucine', prop: 'hydrophobic' },
  UUG: { aa: 'Leu (L)', label: 'Leucine', prop: 'hydrophobic' },
  CUU: { aa: 'Leu (L)', label: 'Leucine', prop: 'hydrophobic' },
  CUC: { aa: 'Leu (L)', label: 'Leucine', prop: 'hydrophobic' },
  CUA: { aa: 'Leu (L)', label: 'Leucine', prop: 'hydrophobic' },
  CUG: { aa: 'Leu (L)', label: 'Leucine', prop: 'hydrophobic' },
  AUU: { aa: 'Ile (I)', label: 'Isoleucine', prop: 'hydrophobic' },
  AUC: { aa: 'Ile (I)', label: 'Isoleucine', prop: 'hydrophobic' },
  AUA: { aa: 'Ile (I)', label: 'Isoleucine', prop: 'hydrophobic' },
  GUU: { aa: 'Val (V)', label: 'Valine', prop: 'hydrophobic' },
  GUC: { aa: 'Val (V)', label: 'Valine', prop: 'hydrophobic' },
  GUA: { aa: 'Val (V)', label: 'Valine', prop: 'hydrophobic' },
  GUG: { aa: 'Val (V)', label: 'Valine', prop: 'hydrophobic' },
  UCU: { aa: 'Ser (S)', label: 'Serine', prop: 'polar' },
  UCC: { aa: 'Ser (S)', label: 'Serine', prop: 'polar' },
  UCA: { aa: 'Ser (S)', label: 'Serine', prop: 'polar' },
  UCG: { aa: 'Ser (S)', label: 'Serine', prop: 'polar' },
  AGU: { aa: 'Ser (S)', label: 'Serine', prop: 'polar' },
  AGC: { aa: 'Ser (S)', label: 'Serine', prop: 'polar' },
  CCU: { aa: 'Pro (P)', label: 'Proline', prop: 'hydrophobic' },
  CCC: { aa: 'Pro (P)', label: 'Proline', prop: 'hydrophobic' },
  CCA: { aa: 'Pro (P)', label: 'Proline', prop: 'hydrophobic' },
  CCG: { aa: 'Pro (P)', label: 'Proline', prop: 'hydrophobic' },
  ACU: { aa: 'Thr (T)', label: 'Threonine', prop: 'polar' },
  ACC: { aa: 'Thr (T)', label: 'Threonine', prop: 'polar' },
  ACA: { aa: 'Thr (T)', label: 'Threonine', prop: 'polar' },
  ACG: { aa: 'Thr (T)', label: 'Threonine', prop: 'polar' },
  GCU: { aa: 'Ala (A)', label: 'Alanine', prop: 'hydrophobic' },
  GCC: { aa: 'Ala (A)', label: 'Alanine', prop: 'hydrophobic' },
  GCA: { aa: 'Ala (A)', label: 'Alanine', prop: 'hydrophobic' },
  GCG: { aa: 'Ala (A)', label: 'Alanine', prop: 'hydrophobic' },
  UAU: { aa: 'Tyr (Y)', label: 'Tyrosine', prop: 'polar' },
  UAC: { aa: 'Tyr (Y)', label: 'Tyrosine', prop: 'polar' },
  CAU: { aa: 'His (H)', label: 'Histidine', prop: 'positive' },
  CAC: { aa: 'His (H)', label: 'Histidine', prop: 'positive' },
  CAA: { aa: 'Gln (Q)', label: 'Glutamine', prop: 'polar' },
  CAG: { aa: 'Gln (Q)', label: 'Glutamine', prop: 'polar' },
  AAU: { aa: 'Asn (N)', label: 'Asparagine', prop: 'polar' },
  AAC: { aa: 'Asn (N)', label: 'Asparagine', prop: 'polar' },
  AAA: { aa: 'Lys (K)', label: 'Lysine', prop: 'positive' },
  AAG: { aa: 'Lys (K)', label: 'Lysine', prop: 'positive' },
  GAU: { aa: 'Asp (D)', label: 'Aspartic Acid', prop: 'negative' },
  GAC: { aa: 'Asp (D)', label: 'Aspartic Acid', prop: 'negative' },
  GAA: { aa: 'Glu (E)', label: 'Glutamic Acid', prop: 'negative' },
  GAG: { aa: 'Glu (E)', label: 'Glutamic Acid', prop: 'negative' },
  UGU: { aa: 'Cys (C)', label: 'Cysteine', prop: 'polar' },
  UGC: { aa: 'Cys (C)', label: 'Cysteine', prop: 'polar' },
  UGG: { aa: 'Trp (W)', label: 'Tryptophan', prop: 'hydrophobic' },
  CGU: { aa: 'Arg (R)', label: 'Arginine', prop: 'positive' },
  CGC: { aa: 'Arg (R)', label: 'Arginine', prop: 'positive' },
  CGA: { aa: 'Arg (R)', label: 'Arginine', prop: 'positive' },
  CGG: { aa: 'Arg (R)', label: 'Arginine', prop: 'positive' },
  AGA: { aa: 'Arg (R)', label: 'Arginine', prop: 'positive' },
  AGG: { aa: 'Arg (R)', label: 'Arginine', prop: 'positive' },
  GGU: { aa: 'Gly (G)', label: 'Glycine', prop: 'polar' },
  GGC: { aa: 'Gly (G)', label: 'Glycine', prop: 'polar' },
  GGA: { aa: 'Gly (G)', label: 'Glycine', prop: 'polar' },
  GGG: { aa: 'Gly (G)', label: 'Glycine', prop: 'polar' },
  UAA: { aa: 'STOP', label: 'Stop Signal', prop: 'stop' },
  UAG: { aa: 'STOP', label: 'Stop Signal', prop: 'stop' },
  UGA: { aa: 'STOP', label: 'Stop Signal', prop: 'stop' },
};

const COMPLEMENT: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };

const PRESETS = [
  { label: 'Normal Hemoglobin Segment', seq: 'ATGGTGCTGACTCCTGAAGAGTGA' },
  { label: 'Sickle Cell Mutation (GAG → GTG)', seq: 'ATGGTGCTGACTCCTGTAGAGTGA' },
  { label: 'Short Enzyme Motif', seq: 'ATGGGCAAGTACACCTTCGACTAG' },
];

const BASES = ['A', 'T', 'G', 'C'] as const;

function propStyle(prop: CodonInfo['prop']) {
  switch (prop) {
    case 'start':
      return 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]';
    case 'hydrophobic':
      return 'border-amber-500/40 bg-amber-500/10 text-[var(--semantic-warn)]';
    case 'polar':
      return 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300';
    case 'positive':
      return 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300';
    case 'negative':
      return 'border-rose-500/40 bg-rose-500/10 text-[var(--semantic-neg)]';
    case 'stop':
      return 'border-rose-500/60 bg-rose-500/15 text-[var(--semantic-neg)]';
  }
}

export function CentralDogmaLab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [baselineSeq, setBaselineSeq] = useState(PRESETS[0].seq);
  const [codingDna, setCodingDna] = useState(PRESETS[0].seq);
  const [ribosomeStep, setRibosomeStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const codons = useMemo(() => {
    const list: { dna: string; rna: string; info: CodonInfo; idx: number }[] = [];
    for (let i = 0; i + 2 < codingDna.length; i += 3) {
      const dnaCodon = codingDna.slice(i, i + 3);
      const rnaCodon = dnaCodon.replace(/T/g, 'U');
      const info = CODON_TABLE[rnaCodon] ?? { aa: 'UNK', label: 'Unknown', prop: 'polar' as const };
      list.push({ dna: dnaCodon, rna: rnaCodon, info, idx: i / 3 });
    }
    return list;
  }, [codingDna]);

  const mutationStatus = useMemo(() => {
    if (codingDna === baselineSeq) return null;
    const baseCodons: string[] = [];
    const curCodons: string[] = [];
    for (let i = 0; i + 2 < codingDna.length; i += 3) {
      const bRna = baselineSeq.slice(i, i + 3).replace(/T/g, 'U');
      const cRna = codingDna.slice(i, i + 3).replace(/T/g, 'U');
      baseCodons.push(CODON_TABLE[bRna]?.aa ?? '');
      curCodons.push(CODON_TABLE[cRna]?.aa ?? '');
    }
    const diffs = baseCodons.filter((aa, i) => aa !== curCodons[i]);
    if (diffs.length === 0) {
      return {
        type: 'Silent mutation',
        detail: 'DNA base changed, but codon degeneracy preserves the exact same amino acid.',
        tone: 'text-[var(--semantic-pos)] bg-[var(--accent-soft)] border-[var(--accent)]/30',
      };
    }
    const hasEarlyStop = curCodons.some((aa, i) => aa === 'STOP' && baseCodons[i] !== 'STOP');
    if (hasEarlyStop) {
      return {
        type: 'Nonsense mutation',
        detail: 'Premature STOP codon created, translation halts early and truncates the protein.',
        tone: 'text-[var(--semantic-neg)] bg-rose-500/10 border-rose-500/30',
      };
    }
    return {
      type: 'Missense mutation',
      detail: 'Amino acid switched, protein folding and biochemical function may change.',
      tone: 'text-[var(--semantic-warn)] bg-amber-500/10 border-amber-500/30',
    };
  }, [baselineSeq, codingDna]);

  useEffect(() => {
    if (!isPlaying || !isInView) return;
    const timer = window.setInterval(() => {
      setRibosomeStep((prev) => {
        const curCodon = codons[prev];
        if (prev >= codons.length - 1 || curCodon?.info.prop === 'stop') {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 850);
    return () => window.clearInterval(timer);
  }, [isPlaying, isInView, codons]);

  function cycleBase(index: number) {
    const cur = codingDna[index];
    const next = BASES[(BASES.indexOf(cur as (typeof BASES)[number]) + 1) % BASES.length];
    setCodingDna(codingDna.slice(0, index) + next + codingDna.slice(index + 1));
  }

  const stopIdx = codons.findIndex((c) => c.info.prop === 'stop');
  const effectiveVisibleMax = stopIdx >= 0 ? Math.min(ribosomeStep, stopIdx) : ribosomeStep;

  return (
    <div ref={viewRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setBaselineSeq(p.seq);
                setCodingDna(p.seq);
                setRibosomeStep(0);
                setIsPlaying(false);
              }}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${baselineSeq === p.seq
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
                }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (ribosomeStep >= codons.length - 1) setRibosomeStep(0);
              setIsPlaying((p) => !p);
            }}
            className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--on-accent)] hover:opacity-90"
          >
            {isPlaying ? <Pause className="h-4 w-4" strokeWidth={1.5} /> : <Play className="h-4 w-4" strokeWidth={1.5} />}
            <span>{isPlaying ? 'Pause' : 'Play ribosome'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setRibosomeStep((prev) => Math.min(codons.length - 1, prev + 1));
            }}
            className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <StepForward className="h-4 w-4" strokeWidth={1.5} />
            <span>Step +1</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setCodingDna(baselineSeq);
              setRibosomeStep(0);
            }}
            className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="surface-raised overflow-x-auto rounded-[12px] p-4">
        <div className="mb-3 flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span>Click any DNA base below to inject a point mutation</span>
          <span className="tabular-nums">
            Active codon: {ribosomeStep + 1} / {codons.length}
          </span>
        </div>

        <div className="min-w-[640px] space-y-2.5 font-code">
          <div className="flex items-center gap-1.5">
            <span className="w-28 shrink-0 text-[11px] font-medium text-[var(--ink-muted)]">
              5&apos; DNA (coding)
            </span>
            <div className="flex gap-1">
              {codingDna.split('').map((b, i) => {
                const codonIdx = Math.floor(i / 3);
                const isActive = codonIdx === ribosomeStep;
                const mutated = b !== baselineSeq[i];
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => cycleBase(i)}
                    title={`Position ${i + 1}: click to mutate base`}
                    className={`btn-transition flex h-9 w-7 items-center justify-center rounded-[4px] border text-xs font-medium ${mutated
                      ? 'border-rose-500 bg-rose-500/15 text-[var(--semantic-neg)]'
                      : isActive
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                        : 'surface-card text-[var(--ink-primary)] hover:border-[var(--accent)]'
                      } ${i % 3 === 2 ? 'mr-1.5' : ''}`}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-28 shrink-0 text-[11px] font-medium text-[var(--ink-muted)]">
              3&apos; DNA (template)
            </span>
            <div className="flex gap-1">
              {codingDna.split('').map((b, i) => (
                <div
                  key={i}
                  className={`flex h-7 w-7 items-center justify-center rounded-[4px] border border-dashed border-[var(--hairline-strong)] bg-[var(--bg-page)] text-xs text-[var(--ink-muted)] ${i % 3 === 2 ? 'mr-1.5' : ''
                    }`}
                >
                  {COMPLEMENT[b] ?? '?'}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-28 shrink-0 text-[11px] font-medium text-[var(--accent)]">
              5&apos; mRNA (T→U)
            </span>
            <div className="flex gap-1">
              {codingDna.split('').map((b, i) => {
                const rna = b === 'T' ? 'U' : b;
                const codonIdx = Math.floor(i / 3);
                const isActive = codonIdx === ribosomeStep;
                return (
                  <div
                    key={i}
                    className={`flex h-8 w-7 items-center justify-center rounded-[4px] border text-xs font-medium ${isActive
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'surface-card text-[var(--ink-secondary)]'
                      } ${i % 3 === 2 ? 'mr-1.5' : ''}`}
                  >
                    {rna}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {mutationStatus && (
        <div className={`rounded-[12px] border px-4 py-3 text-sm ${mutationStatus.tone}`}>
          <span className="mr-1.5 font-medium">{mutationStatus.type}:</span>
          <span className="prose-reading text-[var(--ink-primary)]">{mutationStatus.detail}</span>
        </div>
      )}

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h4 className="heading-balance text-sm font-medium text-[var(--ink-primary)]">
            Translated polypeptide chain
          </h4>
          <span className="text-xs text-[var(--ink-muted)]">
            Green: Start · Amber: Hydrophobic · Blue: Polar · Red: Stop
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {codons.map((c, idx) => {
            const visible = idx <= effectiveVisibleMax;
            const current = idx === ribosomeStep;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setRibosomeStep(idx);
                }}
                className={`btn-transition flex min-w-[104px] flex-col items-center rounded-[12px] border px-3 py-2 text-center ${visible
                  ? propStyle(c.info.prop)
                  : 'surface-raised opacity-45 text-[var(--ink-muted)]'
                  } ${current ? 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-page)]' : ''}`}
              >
                <span className="font-code text-[11px] font-medium opacity-75">{c.rna}</span>
                <span className="text-sm font-medium">{c.info.aa}</span>
                <span className="text-[11px] leading-tight">{c.info.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
