import type { ChapterData } from '../../types/textbook';

export const molbioCh01: ChapterData = {
  id: 'molbio-ch1',
  trackId: 'molbio',
  number: 1,
  level: 'beginner',
  title: 'Molecular Hardware, Mutation Chemistry & DNA Repair',
  shortTitle: 'Mutation chemistry & repair',
  subtitle:
    'Okay sit down, because DNA is basically wet molecular RAM that spontaneously flips bits in 37°C water, and only a three-tier cellular checksum keeps your genome from crashing.',
  estimatedMinutes: 14,
  keywords: ['Transition', 'Transversion', 'Deamination', 'Thymine Dimer', 'Proofreading', 'BER', 'MMR'],
  sources: ['Weaver Ch. 2, 3 & 20', 'Lynch Ch. 4'],
  visualPipeline: {
    input: 'Wild-Type Duplex + Chemical / UV Damage',
    engine: 'Replication Fixation vs Repair Checksums',
    output: 'Fixed Mutation (SNP/Indel) or Restored Strand',
  },
  analogy: {
    title: 'Hot-Tub DRAM Bit Flips + ECC Parity + Background Disk Scrubbers',
    story:
      'Wait until I tell you why DNA mutates even after billions of years of evolution. Picture your genome not as an etched stone tablet, but as wet molecular RAM sitting in a ~37°C hot tub, constantly getting smacked by thermal jitter, free-radical sparks, and UV rays, basically DRAM cells catching cosmic-ray bit flips all day.\n\nHere is the wildest part: DNA stores code with four chemical letters (A pairing with T, and G pairing with C). Every so often, a Cytosine (C) base literally snaps off a tiny amine group (chemists call this deamination) and disguises itself as Uracil (U), which looks identical to Thymine (T) to the copying machine! Without background scrubber daemons (Uracil-DNA glycosylase) and hardware 3′→5′ polymerase backspace checks, the very next cell copy (S-phase) cements that old G:C pair permanently into an A:T bug.',
    keyTakeaway:
      'Mutation is not sloppy coding, it is unavoidable physics in warm water. Raw copying errors start around ~10^-5 per base, and cells crush that down to ~10^-10 using back-to-back Proofreading + Mismatch Repair (MMR) checksums.',
    sceneItems: [
      { tag: 'Random bit flip', label: 'Deamination (C → U mimic)', mapsTo: 'C loses a group to become U (a T lookalike), locking G:C → A:T bugs into memory after one copy' },
      { tag: 'Hardware backspace', label: '3′→5′ exonuclease eraser', mapsTo: 'The copying enzyme feels a lumpy mismatched rung mid-write and immediately hits Backspace to delete it' },
      { tag: 'Background disk scrubber', label: 'BER & Mismatch Repair', mapsTo: 'Checks strand tags to tell the original master copy from the fresh draft and patches typos that slipped past' },
    ],
  },
  lab: {
    title: 'DNA Mutation Chemistry & Three-Tier Repair Simulator',
    subtitle: 'Trigger deamination, UV dimers, transversions, and indels, then replicate or deploy repair enzymes.',
    instructions:
      'Pick a damage mechanism (Deamination C→U, Polymerase Tautomer, UV T=T Dimer, or Replication Slippage), inspect the altered duplex lesion, and toggle cellular repair pathways vs un-repaired cell division.',
    componentId: 'molbio-ch1',
  },
  coreConcept: {
    summary:
      'Weaver Ch. 2 & 20 spill the real hardware specs of DNA: picture a twisted ladder with two antiparallel sugar-phosphate rails welded together by tough covalent 3′,5′-phosphodiester bonds, while weak, unzippable hydrogen-bonded rungs hold the middle together. Those rungs are Purines (chunky two-ring letters: A and G) paired strictly across from Pyrimidines (slim one-ring letters: C and T).\n\nBecause every legal rung pairs one chunky two-ring base with one slim one-ring base, the ladder stays a crisp ~2 nm wide. Swap same-size rings, Purine↔Purine (A↔G) or Pyrimidine↔Pyrimidine (C↔T), called a Transition, and it sneaks right in without warping the track. Swap ring sizes (a Transversion), and the helix visibly bulges or pinches. Without three repair layers, Base Excision Repair (BER), Nucleotide Excision Repair (NER), and Mismatch Repair (MMR), multicellular life would melt under mutation overload (Lynch Ch. 4).',
    formulas: [
      {
        label: 'Multiplicative Fidelity Cascade',
        latex: '\\mu_{\\text{net}} = p_{\\text{sel}} \\times p_{\\text{exo}} \\times p_{\\text{mmr}} \\approx 10^{-5} \\times 10^{-2} \\times 10^{-3} = 10^{-10}',
        explanation:
          'Three stacked quality gates, initial base-pairing selectivity (~10^-5), polymerase proofreading backspace (~10^-2), and post-copy MMR spellcheck (~10^-3), multiply together to slash raw errors by 100,000× down to ~10^-10.',
      },
      {
        label: 'Transition / Transversion Ratio (Ti/Tv)',
        latex: '\\text{Ti/Tv}_{\\text{random}} = 0.5, \\qquad \\text{Ti/Tv}_{\\text{human}} \\approx 2.1',
        explanation:
          'Pure math says transversions outnumber transitions 2-to-1 (8 possible ring-crossing swaps vs 4 same-ring swaps, giving Ti/Tv = 0.5). Yet real human DNA logs ~2.1 because same-ring transitions fit smoothly AND methylated CpG sites constantly deaminate straight into C→T transitions!',
      },
    ],
    breakdowns: [
      {
        title: 'Transition vs Transversion',
        badge: 'Ti vs Tv',
        detail:
          'Swapping same-size rings (A↔G or C↔T) keeps the ~2 nm ladder width neat so errors blend in; crossing ring sizes (purine↔pyrimidine) warps the rails and sets off alarms.',
      },
      {
        title: 'Why RNA Uses T-Methyl',
        badge: 'Checksum',
        detail:
          'Spontaneous C→U deamination creates U (which RNA uses naturally). Because DNA evolved to slap a methyl badge on U to make Thymine (T), any U spotted in DNA sets off an instant parity error screaming \'corrupted C!\'',
      },
      {
        title: 'UV Pyrimidine Dimers',
        badge: 'NER repair',
        detail:
          'Sunburn UV photons literally weld two neighboring Thymines (T=T) together like melted LEGOs, kinking the helix until heavy-duty UvrABC / XPC excinucleases rip out and repatch a ~24–30 nt chunk.',
      },
      {
        title: 'Strand Slippage Indels',
        badge: 'Microsatellites',
        detail:
          'Stuttery tandem repeats (like CACACACA) confuse the copying machine like repeating syllables, making strands slip and bulge to insert or delete whole chunks (indels).',
      },
    ],
    workflowSteps: [
      {
        step: 1,
        title: 'Lesion Forms Pre-Replication',
        description:
          'One strand catches chemical damage (like a sneaky U sitting opposite G) while its partner strand is still clean and intact.',
      },
      {
        step: 2,
        title: 'Proofread During Polymerization',
        description:
          'A clunky mispaired base jams DNA Polymerase\'s forward gear, firing its built-in 3′→5′ exonuclease backspace to clip out the typo.',
      },
      {
        step: 3,
        title: 'Post-Replication MMR Check',
        description:
          'MutS/MutL patrol squads scan the brand-new daughter strand and patch any escaped typos before cell division permanently commits the bug.',
      },
    ],
  },
  practicalExample: {
    title: 'Transition/Transversion & Mutational Spectrum Profiler (Python)',
    language: 'python',
    description:
      'Diff a wild-type vs mutated DNA string in Python to classify Transitions vs Transversions, flag sneaky CpG C→T deamination hits, and compute the empirical Ti/Tv ratio.',
    code: `PURINES = {"A", "G"}

def classify_mutations(ref: str, alt: str) -> dict[str, int]:
    counts = {"transitions": 0, "transversions": 0, "cpg_c_to_t": 0}
    for i, (r, a) in enumerate(zip(ref, alt)):
        if r == a:
            continue
        if (r in PURINES) == (a in PURINES):
            counts["transitions"] += 1
            if r == "C" and a == "T" and i + 1 < len(ref) and ref[i + 1] == "G":
                counts["cpg_c_to_t"] += 1
        else:
            counts["transversions"] += 1
    return counts

ref_dna = "ATGCGACGTATCGATCGTAA"
mut_dna = "ATGTGATGTATCAATTGTAC"
res = classify_mutations(ref_dna, mut_dna)
titv = res["transitions"] / max(1, res["transversions"])
print(res, "| Ti/Tv =", round(titv, 2))`,
    outputPreview: `{'transitions': 4, 'transversions': 1, 'cpg_c_to_t': 2} | Ti/Tv = 4.0`,
  },
  quiz: [
    {
      id: 'qm1-1',
      question: 'From an error-detection standpoint, why does stable genomic DNA store Thymine (5-methyluracil) instead of Uracil?',
      options: [
        'Spontaneous Cytosine deamination turns C into U, so using T marks any U found in DNA as an obvious corrupt C',
        'Uracil is unstable in chromosomes',
        'Thymine carries 3 bits of entropy',
        'Uracil cannot pair with Adenine',
      ],
      correctIndex: 0,
      explanation:
        'Here is the tea: Uracil-DNA glycosylase works like an uncompromising bouncer, it kicks out every single U it finds in DNA on sight, because every legit A:T pair is already wearing its special methyl VIP badge as Thymine (5-methyluracil)!',
    },
    {
      id: 'qm1-2',
      question: 'Before cell division, an un-repaired G:U mismatch caused by cytosine deamination is replicated. What do the two daughter duplexes carry?',
      options: [
        'Both stay G:C',
        'One restores wild-type G:C and one permanently fixes an A:T transition mutation',
        'Both delete the base pair',
        'Both suffer frameshift breaks',
      ],
      correctIndex: 1,
      explanation:
        'Plot twist! The undamaged G strand prints a spotless G:C daughter copy, while the disguised U strand tricks the polymerase into pairing it with A, permanently committing an A:T transition mutation after division round 2.',
    },
    {
      id: 'qm1-3',
      question: 'Which checkpoint specifically repairs small single-base chemical lesions like deaminated Uracil or oxidized 8-oxoG?',
      options: ['Base Excision Repair (BER)', 'Homologous Recombination', 'Telomerase extension', 'RNA splicing'],
      correctIndex: 0,
      explanation:
        'Base Excision Repair (BER) is the sniper for single-base bugs: DNA glycosylase flips the busted base (like U or oxidized 8-oxoG) straight out of the helix, then AP-endonuclease nicks the rail and Pol beta drops in the clean replacement (Weaver Ch. 20).',
    },
    {
      id: 'qm1-4',
      question: 'Why are DNA transitions (~2× in coding/genome wide) statistically more frequent than random combinatorial expectations (0.5)?',
      options: [
        'Same-ring substitutions avoid major helix steric clashes and methylated CpG deamination directly creates C→T transitions',
        'Polymerases cannot synthesize transversions',
        'A and T outnumber G and C by 10×',
        'Transversions occur only in RNA viruses',
      ],
      correctIndex: 0,
      explanation:
        'Two big culprits skew the odds: same-ring transitions glide into the ~2 nm helix without bulky steric clashes, AND methylated CpG cytosines constantly shed an amine group straight into T (CpG→TpG), flooding the logs with C→T transitions!',
    },
  ],
};
