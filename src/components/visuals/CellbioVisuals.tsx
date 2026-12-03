import { DiagramBox, SvgShell } from '../ChapterVisualGraphics';

export function CellbioAnalogySvg({ chapterId }: { chapterId: string }) {
  switch (chapterId) {
    case 'cell-ch1':
      return (
        <SvgShell caption="Selection optimizer gradient vanishes below 1/(2Ne) quantization floor—creating Lynch’s Drift Barrier">
          <DiagramBox x={22} y={36} w={175} h={92} title="Strong Initial Fitness" sub="|Delta_s| >> 1/2Ne -> Refines" highlight />
          <line x1={201} y1={82} x2={236} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={240} y={36} w={176} h={92} title="Noise Floor Barrier" sub="|Delta_s| <= 1/(2Ne) blind spot" />
          <line x1={420} y1={82} x2={455} y2={82} stroke="var(--semantic-warn)" strokeWidth={1.75} markerEnd="url(#vis-arrow-muted)" />
          <DiagramBox x={459} y={36} w={159} h={92} title="Deleterious Push" sub="Stalls near 10^-9 vs 10^-10" />
        </SvgShell>
      );

    case 'cell-ch2':
      return (
        <SvgShell caption="Redundant duplicated services lose orthogonal tissue motifs neutrally—forcing irreversible DDC co-dependence">
          <DiagramBox x={24} y={34} w={162} h={96} title="Ancestral Locus" sub="Covers Brain · Gut · Muscle" />
          <line x1={190} y1={82} x2={228} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={232} y={20} w={174} h={54} title="Copy A [ - · Gut · Mus]" sub="Lost Brain neutrally" />
          <DiagramBox x={232} y={96} w={174} h={54} title="Copy B [Brain · - · Mus]" sub="Lost Gut neutrally" />
          <line x1={410} y1={47} x2={450} y2={74} stroke="var(--accent)" strokeWidth={1.75} />
          <line x1={410} y1={123} x2={450} y2={92} stroke="var(--accent)" strokeWidth={1.75} />
          <DiagramBox x={454} y={34} w={164} h={96} title="DDC Essential Pair" sub="Both locked in forever" highlight />
        </SvgShell>
      );

    case 'cell-ch3':
      return (
        <SvgShell caption="Microservice energy bill: Translation CPU compute swamps cold chromosomal DNA storage >10x">
          <DiagramBox x={22} y={36} w={175} h={94} title="DNA Disk Copy (Cr)" sub="~101 ATP / bp once per divide" />
          <DiagramBox x={228} y={36} w={180} h={94} title="mRNA Cache (Ct)" sub="~25 ATP/nt × turnover count" />
          <DiagramBox x={436} y={36} w={182} h={94} title="Protein Loops (Cp)" sub="Dominates >75% total budget" highlight />
        </SvgShell>
      );

    case 'cell-ch4':
      return (
        <SvgShell caption="Marginal protein folding cliff meets irreversible GTP-powered 2-factor proofreading">
          <DiagramBox x={24} y={36} w={182} h={92} title="Marginal Stability Edge" sub="Delta G ≈ -7 kcal/mol equilibrium" />
          <line x1={210} y1={82} x2={244} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={248} y={36} w={172} h={92} title="GTP Reset Delay" sub="Hopfield kinetic gate" highlight />
          <line x1={424} y1={82} x2={458} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={462} y={36} w={156} h={92} title="f0^2 Accuracy Gain" sub="100x -> 10,000x fidelity" />
        </SvgShell>
      );

    default:
      return (
        <SvgShell caption="Non-recombining clonal repos click forward via Muller’s Ratchet unless rescued by recombination">
          <DiagramBox x={24} y={36} w={180} h={92} title="Clean Organelle Pool" sub="n_0 = Ne·exp(-U/s) intact" />
          <line x1={208} y1={82} x2={244} y2={82} stroke="var(--semantic-neg)" strokeWidth={1.75} markerEnd="url(#vis-arrow-muted)" />
          <DiagramBox x={248} y={36} w={172} h={92} title="n_0 Drift Extinction" sub="Irreversible load ratchet click" />
          <line x1={424} y1={82} x2={458} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={462} y={36} w={156} h={92} title="Nuclear Transfer" sub="Sex restores clean haplotypes" highlight />
        </SvgShell>
      );
  }
}

export function CellbioMechanismSvg({ chapterId }: { chapterId: string }) {
  switch (chapterId) {
    case 'cell-ch1':
      return (
        <SvgShell caption="Interspecies drift-barrier trend: higher effective population size drives mutation rate mu downward cleanly">
          <rect x={44} y={20} width={552} height={130} rx={8} fill="var(--bg-card)" stroke="var(--hairline-strong)" />
          <line x1={88} y1={36} x2={548} y2={122} stroke="var(--accent)" strokeWidth={2.5} />
          <circle cx={115} cy={42} r={5} fill="var(--semantic-neg)" />
          <text x={125} y={38} fontSize="10" fill="var(--ink-primary)">Homo sapiens (Ne ~ 10^4 · mu ~ 10^-8)</text>
          <circle cx={320} cy={80} r={5} fill="var(--semantic-warn)" />
          <text x={332} y={76} fontSize="10" fill="var(--ink-primary)">Drosophila (Ne ~ 10^6)</text>
          <circle cx={520} cy={117} r={5} fill="var(--accent)" />
          <text x={450} y={134} textAnchor="middle" fontSize="10" fill="var(--accent)" fontWeight="500">E. coli (Ne ~ 10^8 · mu ~ 10^-10)</text>
        </SvgShell>
      );

    case 'cell-ch2':
      return (
        <SvgShell caption="Force-Lynch Duplication Outcome Tree: Nonfunctional vs DDC Subfunctional vs Rare Neofunctional">
          <DiagramBox x={24} y={56} w={155} h={64} title="Fresh Duplicate" sub="A = B (redundant)" highlight />
          <line x1={184} y1={72} x2={252} y2={36} stroke="var(--ink-muted)" strokeWidth={1.5} markerEnd="url(#vis-arrow-muted)" />
          <line x1={184} y1={88} x2={252} y2={88} stroke="var(--accent)" strokeWidth={2} markerEnd="url(#vis-arrow)" />
          <line x1={184} y1={104} x2={252} y2={140} stroke="var(--semantic-warn)" strokeWidth={1.5} markerEnd="url(#vis-arrow-muted)" />
          <DiagramBox x={260} y={12} w={352} h={44} title="Pseudogene (~50%+) — Coding knockout silences 1 copy" />
          <DiagramBox x={260} y={64} w={352} h={46} title="DDC Subfunctionalization — Orthogonal enhancer losses lock both" highlight />
          <DiagramBox x={260} y={118} w={352} h={44} title="Neofunctionalization (Rare) — Gain-of-function active site" />
        </SvgShell>
      );

    case 'cell-ch3':
      return (
        <SvgShell caption="Why small high-Ne microbes purge introns fiercely while bloated human genes remain drift-neutral">
          <DiagramBox x={24} y={32} w={274} h={104} title="Microbe: s_c = DeltaC / 2.5e10 ATP" sub="s_c = 10^-6 >> Drift Barrier 10^-8 (Purged)" highlight />
          <DiagramBox x={342} y={32} w={274} h={104} title="Mammal: s_c = DeltaC / 1.0e15 ATP" sub="s_c = 10^-8 << Drift Barrier 10^-4 (Drifts)" />
        </SvgShell>
      );

    case 'cell-ch4':
      return (
        <SvgShell caption="Two-stage Hopfield kinetic scheme breaks single-step equilibrium limits via GTP irreversible branch">
          <DiagramBox x={20} y={40} w={150} h={84} title="E + tRNA Bind" sub="Initial koff rejects 99%" />
          <line x1={174} y1={82} x2={212} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <text x={193} y={71} textAnchor="middle" fontSize="10" fill="var(--semantic-warn)">GTP</text>
          <DiagramBox x={216} y={40} w={175} h={84} title="EF-Tu Reset Gate" sub="2nd dissociation chance" highlight />
          <line x1={395} y1={82} x2={434} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={438} y={40} w={178} h={84} title="Peptide Bond" sub="Error drops f0 -> f0^2 (~10^-4)" />
        </SvgShell>
      );

    default:
      return (
        <SvgShell caption="Mitochondrial cristae multiply ATP membrane capacity ~1,500x while clonal mtDNA shrinks">
          <DiagramBox x={24} y={36} w={180} h={92} title="Prokaryote Surface" sub="ATP limited by outer area" />
          <line x1={208} y1={82} x2={244} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={248} y={36} w={175} h={92} title="Endosymbiosis Event" sub="Mitochondrial cristae + high ATP" highlight />
          <line x1={427} y1={82} x2={462} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={466} y={36} w={152} h={92} title="mtDNA → Nucleus" sub="Escape Muller ratchet" />
        </SvgShell>
      );
  }
}
