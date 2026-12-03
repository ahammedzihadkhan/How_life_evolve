import { DiagramBox, SvgShell } from '../ChapterVisualGraphics';

export function BioinfmAnalogySvg({ chapterId }: { chapterId: string }) {
  switch (chapterId) {
    case 'bioinfm-ch1':
      return (
        <SvgShell caption="Inside one building (Bioinformatics) vs city discovery traffic map (Bioinformetrics)">
          <DiagramBox x={28} y={36} w={265} h={98} title="Bioinformatics" sub="DNA, genes, protein structures" />
          <line x1={300} y1={85} x2={342} y2={85} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={350} y={36} w={262} h={98} title="Bioinformetrics" sub="Papers, citations, trends, teams" highlight />
        </SvgShell>
      );

    case 'bioinfm-ch2':
      return (
        <SvgShell caption="Consistency vs outliers: mean skews on one hit; h-index rewards steady impact">
          <DiagramBox x={28} y={34} w={175} h={100} title="Mean (skewed trap)" sub="One paper inflates average" />
          <DiagramBox x={232} y={34} w={175} h={100} title="h-index square" sub="h papers ≥ h citations" highlight />
          <DiagramBox x={436} y={34} w={175} h={100} title="g-index area" sub="∑ top g cites ≥ g²" />
        </SvgShell>
      );

    case 'bioinfm-ch3':
      return (
        <SvgShell caption="Bradford library rings: equal paper yield requires geometrically more journals (1 : k : k²)">
          <circle cx={155} cy={88} r={66} fill="var(--bg-card)" stroke="var(--hairline-strong)" strokeWidth={1.5} />
          <circle cx={155} cy={88} r={43} fill="var(--bg-raised)" stroke="var(--hairline-strong)" strokeWidth={1.5} />
          <circle cx={155} cy={88} r={20} fill="var(--accent)" />
          <text x={155} y={92} textAnchor="middle" fontSize="10" fontWeight="500" fill="#ffffff">Z1</text>
          <DiagramBox x={265} y={34} w={340} h={106} title="Heavy-tailed power laws" sub="Bradford (journals) · Lotka (authors) · Zipf (terms)" highlight />
        </SvgShell>
      );

    case 'bioinfm-ch4':
      return (
        <SvgShell caption="Curated MeSH tree: exploding 'Neoplasms' automatically queries all child terms">
          <DiagramBox x={230} y={16} w={180} h={40} title="Neoplasms [MeSH]" highlight />
          <line x1={320} y1={56} x2={125} y2={98} stroke="var(--accent)" strokeWidth={1.5} />
          <line x1={320} y1={56} x2={320} y2={98} stroke="var(--accent)" strokeWidth={1.5} />
          <line x1={320} y1={56} x2={515} y2={98} stroke="var(--accent)" strokeWidth={1.5} />
          <DiagramBox x={45} y={98} w={160} h={46} title="Breast Neoplasms" />
          <DiagramBox x={240} y={98} w={160} h={46} title="Glioblastoma" />
          <DiagramBox x={435} y={98} w={160} h={46} title="Melanoma" />
        </SvgShell>
      );

    case 'bioinfm-ch5':
      return (
        <SvgShell caption="Two isolated lab islands linked by a cross-disciplinary bridge researcher">
          <ellipse cx={120} cy={88} rx={82} ry={52} fill="var(--bg-card)" stroke="var(--hairline-strong)" strokeWidth={1.5} />
          <text x={120} y={92} textAnchor="middle" fontSize="11" fontWeight="500" fill="var(--ink-primary)">Genomics lab</text>
          <ellipse cx={520} cy={88} rx={82} ry={52} fill="var(--bg-card)" stroke="var(--hairline-strong)" strokeWidth={1.5} />
          <text x={520} y={92} textAnchor="middle" fontSize="11" fontWeight="500" fill="var(--ink-primary)">AI biology lab</text>
          <line x1={202} y1={88} x2={438} y2={88} stroke="var(--accent)" strokeWidth={2} />
          <circle cx={320} cy={88} r={22} fill="var(--accent)" />
          <text x={320} y={92} textAnchor="middle" fontSize="10" fontWeight="500" fill="#ffffff">Bridge</text>
        </SvgShell>
      );

    case 'bioinfm-ch6':
      return (
        <SvgShell caption="Looking backward (shared references = coupling) vs looking forward (shared citers = co-citation)">
          <DiagramBox x={28} y={34} w={270} h={104} title="Bibliographic coupling" sub="A &amp; B cite same past R (static)" highlight />
          <DiagramBox x={342} y={34} w={270} h={104} title="Co-citation network" sub="Future C cites A &amp; B together (dynamic)" />
        </SvgShell>
      );

    case 'bioinfm-ch7':
      return (
        <SvgShell caption="Flood detector: transition cost γ ignores brief ripples and locks onto sustained bursts">
          <rect x={28} y={24} width={584} height={126} rx={8} fill="var(--bg-card)" stroke="var(--hairline-strong)" />
          <polyline
            fill="none"
            stroke="var(--ink-secondary)"
            strokeWidth={2.2}
            points="50,120 130,116 200,118 260,114 315,48 375,38 430,52 490,104 585,112"
          />
          <rect x={295} y={30} width={155} height={105} fill="var(--accent-soft)" stroke="var(--accent)" strokeDasharray="4 3" />
          <text x={372} y={145} textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--accent-ink)">Detected burst interval</text>
        </SvgShell>
      );

    default:
      return (
        <SvgShell caption="Week-1 open signals (preprints, code, policy) paired with field-normalized FWCI">
          <DiagramBox x={24} y={36} w={175} h={98} title="Week-1 signals" sub="Preprints · GitHub · Policy" />
          <line x1={205} y1={85} x2={245} y2={85} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={252} y={36} w={175} h={98} title="Field norm (FWCI)" sub="Actual / world field avg" highlight />
          <line x1={433} y1={85} x2={472} y2={85} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={480} y={36} w={136} h={98} title="5-year curve" sub="Hype vs durable impact" />
        </SvgShell>
      );
  }
}

export function BioinfmMechanismSvg({ chapterId }: { chapterId: string }) {
  switch (chapterId) {
    case 'bioinfm-ch1':
      return (
        <SvgShell caption="Log-linearization turns exponential growth N₀e^(rt) into slope r">
          <DiagramBox x={30} y={34} w={270} h={104} title="N(t) = N₀ · e^(r·t)" sub="Doubling time Td = ln(2) / r" highlight />
          <DiagramBox x={340} y={34} w={270} h={104} title="Unique keys: PMID · DOI · ORCID" sub="Deduplication and author linking" />
        </SvgShell>
      );

    case 'bioinfm-ch2':
      return (
        <SvgShell caption="h-core vs g-core geometry: g expands past h when top papers build large citation mass">
          <DiagramBox x={30} y={34} w={270} h={104} title="h-core: max{i : cᵢ ≥ i}" sub="Ignores excess tail above h" />
          <DiagramBox x={340} y={34} w={270} h={104} title="g-core: max{k : ∑cᵢ ≥ k²}" sub="Captures superstar citation mass (g ≥ h)" highlight />
        </SvgShell>
      );

    case 'bioinfm-ch3':
      return (
        <SvgShell caption="Log-log regression reads power-law exponent α directly off the straight slope">
          <DiagramBox x={30} y={34} w={270} h={104} title="Lotka law: f(n) = C / n^α" sub="log f(n) = log C − α log n" highlight />
          <DiagramBox x={340} y={34} w={270} h={104} title="Bradford scattering" sub="Core journal zones 1 + 2" />
        </SvgShell>
      );

    case 'bioinfm-ch4':
      return (
        <SvgShell caption="BM25 mechanics: saturation k₁ caps spam while b normalizes document length">
          <DiagramBox x={28} y={34} w={180} h={100} title="IDF rare weight" sub="Rewards specific terms" />
          <DiagramBox x={230} y={34} w={180} h={100} title="TF saturation (k₁)" sub="Diminishing returns" highlight />
          <DiagramBox x={432} y={34} w={180} h={100} title="Length norm (b)" sub="Fair across lengths" />
        </SvgShell>
      );

    case 'bioinfm-ch5':
      return (
        <SvgShell caption="Brandes BFS computes shortest-path bottlenecks (Betweenness) and reach (Closeness)">
          <DiagramBox x={28} y={34} w={180} h={100} title="Degree: deg(v)" sub="Direct collaborators" />
          <DiagramBox x={230} y={34} w={180} h={100} title="Betweenness C_B(v)" sub="∑ σ_st(v) / σ_st" highlight />
          <DiagramBox x={432} y={34} w={180} h={100} title="Closeness C_C(v)" sub="(N-1) / ∑ d(v,u)" />
        </SvgShell>
      );

    case 'bioinfm-ch6':
      return (
        <SvgShell caption="Bipartite matrix algebra: A·Aᵀ produces coupling; Aᵀ·A produces co-citation">
          <DiagramBox x={28} y={34} w={180} h={100} title="Coupling: A · Aᵀ" sub="Cold-start friendly" />
          <DiagramBox x={230} y={34} w={180} h={100} title="Co-citation: Aᵀ · A" sub="Classic pillar map" highlight />
          <DiagramBox x={432} y={34} w={180} h={100} title="VOS / modularity Q" sub="Resolution γ clusters" />
        </SvgShell>
      );

    case 'bioinfm-ch7':
      return (
        <SvgShell caption="Kleinberg automaton: upward jump pays γ·ln(n) cost; downward return costs zero">
          <DiagramBox x={40} y={34} w={220} h={100} title="Base state q₀ (rate λ₀)" sub="Normal stream" />
          <line x1={264} y1={65} x2={372} y2={65} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <text x={318} y={55} textAnchor="middle" fontSize="10" fill="var(--ink-secondary)">Cost γ ln(n)</text>
          <line x1={372} y1={105} x2={264} y2={105} stroke="var(--ink-muted)" strokeWidth={1.75} markerEnd="url(#vis-arrow-muted)" />
          <text x={318} y={121} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Free return (0)</text>
          <DiagramBox x={380} y={34} w={220} h={100} title="Burst state q₁ (rate s·λ₀)" sub="Active research front" highlight />
        </SvgShell>
      );

    default:
      return (
        <SvgShell caption="Multi-dimensional impact: cross-field normalization and Goodhart safeguard">
          <DiagramBox x={30} y={34} w={270} h={104} title="FWCI = Cᵢ / E[C | field, year]" sub="1.00 = global field average" highlight />
          <DiagramBox x={340} y={34} w={270} h={104} title="Beauty coefficient B" sub="Spots late-awakening papers" />
        </SvgShell>
      );
  }
}
