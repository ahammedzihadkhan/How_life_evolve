import type { LearnerLevel } from '../types/profile';

export interface MisconceptionPrompt {
  id: string;
  mythId: string;
  statementEn: string;
  statementBn: string;
  /** True means the statement is scientifically true; False means it is a myth. */
  isTrue: boolean;
  takeawayEn: string;
  takeawayBn: string;
}

export interface PlacementQuestion {
  id: string;
  questionEn: string;
  questionBn: string;
  optionsEn: [string, string, string, string];
  optionsBn: [string, string, string, string];
  correctIndex: number;
  explanationEn: string;
  explanationBn: string;
  tier: LearnerLevel;
}

export const MISCONCEPTION_PROMPTS: ReadonlyArray<MisconceptionPrompt> = [
  {
    id: 'mc-theory',
    mythId: 'just-a-theory',
    statementEn: 'In science, "theory" means a guess that still lacks strong evidence.',
    statementBn: 'বিজ্ঞানে "তত্ত্ব" (theory) মানে এমন একটি অনুমান যার পেছনে শক্ত প্রমাণ নেই।',
    isTrue: false,
    takeawayEn: 'A scientific theory is a well-tested framework backed by multiple lines of evidence.',
    takeawayBn: 'বৈজ্ঞানিক তত্ত্ব হলো বহু প্রমাণ ও পরীক্ষার মাধ্যমে প্রতিষ্ঠিত একটি ব্যাখ্যা।',
  },
  {
    id: 'mc-monkeys',
    mythId: 'monkeys-still-here',
    statementEn: 'Humans and modern monkeys share a common ancestor rather than descending directly from living monkeys.',
    statementBn: 'মানুষ ও আধুনিক বানর একটি সাধারণ পূর্বপুরুষ থেকে এসেছে, সরাসরি বর্তমান বানর থেকে নয়।',
    isTrue: true,
    takeawayEn: 'Evolution branches like a tree; cousins can live side by side at the same time.',
    takeawayBn: 'বিবর্তন একটি গাছের মতো শাখা ছড়ায়; তাই চাচাতো ভাইয়ের মতো প্রজাতিগুলো একসাথে টিকে থাকতে পারে।',
  },
  {
    id: 'mc-random',
    mythId: 'pure-random-chance',
    statementEn: 'Natural selection is purely random chance with no filtering process.',
    statementBn: 'প্রাকৃতিক নির্বাচন পুরোপুরি এলোমেলো ভাগ্যের খেলা, এতে কোনো বাছাই প্রক্রিয়া নেই।',
    isTrue: false,
    takeawayEn: 'Mutations arise randomly, but natural selection non-randomly filters traits by survival and reproduction.',
    takeawayBn: 'মিউটেশন এলোমেলোভাবে ঘটে, কিন্তু প্রাকৃতিক নির্বাচন টিকে থাকার সুবিধা অনুযায়ী বৈশিষ্ট্য বাছাই করে।',
  },
  {
    id: 'mc-strongest',
    mythId: 'survival-of-strongest',
    statementEn: '"Fitness" in evolution measures reproductive success in a given environment, not raw muscle strength.',
    statementBn: 'বিবর্তনে "যোগ্যতা" (fitness) মানে গায়ের জোর নয়, বরং নির্দিষ্ট পরিবেশে টিকে থেকে বংশবিস্তারের সাফল্য।',
    isTrue: true,
    takeawayEn: 'Camouflage, cooperation, and energy efficiency can all increase evolutionary fitness.',
    takeawayBn: 'ছদ্মবেশ, সহযোগিতা এবং শক্তি সাশ্রয় সবই বিবর্তনীয় যোগ্যতা বাড়াতে পারে।',
  },
  {
    id: 'mc-goal',
    mythId: 'evolution-has-goal',
    statementEn: 'Evolution climbs a fixed ladder aiming to produce smarter creatures or humans.',
    statementBn: 'বিবর্তন একটি নির্দিষ্ট সিঁড়ি বেয়ে মানুষ বা আরও বুদ্ধিমান প্রাণী বানানোর লক্ষ্যে এগোয়।',
    isTrue: false,
    takeawayEn: 'Evolution has no preset destination; lineages adapt to local environments.',
    takeawayBn: 'বিবর্তনের কোনো পূর্বনির্ধারিত গন্তব্য নেই; প্রতিটি প্রজাতি নিজের পরিবেশ অনুযায়ী খাপ খাওয়ায়।',
  },
  {
    id: 'mc-observed',
    mythId: 'never-observed',
    statementEn: 'Scientists have directly observed evolution in lab bacteria and viral populations.',
    statementBn: 'বিজ্ঞানীরা ল্যাবে ব্যাকটেরিয়া ও ভাইরাসের মধ্যে সরাসরি বিবর্তন ঘটতে পর্যবেক্ষণ করেছেন।',
    isTrue: true,
    takeawayEn: 'Antibiotic resistance and the Lenski E. coli experiment document evolution in real time.',
    takeawayBn: 'অ্যান্টিবায়োটিক প্রতিরোধ এবং লেনস্কির ই. কোলাই পরীক্ষা সরাসরি বিবর্তনের প্রমাণ।',
  },
];

export const PLACEMENT_QUESTIONS: ReadonlyArray<PlacementQuestion> = [
  {
    id: 'pq-1',
    tier: 'beginner',
    questionEn: 'Which process adds brand-new genetic variation to a population?',
    questionBn: 'কোন প্রক্রিয়া একটি জনসংখ্যায় সম্পূর্ণ নতুন জিনগত বৈচিত্র্য যোগ করে?',
    optionsEn: [
      'Mutation',
      'Fossilization',
      'Predation alone',
      'Photosynthesis',
    ],
    optionsBn: [
      'মিউটেশন (Mutation)',
      'জীবাশ্মীকরণ',
      'শুধু শিকার করা',
      'সালোকসংশ্লেষণ',
    ],
    correctIndex: 0,
    explanationEn: 'Mutations introduce new alleles into DNA sequences; selection and drift then change their frequency.',
    explanationBn: 'মিউটেশন ডিএনএ-তে নতুন অ্যালিল সৃষ্টি করে; এরপর নির্বাচন ও ড্রিফট তার অনুপাত বদলায়।',
  },
  {
    id: 'pq-2',
    tier: 'beginner',
    questionEn: 'Genetic drift has the strongest effect in which type of population?',
    questionBn: 'কোন ধরনের জনসংখ্যায় জেনেটিক ড্রিফটের প্রভাব সবচেয়ে বেশি?',
    optionsEn: [
      'A very large population',
      'A small isolated population',
      'A population with zero reproduction',
      'Only plant populations',
    ],
    optionsBn: [
      'অনেক বড় জনসংখ্যা',
      'ছোট ও বিচ্ছিন্ন জনসংখ্যা',
      'যেখানে কোনো প্রজনন হয় না',
      'শুধু উদ্ভিদের জনসংখ্যা',
    ],
    correctIndex: 1,
    explanationEn: 'Random sampling swings allele frequencies dramatically when population size N is small.',
    explanationBn: 'জনসংখ্যা N ছোট হলে এলোমেলো সুযোগে জিনের অনুপাত দ্রুত বদলে যায়।',
  },
  {
    id: 'pq-3',
    tier: 'intermediate',
    questionEn: 'Which bioinformatics tool quickly searches a query DNA or protein sequence against a large database using seed words?',
    questionBn: 'কোন বায়োইনফরমেটিক্স টুল সিড ওয়ার্ড ব্যবহার করে বড় ডেটাবেজে ডিএনএ বা প্রোটিন সিকোয়েন্স দ্রুত খোঁজে?',
    optionsEn: [
      'BLAST',
      'PCR',
      'Gram staining',
      'Electrophoresis',
    ],
    optionsBn: [
      'BLAST',
      'PCR',
      'গ্রাম স্টেইনিং',
      'ইলেক্ট্রোফোরেসিস',
    ],
    correctIndex: 0,
    explanationEn: 'BLAST uses short k-mer seeds to find high-scoring local alignments rapidly.',
    explanationBn: 'BLAST ছোট k-mer সিড দিয়ে দ্রুত মিল থাকা স্থানীয় অ্যালাইনমেন্ট খুঁজে বের করে।',
  },
  {
    id: 'pq-4',
    tier: 'intermediate',
    questionEn: 'What does a Needleman-Wunsch alignment compute?',
    questionBn: 'নিডলম্যান-উনশ (Needleman-Wunsch) অ্যালাইনমেন্ট কী নির্ণয় করে?',
    optionsEn: [
      'Optimal global alignment between two sequences',
      'Chromosome count from a microscope slide',
      'Protein folding temperature',
      'Soil pH for ecology studies',
    ],
    optionsBn: [
      'দুটি সিকোয়েন্সের সর্বোত্তম গ্লোবাল অ্যালাইনমেন্ট',
      'মাইক্রোস্কোপ স্লাইডে ক্রোমোজোম সংখ্যা',
      'প্রোটিন ভাঁজ হওয়ার তাপমাত্রা',
      'বাস্তুবিদ্যার মাটির pH',
    ],
    correctIndex: 0,
    explanationEn: 'Needleman-Wunsch uses dynamic programming for end-to-end global alignment.',
    explanationBn: 'নিডলম্যান-উনশ ডাইনামিক প্রোগ্রামিং দিয়ে শুরু থেকে শেষ পর্যন্ত গ্লোবাল অ্যালাইনমেন্ট বের করে।',
  },
  {
    id: 'pq-5',
    tier: 'advanced',
    questionEn: 'Under the neutral theory of molecular evolution, a substitution rate roughly equals:',
    questionBn: 'আণবিক বিবর্তনের নিউট্রাল তত্ত্ব অনুযায়ী, প্রতিস্থাপনের হার প্রায় কার সমান?',
    optionsEn: [
      'The mutation rate (mu) for neutral sites',
      'Population size squared',
      'Zero in every genome',
      'Only the selection coefficient times ten',
    ],
    optionsBn: [
      'নিউট্রাল অবস্থানের মিউটেশন হারের (mu) সমান',
      'জনসংখ্যার বর্গের সমান',
      'প্রতিটি জিনোমে শূন্য',
      'শুধু সিলেকশন কো-এফিশিয়েন্টের দশ গুণ',
    ],
    correctIndex: 0,
    explanationEn: 'Because fixation probability is 1/(2N) and 2N*mu new mutations appear per generation, k = mu.',
    explanationBn: 'স্থায়ী হওয়ার সম্ভাবনা 1/(2N) এবং প্রতি প্রজন্মে 2N*mu মিউটেশন হওয়ায় কাটাকাটি করে k = mu হয়।',
  },
];

export function scorePlacementLocally(
  misconceptionAnswers: Record<string, boolean>,
  quizAnswers: Record<string, number>
): {
  misconceptionScore: number;
  wrongMythIds: string[];
  quizScore: number;
  recommendedLevel: LearnerLevel;
  recommendedRoadmapId: string;
} {
  let misconceptionScore = 0;
  const wrongMythIds: string[] = [];
  for (const item of MISCONCEPTION_PROMPTS) {
    if (misconceptionAnswers[item.id] === item.isTrue) {
      misconceptionScore += 1;
    } else {
      wrongMythIds.push(item.mythId);
    }
  }

  let quizScore = 0;
  for (const q of PLACEMENT_QUESTIONS) {
    if (quizAnswers[q.id] === q.correctIndex) {
      quizScore += 1;
    }
  }

  const total = misconceptionScore + quizScore;
  const maxTotal = MISCONCEPTION_PROMPTS.length + PLACEMENT_QUESTIONS.length;
  const ratio = maxTotal > 0 ? total / maxTotal : 0;

  let recommendedLevel: LearnerLevel = 'beginner';
  let recommendedRoadmapId = 'evolution-from-zero';
  if (ratio >= 0.8 && quizScore >= 4) {
    recommendedLevel = 'advanced';
    recommendedRoadmapId = 'becoming-a-researcher';
  } else if (ratio >= 0.5 && quizScore >= 2) {
    recommendedLevel = 'intermediate';
    recommendedRoadmapId = 'bioinformatics-foundations';
  }

  return {
    misconceptionScore,
    wrongMythIds,
    quizScore,
    recommendedLevel,
    recommendedRoadmapId,
  };
}
