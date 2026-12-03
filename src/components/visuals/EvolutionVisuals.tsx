import { DiagramBox, SvgShell } from '../ChapterVisualGraphics';

export function EvolutionAnalogySvg({ chapterId }: { chapterId: string }) {
  switch (chapterId) {
    case 'evo-ch1':
      return (
        <SvgShell caption="Wright-Fisher generational array: binomial draws inject sampling drift unless Ne·s >> 1">
          <DiagramBox x={22} y={38} w={162} h={90} title="Parent Array (2Ne)" sub="Initial mutant freq p0" />
          <line x1={188} y1={83} x2={228} y2={83} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={232} y={38} w={175} h={90} title="Binomial Draw (s)" sub="Weighted sampling jitter" />
          <line x1={411} y1={70} x2={456} y2={48} stroke="var(--semantic-neg)" strokeWidth={1.5} markerEnd="url(#vis-arrow-muted)" />
          <line x1={411} y1={96} x2={456} y2={120} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={460} y={20} w={158} h={54} title="0% Extinction" sub="Most mutants lost early" />
          <DiagramBox x={460} y={96} w={158} h={56} title="100% Fixation" sub="Kimura P_fix ≈ 2s" highlight />
        </SvgShell>
      );

    case 'evo-ch2':
      return (
        <SvgShell caption="Backward pointer trace: sample only n extant leaves back to the Most Recent Common Ancestor">
          <DiagramBox x={22} y={36} w={168} h={92} title="Sample n Sequences" sub="Ignore 99.99% background" />
          <line x1={194} y1={82} x2={232} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={236} y={36} w={178} h={92} title="Exp Merge Wait Tk" sub="Merge k→k-1 lineages backward" />
          <line x1={418} y1={82} x2={456} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={460} y={36} w={158} h={92} title="MRCA Tree + SNPs" sub="Sprinkle Poisson(theta/2)" highlight />
        </SvgShell>
      );

    case 'evo-ch3':
      return (
        <SvgShell caption="SFS imbalance diagnoses regimes: singletons skew Tajima D < 0 while balanced alleles lift D > 0">
          <DiagramBox x={24} y={32} w={184} h={104} title="Selective Sweep (D < 0)" sub="Singletons spike thetaW > pi" />
          <DiagramBox x={228} y={32} w={184} h={104} title="Neutral Equilibrium (D≈0)" sub="Matches 1/i harmonic SFS" highlight />
          <DiagramBox x={432} y={32} w={184} h={104} title="HLA Balancing (D > 0)" sub="50/50 alleles spike pi > thetaW" />
        </SvgShell>
      );

    case 'evo-ch4':
      return (
        <SvgShell caption="Local alignment maxima follow right-skewed Gumbel Extreme Value tails rather than symmetric Gaussians">
          <DiagramBox x={24} y={38} w={175} h={92} title="Gaussian Sum CLT" sub="Symmetric bell underestimate" />
          <line x1={204} y1={84} x2={238} y2={84} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={242} y={38} w={176} h={92} title="E[S] < 0 Gate" sub="O(log mn) local regime" highlight />
          <line x1={422} y1={84} x2={456} y2={84} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={460} y={38} w={158} h={92} title="Gumbel EVD Tail" sub="Exp(-Kmn exp(-lam S))" />
        </SvgShell>
      );

    default:
      return (
        <SvgShell caption="Human genomic patches: X-opsin duplication, ancient HLA balancing, and holobiont microbiome entropy">
          <DiagramBox x={24} y={36} w={182} h={94} title="X-Opsin Tandem Fork" sub="Red + Green primate vision" highlight />
          <DiagramBox x={228} y={36} w={182} h={94} title="HLA Super-Locus" sub="Trans-species polymorphism" />
          <DiagramBox x={432} y={36} w={184} h={94} title="Microbiome Entropy" sub="H′ Diversity = -Σ p ln(p)" highlight />
        </SvgShell>
      );
  }
}

export function EvolutionMechanismSvg({ chapterId }: { chapterId: string }) {
  switch (chapterId) {
    case 'evo-ch1':
      return (
        <SvgShell caption="Kimura fixation curves vs Ne·s: drift flatlines weak mutations while positive Ne·s lifts P_fix toward ~2s">
          <rect x={36} y={22} width={568} height={126} rx={8} fill="var(--bg-card)" stroke="var(--hairline-strong)" />
          <line x1={80} y1={124} x2={560} y2={124} stroke="var(--hairline-strong)" strokeWidth={1.5} />
          <path d="M 80 120 C 180 118, 280 95, 340 72 C 410 46, 480 34, 560 32" fill="none" stroke="var(--accent)" strokeWidth={2.5} />
          <line x1={80} y1={78} x2={560} y2={78} stroke="var(--ink-muted)" strokeDasharray="4 4" />
          <text x={320} y={140} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Drift Regime (|Ne·s| &lt; 1) → Neutral Threshold → Positive Selection Regime (Ne·s &gt;&gt; 1)</text>
          <text x={445} y={54} fontSize="10" fontWeight="500" fill="var(--accent)">P_fix ≈ 2s (Selection wins)</text>
          <text x={150} y={108} fontSize="10" fill="var(--ink-secondary)">P_fix ≈ 1/2Ne (Drift flat)</text>
        </SvgShell>
      );

    case 'evo-ch2':
      return (
        <SvgShell caption="Kingman coalescent tree height breakdown: basal k=2 fork occupies >50% of E[T_MRCA]">
          <line x1={80} y1={138} x2={80} y2={106} stroke="var(--accent)" strokeWidth={2} />
          <line x1={160} y1={138} x2={160} y2={106} stroke="var(--accent)" strokeWidth={2} />
          <line x1={80} y1={106} x2={160} y2={106} stroke="var(--accent)" strokeWidth={2} />
          <line x1={120} y1={106} x2={120} y2={40} stroke="var(--accent)" strokeWidth={2} />

          <line x1={280} y1={138} x2={280} y2={116} stroke="var(--accent)" strokeWidth={2} />
          <line x1={350} y1={138} x2={350} y2={116} stroke="var(--accent)" strokeWidth={2} />
          <line x1={280} y1={116} x2={350} y2={116} stroke="var(--accent)" strokeWidth={2} />
          <line x1={315} y1={116} x2={315} y2={88} stroke="var(--accent)" strokeWidth={2} />
          <line x1={430} y1={138} x2={430} y2={88} stroke="var(--accent)" strokeWidth={2} />
          <line x1={315} y1={88} x2={430} y2={88} stroke="var(--accent)" strokeWidth={2} />
          <line x1={372} y1={88} x2={372} y2={40} stroke="var(--accent)" strokeWidth={2} />

          <line x1={120} y1={40} x2={372} y2={40} stroke="var(--accent)" strokeWidth={2.5} />
          <circle cx={246} cy={40} r={5} fill="var(--semantic-warn)" />
          <text x={246} y={24} textAnchor="middle" fontSize="11" fontWeight="500" fill="var(--ink-primary)">MRCA (T_MRCA ≈ 4Ne)</text>
          <text x={520} y={66} textAnchor="middle" fontSize="10" fill="var(--ink-secondary)">E[T2] = 2Ne</text>
          <text x={520} y={120} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Fast shallow joins</text>
        </SvgShell>
      );

    case 'evo-ch3':
      return (
        <SvgShell caption="dN/dS codon comparison tests amino-acid selection against silent mutation clock baseline">
          <DiagramBox x={24} y={40} w={175} h={88} title="dN / dS < 0.2" sub="Purifying constraint (Ribosome)" highlight />
          <DiagramBox x={232} y={40} w={175} h={88} title="dN / dS ≈ 1.0" sub="Strict pseudogene neutrality" />
          <DiagramBox x={440} y={40} w={175} h={88} title="dN / dS > 1.0" sub="Adaptive pathogen/HLA race" />
        </SvgShell>
      );

    case 'evo-ch4':
      return (
        <SvgShell caption="Waterman phase boundary: E[S] < 0 keeps random alignments logarithmic; E[S] > 0 explodes linearly">
          <DiagramBox x={26} y={32} w={268} h={102} title="Logarithmic Phase (E[S] < 0)" sub="Max local score scales O(log mn) -> Valid BLAST EVD" highlight />
          <line x1={298} y1={83} x2={342} y2={83} stroke="var(--semantic-neg)" strokeWidth={2} strokeDasharray="3 3" />
          <DiagramBox x={346} y={32} w={268} h={102} title="Linear Phase Transition (E[S] >= 0)" sub="Random alignments merge across whole chromosomes O(n)" />
        </SvgShell>
      );

    default:
      return (
        <SvgShell caption="X-chr OPN1LW (Red) & OPN1MW (Green) unequal crossover causes color vision polymorphism">
          <DiagramBox x={24} y={38} w={178} h={88} title="Ancestral 530nm Opsin" sub="Dichromatic mammals" />
          <line x1={206} y1={82} x2={244} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={248} y={38} w={172} h={88} title="Tandem X Duplication" sub="3 Key AA spectral shifts" highlight />
          <line x1={424} y1={82} x2={462} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={466} y={38} w={152} h={88} title="560nm Red + 530nm Green" sub="Primate Trichromacy" />
        </SvgShell>
      );
  }
}
