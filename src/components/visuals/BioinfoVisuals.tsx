import { DiagramBox, SvgShell } from '../ChapterVisualGraphics';

export function BioinfoAnalogySvg({ chapterId }: { chapterId: string }) {
  switch (chapterId) {
    case 'bioinfo-ch1':
      return (
        <SvgShell caption="Vault master book (DNA) → Disposable copy (mRNA) → Chef assembly (Protein)">
          <DiagramBox x={22} y={40} w={155} h={88} title="Locked vault book" sub="DNA (permanent)" />
          <line x1={180} y1={84} x2={228} y2={84} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <text x={204} y={73} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Copy</text>
          <DiagramBox x={238} y={40} w={155} h={88} title="Recipe photocopy" sub="mRNA (T → U)" />
          <line x1={396} y1={84} x2={444} y2={84} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <text x={420} y={73} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">3-nt</text>
          <DiagramBox x={454} y={40} w={164} h={88} title="Chef &amp; dish" sub="Ribosome → protein" highlight />
        </SvgShell>
      );

    case 'bioinfo-ch2':
      return (
        <SvgShell caption="Two-lane highway: forward strand (5′→3′) vs reverse complement lane">
          <DiagramBox x={24} y={24} w={250} h={52} title="FASTA: plain letter" sub=">Header + sequence" />
          <DiagramBox x={24} y={96} w={250} h={54} title="FASTQ: quality stamped" sub="@ID + seq + Phred scores" highlight />
          <rect x={315} y={24} width={298} height={126} rx={8} fill="var(--bg-card)" stroke="var(--hairline-strong)" />
          <text x={464} y={48} textAnchor="middle" fontSize="11" fontWeight="500" fill="var(--ink-primary)">Two-lane DNA highway</text>
          <line x1={340} y1={78} x2={585} y2={78} stroke="var(--accent)" strokeWidth={2} markerEnd="url(#vis-arrow)" />
          <text x={464} y={70} textAnchor="middle" fontSize="10" className="font-code" fill="var(--ink-primary)">5&apos; — A T G C — 3&apos;</text>
          <line x1={585} y1={115} x2={340} y2={115} stroke="var(--ink-muted)" strokeWidth={2} markerEnd="url(#vis-arrow-muted)" />
          <text x={464} y={134} textAnchor="middle" fontSize="10" className="font-code" fill="var(--ink-secondary)">3&apos; — T A C G — 5&apos; (RevComp)</text>
        </SvgShell>
      );

    case 'bioinfo-ch3':
      return (
        <SvgShell caption="Plagiarism grid: matching regions align diagonally; edits shift or flip lines">
          {[
            { title: 'Exact match', x: 25, type: 'diag' },
            { title: 'Indel shift', x: 180, type: 'indel' },
            { title: 'Inversion flip', x: 335, type: 'inv' },
            { title: 'Repeats', x: 490, type: 'rep' },
          ].map((item) => (
            <g key={item.title}>
              <rect x={item.x} y={22} width={125} height={116} rx={8} fill="var(--bg-card)" stroke="var(--hairline-strong)" />
              {item.type === 'diag' && (
                <line x1={item.x + 16} y1={38} x2={item.x + 108} y2={124} stroke="var(--accent)" strokeWidth={2.5} />
              )}
              {item.type === 'indel' && (
                <>
                  <line x1={item.x + 16} y1={38} x2={item.x + 56} y2={76} stroke="var(--accent)" strokeWidth={2.5} />
                  <line x1={item.x + 74} y1={76} x2={item.x + 112} y2={116} stroke="var(--semantic-warn)" strokeWidth={2.5} />
                </>
              )}
              {item.type === 'inv' && (
                <>
                  <line x1={item.x + 16} y1={38} x2={item.x + 42} y2={64} stroke="var(--accent)" strokeWidth={2.5} />
                  <line x1={item.x + 84} y1={64} x2={item.x + 42} y2={104} stroke="var(--semantic-neg)" strokeWidth={2.5} />
                  <line x1={item.x + 84} y1={104} x2={item.x + 108} y2={126} stroke="var(--accent)" strokeWidth={2.5} />
                </>
              )}
              {item.type === 'rep' && (
                <>
                  <line x1={item.x + 16} y1={36} x2={item.x + 106} y2={124} stroke="var(--accent)" strokeWidth={2.5} />
                  <line x1={item.x + 46} y1={36} x2={item.x + 106} y2={96} stroke="var(--ink-muted)" strokeWidth={2} />
                  <line x1={item.x + 16} y1={66} x2={item.x + 76} y2={124} stroke="var(--ink-muted)" strokeWidth={2} />
                </>
              )}
              <text x={item.x + 62} y={156} textAnchor="middle" fontSize="11" fontWeight="500" fill="var(--ink-secondary)">
                {item.title}
              </text>
            </g>
          ))}
        </SvgShell>
      );

    case 'bioinfo-ch4':
      return (
        <SvgShell caption="City grid toll map: keep the best score reaching each intersection">
          <rect x={30} y={24} width={220} height={126} rx={8} fill="var(--bg-card)" stroke="var(--hairline-strong)" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const onPath = (r === 0 && c === 0) || (r === 1 && c === 1) || (r === 2 && c === 2) || (r === 2 && c === 3);
              return (
                <rect
                  key={`${r}-${c}`}
                  x={52 + c * 44}
                  y={38 + r * 34}
                  width={38}
                  height={28}
                  rx={4}
                  fill={onPath ? 'var(--accent)' : 'var(--bg-raised)'}
                  stroke="var(--hairline)"
                />
              );
            })
          )}
          <text x={140} y={163} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Optimal traceback route</text>
          <DiagramBox x={285} y={28} w={325} h={34} title="↖ Diagonal: match or mismatch score" highlight />
          <DiagramBox x={285} y={70} w={325} h={34} title="↑ or ← Straight: gap penalty (-d)" />
          <DiagramBox x={285} y={112} w={325} h={34} title="Store best corner score → O(M·N)" />
        </SvgShell>
      );

    case 'bioinfo-ch5':
      return (
        <SvgShell caption="Two novels sharing one matching poem: clamping at zero prevents noise from burying matches">
          <rect x={28} y={32} width={584} height={110} rx={8} fill="var(--bg-card)" stroke="var(--hairline-strong)" />
          <line x1={48} y1={115} x2={592} y2={115} stroke="var(--ink-muted)" strokeDasharray="4 4" strokeWidth={1.2} />
          <text x={55} y={132} fontSize="10" fill="var(--ink-muted)">Zero floor (H ≥ 0)</text>
          <polyline
            fill="var(--accent-soft)"
            stroke="var(--accent)"
            strokeWidth={2.5}
            points="52,115 130,115 180,115 240,78 290,48 345,42 395,68 440,115 585,115"
          />
          <circle cx={345} cy={42} r={5} fill="var(--semantic-warn)" />
          <text x={345} y={24} textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--ink-primary)">
            Conserved island peak (traceback start)
          </text>
        </SvgShell>
      );

    case 'bioinfo-ch6':
      return (
        <SvgShell caption="Book index strategy: match 3-letter seeds first, then extend only promising hits">
          <DiagramBox x={22} y={44} w={136} h={82} title="1. Index seeds" sub="3-mer hash hits" />
          <line x1={162} y1={85} x2={205} y2={85} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={214} y={44} w={175} h={82} title="2. Two-way extend" sub="Ungapped HSP match" highlight />
          <line x1={393} y1={85} x2={436} y2={85} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={445} y={44} w={172} h={82} title="3. E-value filter" sub="Chance < 1e-5" />
        </SvgShell>
      );

    case 'bioinfo-ch7':
      return (
        <SvgShell caption="Manuscript copying tree: shared mutations identify closest sister branches">
          <line x1={80} y1={88} x2={200} y2={88} stroke="var(--ink-muted)" strokeWidth={2.2} />
          <line x1={200} y1={46} x2={200} y2={132} stroke="var(--ink-muted)" strokeWidth={2.2} />
          <line x1={200} y1={46} x2={340} y2={46} stroke="var(--accent)" strokeWidth={2.2} />
          <line x1={200} y1={132} x2={460} y2={132} stroke="var(--semantic-warn)" strokeWidth={2.2} />
          <line x1={340} y1={28} x2={340} y2={68} stroke="var(--accent)" strokeWidth={2.2} />
          <line x1={340} y1={28} x2={460} y2={28} stroke="var(--accent)" strokeWidth={2.2} />
          <line x1={340} y1={68} x2={460} y2={68} stroke="var(--accent)" strokeWidth={2.2} />
          <text x={474} y={32} fontSize="11" fontWeight="500" fill="var(--ink-primary)">Human (0.03)</text>
          <text x={474} y={72} fontSize="11" fontWeight="500" fill="var(--ink-primary)">Chimp (0.03)</text>
          <text x={474} y={136} fontSize="11" fontWeight="500" fill="var(--ink-secondary)">Mouse (fast rate)</text>
        </SvgShell>
      );

    case 'bioinfo-ch8':
      return (
        <SvgShell caption="Shredded newspaper puzzle: placing k-mers on edges enables an O(E) Eulerian tour">
          <DiagramBox x={24} y={48} w={135} h={72} title="Shredded reads" sub="ATGGA, TGGAT" />
          <line x1={164} y1={84} x2={212} y2={84} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <circle cx={275} cy={84} r={24} fill="var(--bg-card)" stroke="var(--accent)" strokeWidth={1.75} />
          <text x={275} y={88} textAnchor="middle" fontSize="11" className="font-code" fill="var(--ink-primary)">ATG</text>
          <line x1={302} y1={84} x2={365} y2={84} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <text x={334} y={73} textAnchor="middle" fontSize="10" className="font-code" fill="var(--accent-ink)">ATGG</text>
          <circle cx={395} cy={84} r={24} fill="var(--bg-card)" stroke="var(--accent)" strokeWidth={1.75} />
          <text x={395} y={88} textAnchor="middle" fontSize="11" className="font-code" fill="var(--ink-primary)">TGG</text>
          <line x1={422} y1={84} x2={472} y2={84} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={480} y={48} w={138} h={72} title="Assembled contig" sub="O(E) Eulerian walk" highlight />
        </SvgShell>
      );

    case 'bioinfo-ch9':
      return (
        <SvgShell caption="Windowless room: infer hidden weather states (Exon vs Intron) from observed clues (bases)">
          <DiagramBox x={40} y={24} w={230} h={46} title="Hidden states (Exon / Intron)" highlight />
          <DiagramBox x={370} y={24} w={230} h={46} title="Observed bases (A, T, G, C)" />
          <line x1={275} y1={47} x2={360} y2={47} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <text x={317} y={38} textAnchor="middle" fontSize="10" fill="var(--ink-muted)">Emits</text>
          <DiagramBox x={90} y={96} w={460} h={52} title="Viterbi decoder traces most probable hidden path" sub="Balances sticky transitions and GC emission bias" />
        </SvgShell>
      );

    default:
      return (
        <SvgShell caption="Hydrophobic bead core packing + RNA-Seq Volcano expression plot">
          <rect x={28} y={24} width={270} height={126} rx={8} fill="var(--bg-card)" stroke="var(--hairline-strong)" />
          <text x={163} y={45} textAnchor="middle" fontSize="11" fontWeight="500" fill="var(--ink-primary)">2D hydrophobic core</text>
          <circle cx={145} cy={92} r={13} fill="var(--accent)" />
          <circle cx={180} cy={92} r={13} fill="var(--accent)" />
          <circle cx={114} cy={92} r={10} fill="var(--bg-raised)" stroke="var(--ink-muted)" />
          <circle cx={210} cy={92} r={10} fill="var(--bg-raised)" stroke="var(--ink-muted)" />
          <line x1={145} y1={92} x2={180} y2={92} stroke="var(--semantic-warn)" strokeDasharray="3 2" strokeWidth={2} />
          <rect x={338} y={24} width={274} height={126} rx={8} fill="var(--bg-card)" stroke="var(--hairline-strong)" />
          <text x={475} y={45} textAnchor="middle" fontSize="11" fontWeight="500" fill="var(--ink-primary)">RNA-Seq volcano plot</text>
          <line x1={360} y1={130} x2={590} y2={130} stroke="var(--hairline-strong)" strokeWidth={1.5} />
          <line x1={475} y1={56} x2={475} y2={130} stroke="var(--hairline-strong)" strokeDasharray="3 3" />
          <circle cx={555} cy={68} r={5.5} fill="var(--semantic-neg)" />
          <circle cx={395} cy={72} r={5.5} fill="var(--accent)" />
          <circle cx={472} cy={115} r={4.5} fill="var(--ink-muted)" />
        </SvgShell>
      );
  }
}

export function BioinfoMechanismSvg({ chapterId }: { chapterId: string }) {
  switch (chapterId) {
    case 'bioinfo-ch1':
      return (
        <SvgShell caption="Triplet codon blueprint: 4³ = 64 codons encode 20 amino acids + 3 stop signals">
          <DiagramBox x={24} y={34} w={165} h={98} title="4 bases (2 bits)" sub="A=T (2H) · G≡C (3H)" />
          <line x1={194} y1={83} x2={236} y2={83} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={245} y={34} w={165} h={98} title="3-letter frame" sub="64 codons (degeneracy)" highlight />
          <line x1={415} y1={83} x2={456} y2={83} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={465} y={34} w={150} h={98} title="Mutation effect" sub="Silent / Missense / Stop" />
        </SvgShell>
      );

    case 'bioinfo-ch2':
      return (
        <SvgShell caption="Phred error scaling: each +10 Q step reduces error probability 10×">
          {[
            { q: 'Q10', err: '10%', x: 40, h: 35, highlight: false },
            { q: 'Q20', err: '1%', x: 185, h: 65, highlight: false },
            { q: 'Q30', err: '0.1%', x: 330, h: 95, highlight: true },
            { q: 'Q40', err: '0.01%', x: 475, h: 120, highlight: true },
          ].map((b) => (
            <g key={b.q}>
              <rect
                x={b.x}
                y={145 - b.h}
                width={115}
                height={b.h}
                rx={6}
                fill={b.highlight ? 'var(--accent)' : 'var(--ink-muted)'}
                fillOpacity={b.highlight ? 0.85 : 0.3}
              />
              <text x={b.x + 57} y={138 - b.h} textAnchor="middle" fontSize="11" fontWeight="500" fill="var(--ink-primary)">
                {b.q} ({b.err})
              </text>
            </g>
          ))}
        </SvgShell>
      );

    case 'bioinfo-ch3':
      return (
        <SvgShell caption="Window filtering suppresses 25% random single-base background hits">
          <DiagramBox x={30} y={36} w={175} h={96} title="1×1 dot matrix" sub="25% random noise" />
          <line x1={212} y1={84} x2={258} y2={84} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={268} y={36} w={175} h={96} title="Window W, match ≥ T" sub="(1/4)^W filter" highlight />
          <line x1={450} y1={84} x2={494} y2={84} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={502} y={36} w={114} h={96} title="Clean signal" sub="O(M·N·W)" />
        </SvgShell>
      );

    case 'bioinfo-ch4':
      return (
        <SvgShell caption="Needleman-Wunsch stencil: every DP cell F(i,j) takes max of 3 neighbors">
          <DiagramBox x={150} y={24} w={130} h={54} title="F(i-1, j-1) + s" />
          <DiagramBox x={355} y={24} w={130} h={54} title="F(i-1, j) + gap" />
          <DiagramBox x={150} y={102} w={130} h={54} title="F(i, j-1) + gap" />
          <DiagramBox x={355} y={102} w={130} h={54} title="max → F(i, j)" highlight />
          <line x1={282} y1={68} x2={352} y2={108} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <line x1={420} y1={80} x2={420} y2={98} stroke="var(--ink-muted)" strokeWidth={1.75} markerEnd="url(#vis-arrow-muted)" />
          <line x1={284} y1={129} x2={350} y2={129} stroke="var(--ink-muted)" strokeWidth={1.75} markerEnd="url(#vis-arrow-muted)" />
        </SvgShell>
      );

    case 'bioinfo-ch5':
      return (
        <SvgShell caption="Smith-Waterman local rules pair a zero floor with BLOSUM62 biochemical log-odds">
          <DiagramBox x={30} y={32} w={270} h={108} title="Smith-Waterman (local)" sub="Init = 0 · max(0, ...) · Peak → 0" highlight />
          <DiagramBox x={340} y={32} w={270} h={108} title="BLOSUM62 log-odds" sub="2·log₂(p_ab / q_a q_b) · W=+11" />
        </SvgShell>
      );

    case 'bioinfo-ch6':
      return (
        <SvgShell caption="Karlin-Altschul E-value scales linearly with database length m·n">
          <DiagramBox x={30} y={34} w={175} h={98} title="k-mer dictionary" sub="O(1) hash lookup" />
          <line x1={210} y1={83} x2={252} y2={83} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={260} y={34} w={175} h={98} title="X-dropoff extend" sub="Halt if drop > X" highlight />
          <line x1={440} y1={83} x2={482} y2={83} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={490} y={34} w={125} h={98} title="E = K·m·n·e^(-λS)" sub="Smaller = stronger" />
        </SvgShell>
      );

    case 'bioinfo-ch7':
      return (
        <SvgShell caption="UPGMA clock vs Neighbor-Joining additive Q-matrix">
          <DiagramBox x={28} y={32} w={175} h={104} title="Jukes-Cantor d_JC" sub="Fixes back-mutations" />
          <DiagramBox x={232} y={32} w={180} h={104} title="UPGMA (clock)" sub="Equal leaf heights" />
          <DiagramBox x={440} y={32} w={175} h={104} title="Neighbor-Joining" sub="Q(i,j) rate-robust" highlight />
        </SvgShell>
      );

    case 'bioinfo-ch8':
      return (
        <SvgShell caption="Increasing k above repeat length splits crossroads into a single linear path">
          <DiagramBox x={30} y={34} w={265} h={104} title="Small k < repeat length" sub="Deg > 1 hub → ambiguous contigs" />
          <line x1={302} y1={86} x2={342} y2={86} stroke="var(--accent)" strokeWidth={1.75} markerEnd="url(#vis-arrow)" />
          <DiagramBox x={350} y={34} w={260} h={104} title="Larger k > repeat length" sub="In = Out = 1 → single Eulerian path" highlight />
        </SvgShell>
      );

    case 'bioinfo-ch9':
      return (
        <SvgShell caption="Log-space Viterbi DP prevents probability underflow across long DNA strings">
          <DiagramBox x={26} y={36} w={175} h={98} title="Transition A" sub="Sticky self-loops" />
          <DiagramBox x={232} y={36} w={175} h={98} title="Emission E" sub="GC bias in exons" />
          <DiagramBox x={438} y={36} w={175} h={98} title="Log-sum Viterbi" sub="Best state path" highlight />
        </SvgShell>
      );

    default:
      return (
        <SvgShell caption="Residue contact maps + Benjamini-Hochberg FDR control across 20,000 genes">
          <DiagramBox x={28} y={36} w={272} h={98} title="Residue contact map (N×N)" sub="α-helix near diag · β-sheet off-diag" highlight />
          <DiagramBox x={340} y={36} w={272} h={98} title="RNA-Seq FDR cutoff (p_adj)" sub="Up (+log2FC) vs Down (-log2FC)" />
        </SvgShell>
      );
  }
}
