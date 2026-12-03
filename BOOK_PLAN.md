# Interactive Graphical Textbook Plan (CS-First Multi-Volume Edition)

Grounded in the six foundational texts in `books/` plus the preserved Scientometrics/Bioinformetrics volume, redesigned using the **Botanical Monograph** visual reading system.

## Primary Source Library (`books/`)
1. **Jones & Pevzner (2004)** — *An Introduction to Bioinformatics Algorithms* (MIT Press, 455 pp.)
2. **Michael S. Waterman (1995/2024)** — *Introduction to Computational Biology: Maps, Sequences, and Genomes* (CRC Press)
3. **Haubold & Wiehe (2006)** — *Introduction to Computational Biology: An Evolutionary Approach* (Birkhäuser, 343 pp.)
4. **Robert F. Weaver (2012)** — *Molecular Biology (5th Ed.)* (McGraw-Hill, 915 pp.)
5. **Naruya Saitou, Ed. (2017)** — *Evolution of the Human Genome I: The Genome and Genes* (Springer Japan)
6. **Michael R. Lynch (2024)** — *Evolutionary Cell Biology: The Origins of Cellular Architecture* (Oxford Univ. Press, 705 pp.)

## Volume Architecture (Biology First: V1–V3 · CS Algorithms: V4 · Paper Metrics: V5 · 33 Chapters · 33 Live Labs · 66 SVGs)

### Volume 1 · Molecular & DNA Basics (`molbio`, 5 Chapters — Biology Foundation)
1. **Molecular Hardware, Mutation Chemistry & DNA Repair** *(Weaver Ch. 2, 3, 20; Lynch Ch. 4)* -> `MutationRepairLab`
2. **Bacterial Operons & Boolean Regulatory Circuits** *(Weaver Ch. 7, 9)* -> `OperonLogicLab`
3. **Chromatin Packing, Enhancer Looping & Alternative Splicing** *(Weaver Ch. 10–15)* -> `ChromatinSplicingLab`
4. **Replication Forks, Recombination & RNAi Silencing** *(Weaver Ch. 16, 21–22; Saitou Ch. 6)* -> `ReplicationRecombLab`
5. **Transposons, Duplicated Clusters (`HOXA`) & Genome Layout** *(Weaver Ch. 23; Saitou Ch. 2, 4, 5, 7)* -> `GenomeArchitectureLab`

### Volume 2 · Evolution & Population Genetics (`evolution`, 5 Chapters — Biology Foundation)
1. **Wright-Fisher Sampling: Drift, Selection & Fixation** *(Haubold & Wiehe Ch. 10; Lynch Ch. 4–5)* -> `WrightFisherLab`
2. **Kingman’s Coalescent: Backward Gene Genealogies** *(Haubold & Wiehe Ch. 11)* -> `CoalescentTreeLab`
3. **Testing Evolutionary Hypotheses: Tajima D, SFS & dN/dS** *(Haubold & Wiehe Ch. 12; Saitou Ch. 9, 14)* -> `NeutralityTestsLab`
4. **Sequence Probability: EVD Maxima, Phase Transitions & Headruns** *(Waterman Ch. 11–12)* -> `EvdStatisticsLab`
5. **Human Genome Case Studies: Opsins, HLA & Microbiomes** *(Saitou Ch. 8–15)* -> `HumanEvoCasesLab`

### Volume 3 · Cell Bioenergetics & Drift-Barrier (`cellbio`, 5 Chapters — Biology Foundation)
1. **The Drift-Barrier Hypothesis & Limits to Fidelity** *(Lynch Ch. 4, 5, 20)* -> `DriftBarrierLab`
2. **Constructive Neutral Evolution & Subfunctionalization (DDC)** *(Lynch Ch. 6; Saitou Ch. 5)* -> `SubfunctionalizationLab`
3. **Cellular Scaling & The Bioenergetic ATP Cost of a Gene** *(Lynch Ch. 7, 8, 9, 17)* -> `CellularBudgetLab`
4. **Marginal Protein Stability & Kinetic Proofreading** *(Lynch Ch. 12–14, 20)* -> `StabilityProofreadLab`
5. **Endosymbiosis, Muller’s Ratchet & Origins of Complexity** *(Lynch Ch. 10, 11, 23, 24)* -> `MullersRatchetLab`

### Volume 4 · Bioinformatics: CS Sequence & Structure Algorithms (`bioinformatics`, 10 Chapters)
1. **Biological Algorithms & Digital Flow** *(Pevzner Ch. 2–3, Weaver Ch. 3 & 18)* -> Central Dogma & Point Mutation Simulator
2. **Sequence Telemetry, GC Isochores & Phred** *(Saitou Ch. 3, Waterman Ch. 8)* -> GC Sliding Window & Phred Filter
3. **Dot Plots, Restriction Maps & Rearrangements** *(Waterman Ch. 2–4, Pevzner Ch. 4–5)* -> 2D Dot Matrix & Stringency Filter
4. **Dynamic Programming: Manhattan Tourist & Global Alignment** *(Pevzner Ch. 6–7, Waterman Ch. 9)* -> Needleman-Wunsch DAG Stepper
5. **Local Islands, Smith-Waterman & BLOSUM/PAM Log-Odds** *(Waterman Ch. 9, Haubold & Wiehe Ch. 2)* -> SW Grid & BLOSUM62 Explorer
6. **Hashing, Suffix Trees & Karlin-Altschul BLAST** *(Pevzner Ch. 9, Waterman Ch. 11)* -> 3-Stage Seed-Extend-EVD Workbench
7. **Phylogeny: Additive Trees, UPGMA, NJ & Likelihood** *(Pevzner Ch. 10, Waterman Ch. 14, Haubold & Wiehe Ch. 8)* -> UPGMA vs NJ Simulator
8. **Genome Assembly: Lander-Waterman & De Bruijn Paths** *(Waterman Ch. 6–7, Pevzner Ch. 8)* -> Interactive De Bruijn Untangler
9. **Hidden Markov Models: Fair-Bet Casino & Viterbi Decoding** *(Pevzner Ch. 11, Haubold & Wiehe Ch. 6–7)* -> Log-Space Viterbi Trellis
10. **RNA Folding, HP Lattice & Differential Volcanos** *(Waterman Ch. 13, Weaver Ch. 25, Lynch Ch. 12)* -> 2D HP Folding & Volcano Plot

### Volume 5 · Bioinformetrics & Citation Metrics (`bioinformetrics`, 8 Chapters — Literature Analytics)
1–8. Scientometrics, h/g/i10-index, Bradford/Lotka/Zipf laws, PubMed MeSH/BM25, Co-Authorship Graphs, Science Mapping, Kleinberg Bursts, and Altmetrics.
