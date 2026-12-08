import type { BlogBlock } from '../types/textbook';

export type BlogSeries =
  | 'myth-vs-science'
  | 'evolution-in-real-life'
  | 'cs-meets-biology'
  | 'paper-breakdowns';

export interface BlogPost {
  id: string;
  date: string;
  readMinutes: number;
  category: 'evolution' | 'bioinformetrics';
  series?: BlogSeries;
  title: string;
  titleBn: string;
  excerpt: string;
  excerptBn: string;
  paragraphs: string[];
  paragraphsBn: string[];
  htmlEn?: string;
  htmlBn?: string;
  blocks?: BlogBlock[];
  authorId?: string;
  authorName?: string;
  status?: 'approved' | 'pending' | 'revision_requested' | 'rejected';
  reviewNote?: string;
  references: string[];
  referenceUrls?: string[];
  relatedChapterId: string;
  relatedLabel: string;
  relatedLabelBn: string;
  tags: string[];
  tagsBn: string[];
}

export interface ArchiveResource {
  id: string;
  chapterId: string;
  topic: string;
  topicBn: string;
  formulaOrMetric: string;
  summary: string;
  summaryBn: string;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'blind-watchmaker-habitats',
    date: '2026-12-03',
    readMinutes: 4,
    category: 'evolution',
    series: 'myth-vs-science',
    authorName: 'Zihad Khan',
    title: 'How local habitats filter living traits without a blueprint',
    titleBn: 'প্রকৃতির কোনো নকশা নেই, তবু পরিবেশ কীভাবে প্রাণকে গড়ে তোলে?',
    excerpt:
      'Animals do not mutate "on purpose" to match a leaf or desert. A tiny 7% founder variant survives predators by blending in, and the environment does the rest.',
    excerptBn:
      'প্রাণীরা ইচ্ছে করে পাতার মতো সবুজ বা বালুর মতো সোনালি হয় না। শুরুর মিশ্র দলে লুকিয়ে থাকা ২–৩% ভাগ্যবান প্রাণী শুধু পরিবেশের সাথে মিশে বেঁচে যায়, বাকিটা পরিবেশই করে।',
    paragraphs: [
      'One of the biggest misconceptions when people first learn evolution is thinking organisms "try" to adapt, as if a beetle sees green leaves and decides to turn green. In reality, DNA copying makes random variations long before any predator arrives.',
      'In the live habitat simulation on our home page, Generation 1 starts as a mixed crowd where the future survivor is rare (~7%). Birds and chameleons do not care about genetic theory, they simply eat whichever beetle stands out against the background.',
      'Switch the same population from Green Leaf to Volcanic Rock or Dry Sand, and the tables flip instantly. A color that guaranteed survival in one habitat becomes a neon target in another. Evolution has no goal; it is a real-time filter shaped by local ecology.',
      '[lab:wright-fisher]',
    ],
    paragraphsBn: [
      'বিবর্তন শেখার শুরুতে অনেকেই একটা মজার ভুল ধারণা করেন, মনে হয় পোকা বুঝি সবুজ পাতা দেখে ইচ্ছে করে নিজেকে সবুজ বানিয়ে নিয়েছে! আসল ব্যাপারটা কিন্তু মোটেই তা নয়। শিকারি পাখি আসার আগেই ডিএনএ-র সামান্য তারতম্যের কারণে দলে নানা রঙের পোকা তৈরি হয়ে থাকে।',
      'হোমপেজের লাইভ সিমুলেশনেই দেখবে, প্রথম প্রজন্মে চার রঙের মিশ্র দল থাকে আর যে রঙটি ভবিষ্যতে টিকবে সেটি থাকে একদম কম (~৭%)। পাখি বা গিরগিটি কোনো সূত্র মুখস্থ করে না, পাতার ওপর যে রঙটি সবচেয়ে বেশি চোখে পড়ে, সেটাকেই আগে ধরে খায়।',
      'এবার পরিবেশটা সবুজ পাতা থেকে বদলে আগ্নেয়গিরির পাথর বা শুকনো বালু করে দাও, সাথে সাথেই খেলা উল্টে যাবে! এক পরিবেশের বিজয়ী রঙ আরেক পরিবেশে বিপদের কারণ হয়ে দাঁড়ায়। প্রকৃতির কোনো আগাম নকশা নেই; পরিবেশই ছাঁকনির মতো ঠিক করে কে টিকবে।',
      '[lab:wright-fisher]',
    ],
    relatedChapterId: 'evo-ch1',
    relatedLabel: 'Open Ch. 01 · Natural Selection',
    relatedLabelBn: 'অধ্যায় ১ · প্রাকৃতিক নির্বাচন খোলো',
    tags: ['Natural Selection', 'Camouflage', 'Cook et al. 2012'],
    tagsBn: ['প্রাকৃতিক নির্বাচন', 'ছদ্মবেশ', 'বিবর্তন পাঠ'],
    references: [
      'Cook, L. M., Grant, B. S., Saccheri, I. J., & Mallet, J. (2012). Selective bird predation on the peppered moth: the last experiment of Michael Majerus. Biology Letters, 8(4), 609-612.',
      'Darwin, C. (1859). On the Origin of Species by Means of Natural Selection. John Murray, London.',
    ],
    referenceUrls: [
      'https://doi.org/10.1098/rsbl.2011.1136',
      'https://darwin-online.org.uk/converted/pdf/1859_Origin_F373.pdf',
    ],
  },
  {
    id: 'genetic-drift-luck',
    date: '2026-12-02',
    readMinutes: 5,
    category: 'evolution',
    series: 'evolution-in-real-life',
    authorName: 'Tariq Hasan',
    title: 'When random genetic drift beats survival advantage in small populations',
    titleBn: 'ছোট পপুলেশনে যোগ্যতার চেয়ে জেনেটিক ড্রিফট যখন বড় হয়ে দাঁড়ায়',
    excerpt:
      'In small populations or sudden floods and wildfires, even the best-camouflaged gene can vanish purely by chance, governed by N·s.',
    excerptBn:
      'দলের আকার খুব ছোট হলে বা হঠাৎ বন্যা-দাবানলের মতো দুর্যোগ এলে সবচেয়ে ভালো ছদ্মবেশী রঙটাও কেবল ভাগ্যের দোষে হারিয়ে যেতে পারে।',
    paragraphs: [
      'Charles Darwin showed how natural selection adapts organisms to their surroundings. Yet Motoo Kimura and Sewall Wright revealed a second, equally fundamental force: Genetic Drift, random sampling error from one generation to the next.',
      'Whenever population size N times selection strength s (N·s) drops below roughly 1–4, blind luck overwhelms camouflage. A drought, flash flood, or wildfire kills individuals regardless of whether their wings match a leaf or basalt rock.',
      'Try clicking "Test Pure Genetic Drift (s ≈ 0)" in the simulator: watch allele frequencies wander unpredictably until one lineage fixes at 100% and others go extinct, not because it was superior, but because chance rolled the dice.',
    ],
    paragraphsBn: [
      'ডারউইন দেখিয়েছিলেন কীভাবে প্রাকৃতিক নির্বাচন প্রাণীদের পরিবেশের সাথে মানিয়ে নেয়। কিন্তু সেওয়াল রাইট আর মোতো কিমুরা দেখালেন আরেকটি শক্তিশালী নিয়ম, জেনেটিক ড্রিফট, মানে এক প্রজন্ম থেকে পরের প্রজন্মে জিন যাওয়ার সময় নেহাত কাকতালীয় ভাগ্যের খেলা।',
      'যখন দলের আকার (N) ছোট হয় অথবা শিকারের চাপ (s) কমে যায় (N·s এর মান কম থাকে), তখন রঙ যতই চমৎকার হোক না কেন, বাঁচা-মরা নির্ভর করে ভাগ্যের ওপর। হঠাৎ খরা, বন্যা বা দাবানল তো আর রঙ দেখে আঘাত করে না!',
      'আমাদের সিমুলেশনে "জেনেটিক ড্রিফট দেখো (s ≈ 0)" বোতামে চাপ দিয়েই দেখো, দেখবে কোনো রঙের বাড়তি সুবিধা না থাকলেও হঠাৎ একটা রঙ ১০০% হয়ে যাচ্ছে, আরেকটা বিলুপ্ত হয়ে যাচ্ছে কেবল ভাগ্যের ফেরে।',
    ],
    relatedChapterId: 'evo-ch3',
    relatedLabel: 'Open Ch. 03 · Wright-Fisher Drift',
    relatedLabelBn: 'অধ্যায় ৩ · জেনেটিক ড্রিফট খোলো',
    tags: ['Genetic Drift', 'Neutral Theory', 'Kimura'],
    tagsBn: ['জেনেটিক ড্রিফট', 'নিরপেক্ষ তত্ত্ব', 'কিমুরা'],
    references: [
      'Kimura, M. (1968). Evolutionary rate at the molecular level. Nature, 217(5129), 624-626.',
      'Wright, S. (1931). Evolution in Mendelian populations. Genetics, 16(2), 97-159.',
    ],
    referenceUrls: [
      'https://doi.org/10.1038/217624a0',
      'https://doi.org/10.1093/genetics/16.2.97',
    ],
  },
  {
    id: 'dna-typos-speciation',
    date: '2026-12-01',
    readMinutes: 4,
    category: 'evolution',
    series: 'cs-meets-biology',
    authorName: 'Zihad Khan',
    title: 'How random DNA copying typos build the branching tree of life',
    titleBn: 'ডিএনএ কপির ছোট বানান ভুল থেকে যেভাবে গড়ে ওঠে প্রাণের শাখাবৃক্ষ',
    excerpt:
      'Every time a cell divides, billions of base pairs are copied. Rare proofreading slips create the raw heritable novelty that selection later filters.',
    excerptBn:
      'কোষ বিভাজনের সময় কোটি কোটি বেস-পেয়ার কপি করতে গিয়ে মাঝে মাঝে ছোট্ট বানান ভুল হয়, এই মিউটেশনই বিবর্তনের কাঁচামাল।',
    paragraphs: [
      'Without mutation, natural selection would quickly run out of raw material once a population reaches 100% of one morph. Random mutation is the engine that re-introduces novelty.',
      'Most copying errors are corrected by cellular DNA proofreading polymerases and mismatch-repair enzymes. The tiny fraction that slips through alters a codon, sometimes silently, sometimes detrimentally, and occasionally giving rise to a vivid new coat color like the Mc1r basalt-mouse variant.',
      'Use the "Trigger Random Mutation (+DNA)" button on the home simulator to watch gold-violet DNA rings spark new morphs mid-run and observe whether the current habitat preserves or eliminates them.',
    ],
    paragraphsBn: [
      'যদি কোনো নতুন বৈচিত্র্য না আসত, তবে একটি রঙ ১০০% হয়ে যাওয়ার পর বিবর্তন ওখানেই থেমে যেত। হঠাৎ মিউটেশনই বারবার নতুন বৈশিষ্ট্যের জন্ম দিয়ে বিবর্তনের চাকা সচল রাখে।',
      'কোষ ডিএনএ কপি করার সময় চমৎকার প্রুফরিডিং ব্যবস্থায় বেশিরভাগ ভুলই ঠিক করে ফেলে। তবু হাজারে-লাখে দু-একটি ভুল টিকে যায়, কখনো কোনো ক্ষতি করে না, কখনো বা নতুন রঙ বা বৈশিষ্ট্যের জন্ম দেয় (যেমন আগ্নেয়গিরির পাথরে কালো ইঁদুরের Mc1r জিন)।',
      'হোমপেজের সিমুলেশনে "হঠাৎ মিউটেশন ঘটাও (+DNA)" বাটনে ক্লিক করে দেখো সোনালি-বেগুনি বৃত্তের ভেতর নতুন রঙের পোকা জন্মাচ্ছে, আর দেখো পরিবেশ তাকে টিকে থাকতে দেয় কি না!',
    ],
    relatedChapterId: 'molbio-ch4',
    relatedLabel: 'Open Ch. 04 · Mutation & Repair',
    relatedLabelBn: 'অধ্যায় ৪ · মিউটেশন ও মেরামত খোলো',
    tags: ['Mutation', 'DNA Repair', 'Mc1r'],
    tagsBn: ['মিউটেশন', 'ডিএনএ মেরামত', 'জেনেটিক্স'],
    references: [
      "Nachman, M. W., Hoekstra, H. E., & D'Agostino, S. L. (2003). The genetic basis of adaptive melanism in pocket mice. PNAS, 100(9), 5268-5273.",
      'Lynch, M. (2010). Evolution of the mutation rate. Trends in Genetics, 26(8), 345-352.',
    ],
    referenceUrls: [
      'https://doi.org/10.1073/pnas.0431157100',
      'https://doi.org/10.1016/j.tig.2010.05.003',
    ],
  },
  {
    id: 'bioinformetrics-knowledge-evolution',
    date: '2026-11-30',
    readMinutes: 5,
    category: 'bioinformetrics',
    series: 'paper-breakdowns',
    authorName: 'Tariq Hasan',
    title: 'How scientific ideas spread through Bradford core journals and citation networks',
    titleBn: 'ব্র্যাডফোর্ড জার্নাল ও সাইটেশন নেটওয়ার্কে বৈজ্ঞানিক ধারণা যেভাবে ছড়ায়',
    excerpt:
      'For bioinformetrics students: scientific papers replicate, cite ancestors, cluster into Bradford zones, and burst like adaptive radiations.',
    excerptBn:
      'বায়োইনফরমেট্রিক্স শিক্ষার্থীদের জন্য: গবেষণাপত্রগুলোও যেন জিনের মতো, পূর্বসূরি পেপারকে সাইট করে বংশবিস্তার করে এবং ব্র্যাডফোর্ডের নিয়ম মেনে ছড়ায়।',
    paragraphs: [
      'Bioinformetrics applies quantitative information science directly to biology and biomedical literature. Just as evolutionary biologists map phylogenies of species, informetricians map citation trees of scientific breakthroughs.',
      'Empirical laws govern how biological knowledge spreads: Lotka’s Law describes author productivity skew, Bradford’s Law reveals how core journals concentrate breakthroughs, and Kleinberg burst detection spots sudden "adaptive radiations" of research topics like CRISPR or AlphaFold.',
      'Explore Volume 5 in our Student Archive for interactive Python implementations, live distribution simulators (h-index, g-index, EVD, altmetrics), and reproducible bibliometric workflows.',
    ],
    paragraphsBn: [
      'বায়োইনফরমেট্রিক্স হলো জীববিজ্ঞান ও গবেষণার তথ্য-উপাত্ত পরিমাপের বিজ্ঞান। বিবর্তনবিজ্ঞানীরা যেমন প্রজাতির বংশলতিকা আঁকেন, বায়োইনফরমেট্রিশিয়ানরা তেমনি আঁকেন বৈজ্ঞানিক ধারণার সাইটেশন নেটওয়ার্ক।',
      'গবেষণাজগতেও অদ্ভুত গাণিতিক নিয়ম কাজ করে: লটকার সূত্র দেখায় লেখকদের প্রকাশনার ধারা, ব্র্যাডফোর্ডের সূত্র দেখায় কোন মূল জার্নালগুলোতে বড় আবিষ্কার জমা হয়, আর ক্লেইনবার্গ বার্স্ট ডিটেকশন ধরে ফেলে CRISPR বা AlphaFold-এর মতো হঠাৎ বিস্ফোরিত গবেষণাধারা।',
      'বায়োইনফরমেট্রিক্স শিক্ষার্থীদের জন্য আমাদের আর্কাইভে রয়েছে লাইভ সিমুলেটর, পাইথন কোড আর বাস্তব সূত্রের সহজ ব্যাখ্যা।',
    ],
    relatedChapterId: 'met-ch1',
    relatedLabel: 'Open Vol. 5 · Bioinformetrics',
    relatedLabelBn: 'খণ্ড ৫ · বায়োইনফরমেট্রিক্স আর্কাইভ খোলো',
    tags: ['Bioinformetrics', 'Bradford Law', 'Citation Network'],
    tagsBn: ['বায়োইনফরমেট্রিক্স', 'ব্র্যাডফোর্ড সূত্র', 'সাইটেশন'],
    references: [
      'Bradford, S. C. (1934). Sources of information on specific subjects. Engineering, 137, 85-86.',
      'Lotka, A. J. (1926). The frequency distribution of scientific productivity. Journal of the Washington Academy of Sciences, 16(12), 317-323.',
      'Kleinberg, J. (2003). Bursty and hierarchical structure in streams. Data Mining and Knowledge Discovery, 7(4), 373-397.',
    ],
    referenceUrls: [
      'https://en.wikipedia.org/wiki/Bradford%27s_law',
      'https://www.jstor.org/stable/24529203',
      'https://doi.org/10.1023/A:1024940629314',
    ],
  },
];

export const BIOINFORMETRICS_ARCHIVE: ArchiveResource[] = [
  {
    id: 'arch-laws',
    chapterId: 'met-ch2',
    topic: "Lotka's, Bradford's & Zipf's Laws",
    topicBn: 'লটকা, ব্র্যাডফোর্ড ও জিপফের সূত্র',
    formulaOrMetric: 'y · x^n = c',
    summary: 'Core bibliometric power-law distributions governing author output, journal scattering, and term frequency.',
    summaryBn: 'গবেষকদের প্রবন্ধ সংখ্যা, জার্নাল বিন্যাস ও শব্দের পুনরাবৃত্তির মূল গাণিতিক সূত্র।',
  },
  {
    id: 'arch-indices',
    chapterId: 'met-ch3',
    topic: 'h-index, g-index & Citation Impact',
    topicBn: 'h-সূচক, g-সূচক ও সাইটেশন প্রভাব',
    formulaOrMetric: 'h: papers ≥ h cites',
    summary: 'Evaluate researcher productivity and citation skew without distortion from a single mega-paper.',
    summaryBn: 'একটিমাত্র ভাইরাল পেপারের প্রভাবে বিভ্রান্ত না হয়ে গবেষণার ধারাবাহিক প্রভাব মাপার পদ্ধতি।',
  },
  {
    id: 'arch-burst',
    chapterId: 'met-ch5',
    topic: 'Kleinberg Burst & Research Fronts',
    topicBn: 'গবেষণার হঠাৎ জোয়ার (Burst Detection)',
    formulaOrMetric: 'HMM state q_t',
    summary: 'Detect emerging biomedical breakthroughs in PubMed/OpenAlex streams using two-state burst models.',
    summaryBn: 'PubMed বা OpenAlex ডেটা থেকে কোন বিষয়টি হঠাৎ জনপ্রিয় হয়ে উঠছে তা শনাক্ত করার অ্যালগরিদম।',
  },
  {
    id: 'arch-growth',
    chapterId: 'met-ch4',
    topic: 'Publication Growth & Doubling Time',
    topicBn: 'গবেষণাপত্র বৃদ্ধির হার ও দ্বিগুণ সময়',
    formulaOrMetric: 'N(t) = N₀ e^(rt)',
    summary: 'Price’s exponential & logistic growth curves applied to genomics and biomedical literature.',
    summaryBn: 'জিনোমিক্স ও জীববিজ্ঞান সাহিত্যের সূচকীয় বৃদ্ধির হিসাব ও বিশ্লেষণ।',
  },
  {
    id: 'arch-altmetrics',
    chapterId: 'met-ch7',
    topic: 'Altmetrics & Early Citation Prediction',
    topicBn: 'অল্টমেট্রিক্স ও দ্রুত সাইটেশন পূর্বাভাস',
    formulaOrMetric: 'R² early signals',
    summary: 'How preprints, policy mentions, and open-data badges forecast long-term academic impact.',
    summaryBn: 'প্রিপ্রিন্ট, নীতিমালা ও উন্মুক্ত ডেটার মাধ্যমে ভবিষ্যতের সাইটেশন আঁচ করার কৌশল।',
  },
];
