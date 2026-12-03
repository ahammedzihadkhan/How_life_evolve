import { DiagramBox, SvgShell } from '../ChapterVisualGraphics';

export function MolbioAnalogySvg({ chapterId }: { chapterId: string }) {
  switch (chapterId) {
    case 'molbio-ch1':
      return (
        <SvgShell caption="Animated parity cascade: water knocks -NH2 off C to fake U, triggering Pol backspace + BER/MMR scrubbers">
          {/* Background guide track */}
          <line x1={148} y1={84} x2={522} y2={84} stroke="var(--hairline-strong)" strokeWidth={2} strokeDasharray="5 4">
            <animate attributeName="stroke-dashoffset" from="18" to="0" dur="1.2s" repeatCount="indefinite" />
          </line>

          {/* Box 1: Thermal C -> U Lesion with popping -NH2 */}
          <rect x={16} y={24} width={140} height={120} rx={10} fill="var(--bg-card)" stroke="#dc2626" strokeWidth={1.3} />
          <text x={86} y={44} textAnchor="middle" fontSize="11.5" fontWeight="500" fill="var(--ink-primary)">
            1. Wet Bit-Flip
          </text>
          <text x={54} y={84} textAnchor="middle" fontSize="14" className="font-code" fontWeight="600" fill="var(--ink-primary)">
            G
          </text>
          <line x1={65} y1={79} x2={93} y2={79} stroke="var(--hairline-strong)" strokeWidth={1.5} strokeDasharray="3 2" />
          {/* Morphing C -> U */}
          <circle cx={108} cy={79} r={14} fill="rgba(220,38,38,0.12)" stroke="#dc2626" strokeWidth={1.3}>
            <animate attributeName="r" values="13;15;13" dur="2.2s" repeatCount="indefinite" />
          </circle>
          <text x={108} y={84} textAnchor="middle" fontSize="13" className="font-code" fontWeight="600" fill="#dc2626">
            C→U
          </text>
          {/* Floating detaching -NH2 amine */}
          <g>
            <text x={120} y={62} textAnchor="middle" fontSize="9.5" className="font-code" fill="#d97706">
              -NH₂
              <animate attributeName="y" values="66;48;48" dur="2.2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;0" dur="2.2s" repeatCount="indefinite" />
            </text>
          </g>
          <text x={86} y={128} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">
            Thermal C masks as U
          </text>

          {/* Box 2: 3'->5' Pol Hardware Proofreading */}
          <rect x={182} y={24} width={144} height={120} rx={10} fill="var(--bg-card)" stroke="var(--hairline-strong)" strokeWidth={1.2}>
            <animate attributeName="stroke" values="var(--hairline-strong);var(--accent);var(--hairline-strong)" dur="5s" keyTimes="0;0.35;0.6" repeatCount="indefinite" />
          </rect>
          <text x={254} y={44} textAnchor="middle" fontSize="11.5" fontWeight="500" fill="var(--ink-primary)">
            2. Pol Backspace
          </text>
          <rect x={198} y={58} width={112} height={38} rx={6} fill="var(--bg-raised)" />
          <text x={254} y={76} textAnchor="middle" fontSize="11" className="font-code" fill="var(--accent)">
            ← 3′→5′ Exo
            <animate attributeName="x" values="262;246;262" dur="1.8s" repeatCount="indefinite" />
          </text>
          <text x={254} y={90} textAnchor="middle" fontSize="9.5" fill="var(--ink-muted)">
            Stalls &amp; deletes misfit
          </text>
          <text x={254} y={128} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">
            10⁻⁵ → 10⁻⁷ error
          </text>

          {/* Box 3: BER / MMR Scrubber */}
          <rect x={352} y={24} width={144} height={120} rx={10} fill="var(--bg-card)" stroke="var(--hairline-strong)" strokeWidth={1.2}>
            <animate attributeName="stroke" values="var(--hairline-strong);var(--accent);var(--hairline-strong)" dur="5s" keyTimes="0;0.6;0.85" repeatCount="indefinite" />
          </rect>
          <text x={424} y={44} textAnchor="middle" fontSize="11.5" fontWeight="500" fill="var(--ink-primary)">
            3. BER / MMR
          </text>
          <rect x={368} y={58} width={112} height={38} rx={6} fill="var(--accent-soft)" />
          <text x={424} y={75} textAnchor="middle" fontSize="10.5" className="font-code" fill="var(--accent)">
            Flag U → Swap C
          </text>
          <circle cx={424} cy={78} r={22} fill="none" stroke="var(--accent)" strokeWidth={1.3} strokeDasharray="4 3">
            <animate attributeName="stroke-dashoffset" from="0" to="14" dur="1.5s" repeatCount="indefinite" />
          </circle>
          <text x={424} y={128} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">
            Removes U before S-phase
          </text>

          {/* Box 4: 10^-10 Verified Output */}
          <rect x={522} y={24} width={104} height={120} rx={10} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.6} />
          <text x={574} y={58} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--accent)">
            10⁻¹⁰ / bp
          </text>
          <text x={574} y={84} textAnchor="middle" fontSize="13" className="font-code" fontWeight="600" fill="var(--ink-primary)">
            G ≡ C
          </text>
          <text x={574} y={114} textAnchor="middle" fontSize="10" fill="var(--ink-secondary)">
            Checksum intact
          </text>

          {/* Traveling Parity Signal Packet */}
          <circle cx={156} cy={84} r={5} fill="var(--accent)">
            <animate attributeName="cx" values="156;182;326;352;496;522" dur="5s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;1;1;1;0" dur="5s" repeatCount="indefinite" />
          </circle>
        </SvgShell>
      );

    case 'molbio-ch2':
      return (
        <SvgShell caption="E. coli lac operon wired like a hardware AND gate: (!LacI) && (CAP-cAMP)">
          <DiagramBox x={26} y={24} w={168} h={52} title="Lactose Present" sub="LacI repressor detaches" highlight />
          <DiagramBox x={26} y={96} w={168} h={52} title="Glucose Absent" sub="High cAMP binds CAP" highlight />
          <line x1={198} y1={50} x2={278} y2={76} stroke="var(--accent)" strokeWidth={1.75} />
          <line x1={198} y1={122} x2={278} y2={92} stroke="var(--accent)" strokeWidth={1.75} />
          <rect x={280} y={56} width={110} height={58} rx={10} fill="var(--bg-card)" stroke="var(--accent)" strokeWidth={1.5} />
          <text x={335} y={89} textAnchor="middle" fontSize="13" fontWeight="500" fill="var(--ink-primary)">AND Gate</text>
          <line x1={394} y1={85} x2={444} y2={85} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={450} y={42} w={168} h={86} title="RNA Pol ON" sub="lacZ / lacY / lacA transcribed" highlight />
        </SvgShell>
      );

    case 'molbio-ch3':
      return (
        <SvgShell caption="Histone unzipping grants promoter read access; splicing compiles alternate exon builds">
          <DiagramBox x={20} y={40} w={165} h={92} title="Closed Heterochromatin" sub="Positive Lys+ grips DNA" />
          <line x1={189} y1={86} x2={224} y2={86} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <text x={206} y={76} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">HAT</text>
          <DiagramBox x={228} y={40} w={175} h={92} title="Open + Looped Enhancer" sub="TFIID & Mediator docked" />
          <line x1={407} y1={86} x2={442} y2={86} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={446} y={40} w={174} h={92} title="Spliced Isoforms" sub="Exons stitched, lariat dropped" highlight />
        </SvgShell>
      );

    case 'molbio-ch4':
      return (
        <SvgShell caption="One-way 5′→3′ printer head forces Okazaki loops while recombination merges parental haplotypes">
          <DiagramBox x={22} y={24} w={175} h={54} title="Leading Strand" sub="Continuous 5′→3′ stream" highlight />
          <DiagramBox x={22} y={96} w={175} h={54} title="Lagging Strand" sub="Back-stitched Okazaki chunks" />
          <line x1={202} y1={86} x2={236} y2={86} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={240} y={40} w={180} h={92} title="Holliday Crossover" sub="Maternal × Paternal git-merge" />
          <line x1={424} y1={86} x2={456} y2={86} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={460} y={40} w={160} h={92} title="RISC Firewall" sub="miRNA/siRNA mRNA filter" highlight />
        </SvgShell>
      );

    default:
      return (
        <SvgShell caption="Human 3.1 Gb disk usage: ~1.5% exon business logic alongside ~45% self-copying transposons">
          <rect x={28} y={36} width={584} height={44} rx={8} fill="var(--bg-card)" stroke="var(--hairline-strong)" />
          <rect x={28} y={36} width={18} height={44} rx={4} fill="var(--accent)" />
          <rect x={46} y={36} width={150} height={44} fill="var(--accent-soft)" />
          <rect x={196} y={36} width={262} height={44} fill="rgba(217,119,6,0.22)" />
          <rect x={458} y={36} width={154} height={44} rx={4} fill="var(--bg-raised)" />
          <text x={37} y={102} textAnchor="middle" fontSize="10" fill="var(--accent)" fontWeight="500">1.5% Exons</text>
          <text x={121} y={102} textAnchor="middle" fontSize="10" fill="var(--ink-secondary)">26% Introns</text>
          <text x={327} y={102} textAnchor="middle" fontSize="10" fill="var(--semantic-warn)" fontWeight="500">45% LINE / SINE / LTR Quines</text>
          <text x={535} y={102} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">27.5% Repeats</text>
          <text x={320} y={140} textAnchor="middle" fontSize="11" fill="var(--ink-secondary)">Ancient 2R whole-genome doublings also forked HOXA/B/C/D developmental arrays</text>
        </SvgShell>
      );
  }
}

export function MolbioMechanismSvg({ chapterId }: { chapterId: string }) {
  switch (chapterId) {
    case 'molbio-ch1':
      return (
        <SvgShell caption="Fork split animation: unrepaired G:U tricks one daughter cell into grabbing A, cementing T:A permanently">
          {/* Left parent lesion duplex */}
          <rect x={16} y={46} width={132} height={76} rx={10} fill="var(--bg-card)" stroke="#dc2626" strokeWidth={1.3} />
          <text x={82} y={70} textAnchor="middle" fontSize="13" className="font-code" fontWeight="600" fill="var(--ink-primary)">
            G <tspan fill="var(--ink-muted)">:</tspan> <tspan fill="#dc2626">U</tspan>
          </text>
          <text x={82} y={90} textAnchor="middle" fontSize="10" fill="#dc2626">
            Un-repaired lesion
          </text>
          <text x={82} y={108} textAnchor="middle" fontSize="9.5" fill="var(--ink-muted)">
            Splits at S-phase fork
          </text>

          {/* Fork paths with animated dashed flow */}
          <path d="M152,72 C178,72 192,46 226,46" fill="none" stroke="var(--accent)" strokeWidth={2} strokeDasharray="5 4" markerEnd="url(#vis-arrow)">
            <animate attributeName="stroke-dashoffset" from="18" to="0" dur="1.1s" repeatCount="indefinite" />
          </path>
          <path d="M152,96 C178,96 192,126 226,126" fill="none" stroke="#dc2626" strokeWidth={2} strokeDasharray="5 4" markerEnd="url(#vis-arrow-muted)">
            <animate attributeName="stroke-dashoffset" from="18" to="0" dur="1.1s" repeatCount="indefinite" />
          </path>

          {/* Moving Helicase wedge between fork */}
          <polygon points="164,84 178,76 178,92" fill="var(--accent)">
            <animateTransform attributeName="transform" type="translate" values="0,0;10,0;0,0" dur="2s" repeatCount="indefinite" />
          </polygon>

          {/* Top Branch: Wild-type Daughter 1 (G pairs with C) */}
          <rect x={232} y={18} width={180} height={58} rx={10} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.4} />
          <text x={322} y={40} textAnchor="middle" fontSize="11.5" fontWeight="500" fill="var(--ink-primary)">
            Daughter 1: Wild-Type
          </text>
          <text x={322} y={60} textAnchor="middle" fontSize="12.5" className="font-code" fontWeight="600" fill="var(--accent)">
            Template G + incoming C
          </text>
          {/* Floating base C snapping into Daughter 1 */}
          <circle cx={260} cy={46} r={5} fill="var(--accent)">
            <animate attributeName="cx" values="154;226" dur="2.2s" repeatCount="indefinite" />
            <animate attributeName="cy" values="72;46" dur="2.2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="2.2s" repeatCount="indefinite" />
          </circle>

          {/* Bottom Branch: Mispair Daughter 2 (U fools Pol -> A -> permanent T:A) */}
          <rect x={232} y={96} width={166} height={60} rx={10} fill="var(--bg-card)" stroke="#d97706" strokeWidth={1.3} />
          <text x={315} y={118} textAnchor="middle" fontSize="11.5" fontWeight="500" fill="var(--ink-primary)">
            Daughter 2 (Copy 1)
          </text>
          <text x={315} y={138} textAnchor="middle" fontSize="12" className="font-code" fill="#d97706">
            Fake U grabs A (U:A)
          </text>
          <circle cx={260} cy={126} r={5} fill="#dc2626">
            <animate attributeName="cx" values="154;226" dur="2.2s" repeatCount="indefinite" />
            <animate attributeName="cy" values="96;126" dur="2.2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="2.2s" repeatCount="indefinite" />
          </circle>

          {/* Copy 2 lock-in arrow */}
          <line x1={402} y1={126} x2={446} y2={126} stroke="#dc2626" strokeWidth={2} strokeDasharray="5 4" markerEnd="url(#vis-arrow-muted)">
            <animate attributeName="stroke-dashoffset" from="18" to="0" dur="1.1s" repeatCount="indefinite" />
          </line>
          <rect x={452} y={96} width={174} height={60} rx={10} fill="rgba(220,38,38,0.10)" stroke="#dc2626" strokeWidth={1.5}>
            <animate attributeName="stroke-opacity" values="0.5;1;0.5" dur="2s" repeatCount="indefinite" />
          </rect>
          <text x={539} y={118} textAnchor="middle" fontSize="11.5" fontWeight="500" fill="#dc2626">
            Permanent T : A Mutant
          </text>
          <text x={539} y={138} textAnchor="middle" fontSize="10.5" fill="var(--ink-secondary)">
            Locked G:C → A:T bit flip
          </text>
        </SvgShell>
      );

    case 'molbio-ch2':
      return (
        <SvgShell caption="trp leader mRNA switches between read-through antiterminator (2:3) and abortive terminator hairpin (3:4)">
          <DiagramBox x={24} y={22} w={278} h={58} title="Low Tryptophan (Stalled Ribosome at Trp)" sub="Region 1 occluded -> 2 pairs with 3 (Antiterminator)" highlight />
          <DiagramBox x={24} y={96} w={278} h={58} title="High Tryptophan (Fast Ribosome)" sub="Covers Region 2 -> 3 pairs with 4 + Poly-U Halt" />
          <line x1={308} y1={51} x2={370} y2={51} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <line x1={308} y1={125} x2={370} y2={125} stroke="var(--semantic-neg)" strokeWidth={1.75} />
          <DiagramBox x={378} y={22} w={236} h={58} title="Full trpEDCBA Transcription" sub="~700x net induction with !TrpR" highlight />
          <DiagramBox x={378} y={96} w={236} h={58} title="140-nt Truncated Abort" sub="RNAP dissociates early" />
        </SvgShell>
      );

    case 'molbio-ch3':
      return (
        <SvgShell caption="Two transesterification steps excise the branched intron lariat and fuse Exon 1 to Exon 2">
          <DiagramBox x={22} y={40} w={155} h={84} title="Pre-mRNA Signals" sub="5′ GU — Branch A — 3′ AG" />
          <line x1={182} y1={82} x2={216} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <text x={199} y={71} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Step 1</text>
          <DiagramBox x={222} y={40} w={175} h={84} title="2′-OH Lariat Attack" sub="Branch A cleaves 5′ GU site" />
          <line x1={402} y1={82} x2={436} y2={82} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <text x={419} y={71} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Step 2</text>
          <DiagramBox x={442} y={40} w={176} h={84} title="Fused Mature Exons" sub="Lariat excised & degraded" highlight />
        </SvgShell>
      );

    case 'molbio-ch4':
      return (
        <SvgShell caption="Double-strand break invasion (RecBCD / Spo11) resolves crossovers between homologs">
          <rect x={30} y={28} width={220} height={42} rx={8} fill="var(--bg-card)" stroke="var(--accent)" />
          <text x={140} y={53} textAnchor="middle" fontSize="11" className="font-code" fill="var(--accent)">Maternal: A — B — C</text>
          <rect x={30} y={100} width={220} height={42} rx={8} fill="var(--bg-card)" stroke="var(--semantic-warn)" />
          <text x={140} y={125} textAnchor="middle" fontSize="11" className="font-code" fill="var(--semantic-warn)">Paternal: a — b — c</text>
          <line x1={260} y1={52} x2={345} y2={116} stroke="var(--accent)" strokeWidth={2} />
          <line x1={260} y1={116} x2={345} y2={52} stroke="var(--semantic-warn)" strokeWidth={2} />
          <DiagramBox x={360} y={24} w={252} h={52} title="Recombinant 1: A — B — c" sub="Linkage broken across crossover" highlight />
          <DiagramBox x={360} y={96} w={252} h={52} title="Recombinant 2: a — b — C" sub="Fresh allele combination" />
        </SvgShell>
      );

    default:
      return (
        <SvgShell caption="Four evolutionary duplication routes (Saitou Ch. 5): Tandem, 2R Whole-Genome, DNA-TE, and Retrocopy">
          <DiagramBox x={22} y={24} w={284} h={56} title="Tandem Unequal Crossing-Over" sub="Keeps introns · neighboring cis clusters" />
          <DiagramBox x={334} y={24} w={284} h={56} title="2R Whole-Genome Doubling" sub="Quadruples full HOX regulatory architecture" highlight />
          <DiagramBox x={22} y={98} w={284} h={56} title="mRNA Retrotransposition" sub="Intronless copy + remnant 3′ poly(A) tract" />
          <DiagramBox x={334} y={98} w={284} h={56} title="Copy-Number Variation (CNV)" sub="Structural polymorphism tuning gene dosage" />
        </SvgShell>
      );
  }
}
