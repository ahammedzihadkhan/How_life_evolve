export type GossipTopicId =
  | 'genetic-drift'
  | 'random-mutation'
  | 'morph-shares'
  | 'rare-survivor'
  | 'contrasting-eaten'
  | 'takeover-extinction';

export interface EvolutionGossipStory {
  id: GossipTopicId;
  shortLabelEn: string;
  shortLabelBn: string;
  badgeEn: string;
  badgeBn: string;
  readMinutes: number;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  hookEn: string;
  hookBn: string;
  teaParagraphsEn: string[];
  teaParagraphsBn: string[];
  realWorldReceiptTitleEn: string;
  realWorldReceiptTitleBn: string;
  realWorldReceiptEn: string;
  realWorldReceiptBn: string;
  whisperedRuleLabelEn: string;
  whisperedRuleLabelBn: string;
  whisperedRuleEn: string;
  whisperedRuleBn: string;
  rumorBusterRumorEn: string;
  rumorBusterRumorBn: string;
  rumorBusterTruthEn: string;
  rumorBusterTruthBn: string;
  relatedChapterId: string;
  relatedChapterLabelEn: string;
  relatedChapterLabelBn: string;
}

export const EVOLUTION_GOSSIP_ORDER: GossipTopicId[] = [
  'genetic-drift',
  'random-mutation',
  'morph-shares',
  'rare-survivor',
  'contrasting-eaten',
  'takeover-extinction',
];

export const EVOLUTION_GOSSIP_STORIES: Record<GossipTopicId, EvolutionGossipStory> = {
  'genetic-drift': {
    id: 'genetic-drift',
    shortLabelEn: 'Genetic Drift',
    shortLabelBn: 'জেনেটিক ড্রিফট',
    badgeEn: 'Chance & Blind Luck',
    badgeBn: 'ভাগ্য ও কাকতাল',
    readMinutes: 3,
    titleEn: 'The VIP Beetle That Got Squished by Pure Bad Luck (Not Bad Genes)',
    titleBn: 'সেরা জিন থেকেও যে পোকাটা স্রেফ কপালের দোষে হারিয়ে গেল',
    subtitleEn: 'Inside genetic drift: why survival of the fittest loses to random chaos in small crowds.',
    subtitleBn: 'জেনেটিক ড্রিফটের ভেতরের খবর: ছোট দলে সেরা রঙ থাকা সত্ত্বেও কেন অন্ধ ভাগ্য ম্যাচ জিতে নেয়।',
    hookEn:
      'Listen closely, because Natural Selection hates when this leaks: sometimes having the absolute best camouflage in the forest will not save you from an indifferent gust of wind or a clueless boot.',
    hookBn:
      'একটা গোপন কথা শুনুন, যেটা ন্যাচারাল সিলেকশন একদমই স্বীকার করতে চায় না: বনের সবচেয়ে সেরা ছদ্মবেশ থাকার পরও অনেক সময় সামান্য ঝড়ো হাওয়া বা অন্ধ ভাগ্যের থাবায় সব পরিকল্পনা ভেস্তে যায়।',
    teaParagraphsEn: [
      'In the beetle arena, every time you shrink population size N down to 15 or 32, selection suddenly stops acting like a strict talent judge and starts behaving like a rigged coin toss. A Leaf Green beetle perched on emerald foliage is practically invisible to birds, yet if half the twigs snap in a sudden monsoon or predators just snatch wildly when selection intensity s is tiny, a brilliant gene gets dropped cleanly from the roster.',
      'Population geneticists call this scandalous lottery Genetic Drift. The smaller the guest list in a population, the louder sampling noise screams. Even two alleles with identical fitness will wander drunkenly up and down until one hits 0% and vanishes forever, leaving an entire island stuck with whatever random variant happened to dodge the last storm.',
      'The wild part is the threshold rule: drift hijacks the story whenever population size multiplied by selection strength drops roughly below 1 (more loosely N × s < 1 to 4). So a genius mutation in a tiny village of 20 beetles gets tossed around by blind luck far more than a mediocre mutation in a metropolis of 20,000.',
    ],
    teaParagraphsBn: [
      'বিটল সিমুলেশনে যখনই আপনি দলের সংখ্যা N কমিয়ে ১৫ বা ৩২-এ নামান, তখন প্রকৃতি আর মেধাবী বিচারক থাকে না; সে আচরণ শুরু করে কয়েন টসের মতো। সবুজ পাতার ওপর বসে থাকা পাতা-সবুজ পোকাটি পাখির চোখ এড়িয়ে গেলেও, হঠাৎ ডাল ভেঙে পড়লে বা শিকার চাপ s কম থাকলে সেরা জিনটাও নির্দয়ভাবে দল থেকে ছিটকে পড়ে।',
      'জিনতত্ত্ববিদরা ভাগ্যের এই নিষ্ঠুর লটারিকেই বলেন জেনেটিক ড্রিফট। দলে সদস্য যত কম হয়, এলোমেলো ঝড়ের শব্দ তত জোরে শোনা যায়। এমনকি সমান দক্ষ দুটি জিনের মধ্যেও কেবল কাকতালের জোরে একটা ১০০%-এ উঠে যেতে পারে, আর অন্যটা চিরতরে ০%-এ মিলিয়ে যায়।',
      'আসল রহস্যটা লুকানো আছে N এবং s-এর গুণফলে। যখন দলের আকার ও নির্বাচনের চাপের গুণফল খুব ছোট হয়ে যায়, তখন ভাগ্যই গল্পের মূল লেখক হয়ে বসে। বিশ হাজার পোকার শহরে যে সামান্য সুবিধার জিন নিশ্চয়ই জিতত, ২০ পোকার ছোট গ্রামে সেটা ভাগ্যের ধাক্কায় হারিয়ে যেতে পারে।',
    ],
    realWorldReceiptTitleEn: 'Real-World Receipt: Typhoon Lengkieki & Pingelap Atoll (1775)',
    realWorldReceiptTitleBn: 'বাস্তব প্রমাণ: ১৭৭৫ সালের পিংগেলাপ দ্বীপের ঘূর্ণিঝড়',
    realWorldReceiptEn:
      'When Typhoon Lengkieki slammed into the tiny Pacific island of Pingelap in 1775, only about 20 survivors made it through. Purely by chance, one survivor carried a rare recessive variant for complete color blindness (achromatopsia). Because the recovering population rebuilt from that tiny crew, around 10% of Pingelap residents today share that color-blindness allele, more than 3,000 times higher than anywhere else on Earth.',
    realWorldReceiptBn:
      '১৭৭৫ সালে প্রশান্ত মহাসাগরের ছোট্ট পিংগেলাপ দ্বীপে ভয়াবহ ঘূর্ণিঝড়ের পর মাত্র ২০ জন মানুষ বেঁচে ছিলেন। কাকতালীয়ভাবে সেই হাতেগোনা কয়েকজনের একজনের দেহে ছিল সম্পূর্ণ বর্ণান্ধতার (অ্যাক্রোমাটোপসিয়া) একটি বিরল জিন। সেই ক্ষুদ্র দল থেকেই নতুন প্রজন্ম গড়ে ওঠায় আজ দ্বীপটির প্রায় ১০% মানুষ এই জিন বহন করেন, যা পৃথিবীর গড় হারের চেয়ে প্রায় ৩,০০০ গুণ বেশি।',
    whisperedRuleLabelEn: 'Back-Row Rule · Drift Threshold',
    whisperedRuleLabelBn: 'গোপন সূত্র · ড্রিফট সীমা',
    whisperedRuleEn:
      'When 4 × N_e × s is around 1 or smaller, random sampling noise overpowers natural selection, and alleles walk randomly like drunk gamblers.',
    whisperedRuleBn:
      'যখন কার্যকর জনসংখ্যা N_e ও সিলেকশন সহগ s-এর গুণফল প্রায় ১ বা তার কম হয়, তখন প্রাকৃতিক নির্বাচনের চেয়ে কাকতালীয় ভাগ্যই জিন বদলে বড় ভূমিকা নেয়।',
    rumorBusterRumorEn: 'Rumor: "Evolution always keeps the absolute best trait in every population."',
    rumorBusterRumorBn: 'গুজব: "বিবর্তন সব সময় যেকোনো দলেই সবচেয়ে সেরা বৈশিষ্ট্যটাকে বাঁচিয়ে রাখে।"',
    rumorBusterTruthEn:
      'False. In small or bottlenecked populations, blind luck routinely deletes helpful variants and accidentally locks in weird, neutral, or even slightly clumsy ones.',
    rumorBusterTruthBn:
      'ভুল কথা। ছোট বা বিপর্যয়ের মুখে পড়া দলে অন্ধ ভাগ্য অনেক সময় উপকারী জিনও মুছে দেয় এবং নিছক কাকতালের বশে অদ্ভুত বা নিরপেক্ষ বৈশিষ্ট্য স্থায়ী করে ফেলে।',
    relatedChapterId: 'evo-ch2',
    relatedChapterLabelEn: 'Explore Genetic Drift Chapter',
    relatedChapterLabelBn: 'জেনেটিক ড্রিফট অধ্যায় পড়ো',
  },

  'random-mutation': {
    id: 'random-mutation',
    shortLabelEn: 'DNA Mutation',
    shortLabelBn: 'ডিএনএ মিউটেশন',
    badgeEn: 'DNA Typo Drama',
    badgeBn: 'ডিএনএ কপি-ভুল নাটক',
    readMinutes: 3,
    titleEn: 'Your Cells Made a Spelling Typo, and Suddenly Everyone Wants the Remixed Coat',
    titleBn: 'কোষের কপি করতে সামান্য বানান ভুল, আর তাতেই বদলে গেল পুরো বংশের চেহারা',
    subtitleEn: 'Why glowing mutant rings in the arena never read the environment memo before popping up.',
    subtitleBn: 'সিমুলেশনের সোনালি-বেগুনি রিংয়ের মিউট্যান্টরা কেন পরিবেশের চাহিদা না জেনেই জন্ম নেয়।',
    hookEn:
      'Here is the biggest plot twist in genetics: DNA polymerase does not look out the window to check if beetles are living on dark basalt rock or green leaves before making a copy.',
    hookBn:
      'জিনতত্ত্বের সবচেয়ে বড় চমক হলো: ডিএনএ কপি করার এনজাইম কখনোই জানালা দিয়ে উঁকি দিয়ে দেখে না পোকাটা কালো পাথরে বসে আছে নাকি সবুজ পাতায়!',
    teaParagraphsEn: [
      'Those glowing gold-violet halos you spot in the simulation appear blindly. Whenever a beetle copies its genome to make offspring, a molecular typo (say, switching a single nucleotide in a pigmentation gene like Mc1r) happens at your chosen mutation rate, completely oblivious to whether the new wing color helps or gets the poor beetle eaten in five seconds.',
      'Think of mutation as nature’s messy rough-draft generator, not a wish-fulfillment genie. Even after Leaf Green beetles reach 100% and look unstoppable, random DNA flips quietly sprinkle fresh Desert Tan or Autumn Crimson outliers back into the forest. Usually predators immediately clear them out, unless the climate suddenly flips.',
      'And when the scenery DOES flip (like volcanic ash blanketing a green valley), natural selection does not sit down and invent a dark coat from scratch. It simply shops from the accidental typos mutation already leaked into the crowd.',
    ],
    teaParagraphsBn: [
      'সিমুলেশনে যে সোনালি-বেগুনি আলোর বৃত্তে ঘেরা নতুন পোকা দেখছেন, ওগুলো কিন্তু কোনো পরিকল্পনা ছাড়াই জন্মায়। প্রতিটি প্রজন্মে ডিএনএ কপি হওয়ার সময় সামান্য এক-দুটি অক্ষর বদলে যায়, তা সেই নতুন রঙ পোকাটার উপকার করুক আর পাঁচ সেকেন্ডের মধ্যে পাখির পেটে যাক।',
      'মিউটেশনকে জাদুর প্রদীপ ভাববেন না; এটি মূলত প্রকৃতির অগোছালো খসড়া লেখক। পাতা-সবুজ পোকারা ১০০% জায়গা দখল করে নেওয়ার পরও হঠাৎ ডিএনএ ফ্লিপের কারণে মাঝে মাঝেই মরু-বাদামি বা শরৎ-লাল ছানা জন্ম নেয়। পরিবেশ স্থির থাকলে শিকারি ওদের ধরে নেয়, কিন্তু পরিবেশ বদলালেই খেলা ঘুরে যায়।',
      'হঠাৎ বন পুড়ে কালো ছাই হলে প্রকৃতি বসে বসে নতুন করে কালো রঙ বানায় না। বরং আগে থেকেই ডিএনএ-র বানান ভুলে যে কালো পোকাগুলো মাঝে মাঝে জন্মাচ্ছিল, তাদেরকেই হাতে তুলে নায়ক বানিয়ে দেয়।',
    ],
    realWorldReceiptTitleEn: 'Real-World Receipt: Luria-Delbruck Fluctuation Test & Rock Pocket Mice',
    realWorldReceiptTitleBn: 'বাস্তব প্রমাণ: লুরিয়া-ডেলব্রুক পরীক্ষা ও পাথুরে ইঁদুর',
    realWorldReceiptEn:
      'In 1943, Salvador Luria and Max Delbruck proved bacteria develop antibiotic/phage-resistance mutations BEFORE ever touching the threat. Decades later in New Mexico, biologists showed single-letter DNA typos in the Mc1r pigment gene spontaneously turn sandy pocket mice pitch black, making them instant heroes on ancient dark lava flows.',
    realWorldReceiptBn:
      '১৯৪৩ সালে লুরিয়া ও ডেলব্রুক প্রমাণ করেন, ব্যাকটেরিয়া অ্যান্টিবায়োটিক বা ভাইরাসের মুখোমুখি হওয়ার আগেই তাদের শরীরে প্রতিরোধী মিউটেশন ঘটে থাকে। আর নিউ মেক্সিকোর কালো লাভা পাথরে দেখা গেছে, Mc1r জিনের সামান্য এক অক্ষরের পরিবর্তনেই ধূসর ইঁদুর কুচকুচে কালো হয়ে রাতারাতি বেঁচে যাওয়ার সুযোগ পায়।',
    whisperedRuleLabelEn: 'Back-Row Rule · Blind Supply, Non-Random Filter',
    whisperedRuleLabelBn: 'গোপন সূত্র · অন্ধ সৃষ্টি, সচেতন বাছাই',
    whisperedRuleEn:
      'Mutation is random with respect to organism need; natural selection is the non-random filter that keeps only the lucky accidents.',
    whisperedRuleBn:
      'মিউটেশন ঘটে সম্পূর্ণ এলোমেলোভাবে, প্রয়োজনের হিসাব করে নয়; এরপর প্রাকৃতিক নির্বাচন হিসাব করে বেছে নেয় কোন ভুলটি টিকে থাকার উপযোগী।',
    rumorBusterRumorEn: 'Rumor: "Organisms mutate dark skin or wings BECAUSE they need camouflage."',
    rumorBusterRumorBn: 'গুজব: "প্রাণীদের লুকোনোর দরকার পড়লেই তারা ইচ্ছে করে নিজেদের রঙ বদলে মিউটেশন ঘটায়।"',
    rumorBusterTruthEn:
      'Never how DNA works. Mutations spark at random rates all the time; the habitat only decides which already-existing typos survive to breed.',
    rumorBusterTruthBn:
      'ডিএনএ কখনো চাহিদা বুঝে বদলায় না। এলোমেলো ভুল সব সময়ই ঘটতে থাকে; পরিবেশ কেবল ঠিক করে দেয় কোন ভুলটা বংশবিস্তার করবে।',
    relatedChapterId: 'mol-ch1',
    relatedChapterLabelEn: 'Explore Mutation & DNA Logic Chapter',
    relatedChapterLabelBn: 'মিউটেশন ও ডিএনএ অধ্যায় পড়ো',
  },

  'morph-shares': {
    id: 'morph-shares',
    shortLabelEn: 'Morph Shares',
    shortLabelBn: 'রঙের অনুপাত',
    badgeEn: 'Population Scoreboard',
    badgeBn: 'জনসংখ্যার লাইভ স্কোরবোর্ড',
    readMinutes: 3,
    titleEn: 'Reading the Forest Scoreboard: Why Percentages Never Lie About Evolution',
    titleBn: 'বনের লাইভ স্কোরবোর্ড: শতকরা হিসাব যেভাবে বিবর্তনের আসল গল্প ফাঁস করে দেয়',
    subtitleEn: 'Forget individual drama for one second: evolution literally means the morph share bars moved.',
    subtitleBn: 'একটি পোকার গল্প নয়, পুরো দলের শতকরা অনুপাতের বদলই হলো বিজ্ঞানের ভাষায় বিবর্তন।',
    hookEn:
      'Want to sound instantly smarter than half the internet? Here is the tea: single organisms never evolve during their lifetime. Only those four percentage pills on the Morph Shares scoreboard actually evolve.',
    hookBn:
      'একটা দারুণ সত্যি জানেন? কোনো একটা নির্দিষ্ট প্রাণী সারাজীবনে কখনোই "বিবর্তিত" হয় না। বিবর্তন ঘটে কেবল এই স্কোরবোর্ডের শতকরা অনুপাতগুলোতে!',
    teaParagraphsEn: [
      'A single Volcanic Slate beetle cannot grit its teeth and repaint its shell Leaf Green before noon. It lives and dies wearing the shell genetics gave it. What shifts from Generation 1 to Generation 61 is the share of Leaf Green vs. Desert Tan vs. Autumn Crimson vs. Volcanic Slate across the whole crowd.',
      'Those four live percentages are literally allele or genotype frequencies in action. Before selection starts, Hardy-Weinberg math acts like a frozen scoreboard: without selection, mutation, drift, or migration, those percentages would stay glued at 7% and 93% until the end of time.',
      'Watch those pills closely while tweaking your sliders: the moment any morph’s share climbs steadily generation after generation, you are watching directional evolution live in real time, measurable down to the exact decimal.',
    ],
    teaParagraphsBn: [
      'একটা কালো ভলক্যানিক পোকা সারাদিন চেষ্টা করলেও নিজের খোলসটা সবুজ রঙ করতে পারবে না। জিনের দেওয়া রঙ নিয়েই তাকে বাঁচতে বা মরতে হবে। কিন্তু ১ম প্রজন্ম থেকে ৬১তম প্রজন্মে যেতে যেতে পুরো দলে সবুজ বনাম বাদামি বনাম লাল পোকার শতকরা ভাগটাই আমূল বদলে যায়।',
      'এই চারটি লাইভ শতাংশই আসলে অ্যালিল বা ফিনোটাইপ ফ্রিকোয়েন্সি। যদি কোনো নির্বাচন, মিউটেশন বা ভাগ্যের খেলা না থাকত, তবে হার্ডি-ওয়াইনবার্গ সূত্র অনুযায়ী এই স্কোরবোর্ড অনন্তকাল ধরে একই সংখ্যায় জমে থাকত।',
      'স্লাইডার সরিয়ে অনুপাতগুলোর দিকে তাকান: যখনই কোনো এক রঙের শেয়ার ধারাবাহিকভাবে চড়তে থাকে, বুঝবেন আপনার চোখের সামনেই শতকরা অঙ্কের হিসাবে বিবর্তন ঘটছে।',
    ],
    realWorldReceiptTitleEn: 'Real-World Receipt: CoVariants Genome Dashboard (SARS-CoV-2 Variants)',
    realWorldReceiptTitleBn: 'বাস্তব প্রমাণ: কো-ভ্যারিয়েন্টস ড্যাশবোর্ডে করোনা ভ্যারিয়েন্টের শতকরা হিসাব',
    realWorldReceiptEn:
      'During 2021–2022, epidemiologists tracked SARS-CoV-2 the exact same way these morph pills work: plotting weekly shares of Alpha, Delta, and Omicron across sequenced genomes. Within months, Omicron’s scoreboard bar shot from under 1% to nearly 100%, outcompeting Delta worldwide.',
    realWorldReceiptBn:
      '২০২১–২২ সালে বিজ্ঞানীরা ঠিক এইভাবেই করোনাভাইরাসের আলফা, ডেল্টা এবং ওমিক্রন ভ্যারিয়েন্টের সাপ্তাহিক শতকরা ভাগ মাপতেন। মাত্র কয়েক মাসের মধ্যে ওমিক্রনের স্কোরবোর্ড ১%-এর নিচে থেকে বিশ্বজুড়ে প্রায় ১০০% জায়গা দখল করে নেয়।',
    whisperedRuleLabelEn: 'Back-Row Rule · Textbook Definition of Evolution',
    whisperedRuleLabelBn: 'গোপন সূত্র · বিবর্তনের আসল সংজ্ঞা',
    whisperedRuleEn:
      'Evolution = change in allele or morph frequencies across generations in a population (Δp ≠ 0). Individuals live; populations evolve.',
    whisperedRuleBn:
      'বিবর্তন মানেই হলো প্রজন্মের পর প্রজন্মে একটি জনসংখ্যার ভেতর জিনের বা বৈশিষ্ট্যের শতকরা অনুপাতের পরিবর্তন (Δp ≠ 0)। প্রাণী নয়, বদলায় জনসংখ্যা।',
    rumorBusterRumorEn: 'Rumor: "If the environment cools down, individual animals evolve thicker fur by next winter."',
    rumorBusterRumorBn: 'গুজব: "শীত বাড়লে একটা প্রাণী নিজের শরীরেই পরের শীতে পুরু লোম বিবর্তিত করে নেয়।"',
    rumorBusterTruthEn:
      'That is seasonal acclimatization or physiology, not evolution. Evolution only happens when furrier individuals leave more offspring, pushing the population scoreboard thicker over generations.',
    rumorBusterTruthBn:
      'ওটা শরীরবৃত্তীয় মানিয়ে নেওয়া (acclimatization), বিবর্তন নয়। বিবর্তন তখনই হয় যখন বেশি লোমওয়ালা প্রাণীরা বেশি ছানা রেখে যায় এবং পরবর্তী প্রজন্মের স্কোরবোর্ড বদলে যায়।',
    relatedChapterId: 'evo-ch1',
    relatedChapterLabelEn: 'Explore Evolutionary Frequency Chapter',
    relatedChapterLabelBn: 'বিবর্তন ও অনুপাত অধ্যায় পড়ো',
  },

  'rare-survivor': {
    id: 'rare-survivor',
    shortLabelEn: '1. Rare Survivor',
    shortLabelBn: '১. বিরল টিকে থাকা',
    badgeEn: 'Act I · Standing Variation',
    badgeBn: 'প্রথম অঙ্ক · লুকানো নায়ক',
    readMinutes: 4,
    titleEn: 'Nobody Invited the ~7% Weirdo Morph, Until Everything Caught Fire',
    titleBn: 'শুরুতে যাদের কেউ পাত্তা দেয়নি, সেই ৭% ব্যতিক্রমী দলই যখন গল্পের মোড় ঘুরিয়ে দিল',
    subtitleEn: 'Why "standing genetic variation" at Generation 1 is evolution’s favorite emergency backup drive.',
    subtitleBn: 'কেন শুরুর দলে লুকিয়ে থাকা ২–৩টি ভিন্ন রঙের পোকাই বিপদের দিনে পুরো প্রজাতিকে বাঁচিয়ে দেয়।',
    hookEn:
      'Picture Generation 1 like the opening scene of a heist movie: 93% of the beetles look flashy and comfortable for yesterday’s scenery, while two or three oddballs sit awkwardly in the corner wearing ~7% rare camouflage.',
    hookBn:
      '১ম প্রজন্মের শুরুটা অনেকটা থ্রিলার সিনেমার মতো: দলের ৯৩% পোকা পুরনো দিনের পরিবেশে বেশ আরামে আছে, আর কোণায় চুপচাপ বসে আছে মাত্র ২–৩টি (~৭%) অদ্ভুত রঙের পোকা।',
    teaParagraphsEn: [
      'Why does any population keep rare variants around before a crisis even starts? Because genomes are messy archives full of standing genetic variation: old alleles, heterozygous carriers, and subtle pigmentation tweaks left over from past generations.',
      'If a forest suddenly switches from lush canopy to dry desert sand or crimson autumn leaf litter, a genetically uniform clone army of 100% Green beetles would be wiped out overnight. Those unassuming 2 or 3 rare survivors already standing in the crowd act like an insurance policy.',
      'Of course, being rare has its own drama! When only two individuals carry the winning tint at Generation 1, one clumsy accident before they mate can erase the savior lineage completely (remember Genetic Drift!). That is why initial survival is always a cliffhanger.',
    ],
    teaParagraphsBn: [
      'সংকট শুরু হওয়ার আগেই একটা দলে এত রকম বৈচিত্র্য জমে থাকে কীভাবে? কারণ প্রতিটি প্রাণীর জিনোমে অতীতের নানা প্রজন্মের স্মৃতি ও সুপ্ত জিন লুকানো থাকে, যাকে বলে স্ট্যান্ডিং জেনেটিক ভেরিয়েশন।',
      'হঠাৎ বনের সব পাতা শুকিয়ে মরুভূমির বালু বা শরতের লাল পাতায় ভরে গেলে যদি দলের ১০০% পোকাই একই সবুজ রঙের হতো, তবে এক রাতেই পুরো প্রজাতি শেষ হয়ে যেত। শুরুর সেই মাত্র ২–৩টি বিরল পোকা যেন পুরো দলের জন্য জীবনবিমা হিসেবে কাজ করে।',
      'তবে শুরুতে সংখ্যালঘু হওয়ার ঝুঁকিও বিশাল! মাত্র দু-তিনটি পোকা থাকায় বংশবৃদ্ধির আগেই ওরা দুর্ঘটনায় মারা পড়লে পুরো জয়ী লাইনটাই প্রথম প্রজন্মে হারিয়ে যেতে পারে। তাই শুরুর অধ্যায়টা সব সময়ই টানটান উত্তেজনার।',
    ],
    realWorldReceiptTitleEn: 'Real-World Receipt: Oceanic Sticklebacks Invading Freshwater Lakes',
    realWorldReceiptTitleBn: 'বাস্তব প্রমাণ: সমুদ্র থেকে মিঠাপানির হ্রদে আসা স্টিকলব্যাক মাছ',
    realWorldReceiptEn:
      'When Ice Age glaciers melted and marine threespine stickleback fish got trapped in freshwater lakes, biologists wondered how they rapidly shed heavy armor plating in just decades. DNA sequencing revealed the low-armor Eda allele was already hiding at ~1% frequency as rare standing variation inside ocean populations.',
    realWorldReceiptBn:
      'বরফযুগ শেষে সমুদ্রের স্টিকলব্যাক মাছ মিঠাপানির হ্রদে আটকা পড়ার কয়েক দশকের মধ্যেই তাদের ভারী দেহবর্ম হালকা হয়ে যায়। ডিএনএ পরীক্ষায় দেখা গেল, হ্রদে আসার আগে থেকেই সমুদ্রের মাছেদের ভেতর ~১% হারে এই হালকা বর্মের জিন লুকানো ছিল।',
    whisperedRuleLabelEn: 'Back-Row Rule · Fisher’s Fundamental Theorem',
    whisperedRuleLabelBn: 'গোপন সূত্র · বৈচিত্র্যই গতি',
    whisperedRuleEn:
      'Rate of adaptive evolution is proportional to existing heritable genetic variance (Δp ≈ s p (1 - p)). Zero diversity at Generation 1 means zero adaptation speed.',
    whisperedRuleBn:
      'বিবর্তনের গতি নির্ভর করে বংশগত জেনেটিক বৈচিত্র্যের ওপর (Δp ≈ s p (1 - p))। শুরুতে বৈচিত্র্য শূন্য হলে নির্বাচনের করার মতো কিছুই হাতে থাকে না।',
    rumorBusterRumorEn: 'Rumor: "Populations only need one perfect, purebred genotype to thrive."',
    rumorBusterRumorBn: 'গুজব: "টিকে থাকার জন্য একটা দলের সবার একই রকম নিখুঁত জিন থাকা সবচেয়ে ভালো।"',
    rumorBusterTruthEn:
      'Pure genetic uniformity is an extinction trap. The weird ~7% outliers you barely noticed on stable days are the very individuals that rescue a species when the world changes.',
    rumorBusterTruthBn:
      'শতভাগ একরূপতা আসলে বিলুপ্তির ফাঁদ। সুদিনে যে ৭% অদ্ভুত পোকাকে অদরকারি মনে হয়, দুর্দিনে তারাই প্রজাতিটিকে বাঁচিয়ে তোলে।',
    relatedChapterId: 'evo-ch1',
    relatedChapterLabelEn: 'Explore Selection & Variation Chapter',
    relatedChapterLabelBn: 'বৈচিত্র্য ও নির্বাচন অধ্যায় পড়ো',
  },

  'contrasting-eaten': {
    id: 'contrasting-eaten',
    shortLabelEn: '2. Eaten by Contrast',
    shortLabelBn: '২. বেমানানরা শিকার',
    badgeEn: 'Act II · Differential Survival',
    badgeBn: 'দ্বিতীয় অঙ্ক · শিকারির চোখ',
    readMinutes: 3,
    titleEn: 'Predators Are Not Biologists: They Just Eat Whoever Pops Out Against the Floor',
    titleBn: 'পাখিরা জিনতত্ত্ব পড়ে না: পটভূমির সাথে যার রঙ মেলে না, তাকেই আগে ধরে খায়',
    subtitleEn: 'How visual contrast creates selective mortality s, turning camouflage into cold math.',
    subtitleBn: 'রঙের বৈসাদৃশ্য কীভাবে সিলেকশন চাপ তৈরি করে এবং পটভূমির সাথে মিশে যাওয়াকে টিকে থাকার চাবিকাঠি বানায়।',
    hookEn:
      'If you ever feel bad watching Leaf Green or Volcanic Slate beetles vanish in Act II of the simulation, remember: birds are not evil villains holding a grudge. They are hungry hunters taking the easiest snack on screen.',
    hookBn:
      'সিমুলেশনের দ্বিতীয় ধাপে বেমানান রঙের পোকাগুলোকে হারিয়ে যেতে দেখে মন খারাপ হলে মনে রাখবেন: পাখিগুলো কারো ওপর রাগ করে শিকার করছে না, তারা কেবল যে খাবারটা সবচেয়ে সহজে চোখে পড়ে, সেটাই বেছে নিচ্ছে।',
    teaParagraphsEn: [
      'When your forest floor shifts to Autumn Crimson leaves, Green, Tan, and Slate shells practically glow like neon billboards. Meanwhile, the rare Autumn Crimson beetles vanish into the background texture. A predator scanning the arena in real time spots three loud morphs for every one camouflaged beetle it notices.',
      'That uneven snacking rate is what selection coefficient s actually measures! When s = 0, predators close their eyes and grab blind (back to Genetic Drift). Crank s up, and mismatched colors pay a steep survival tax every single generation before they ever lay eggs.',
      'Switch habitats inside the arena (Leaf Canopy to Desert Sand to Basalt Ash) and watch the hero immediately become the target. No color is permanently "superior"; fitness depends 100% on the match between body and environment.',
    ],
    teaParagraphsBn: [
      'বনের মাটি যখন শরতের লাল পাতায় ঢেকে যায়, তখন সবুজ, বাদামি বা কালো পোকাগুলো দূর থেকেই যেন বিজ্ঞাপনের সাইনবোর্ডের মতো জ্বলজ্বল করে। অন্যদিকে লাল পোকাটি পাতার রঙের সাথে পুরোপুরি মিশে থাকে। ফলে শিকারি পাখির নজরে বেমানান পোকাগুলোই পড়ে সবার আগে।',
      'এই অসম শিকার হওয়ার হার থেকেই তৈরি হয় সিলেকশন সহগ s। যখন s = 0 থাকে, পাখি রঙ না দেখেই আন্দাজে ধরে (অর্থাৎ জেনেটিক ড্রিফট)। কিন্তু s বাড়ালেই ভুল রঙ পরা মানে প্রতি প্রজন্মে বংশবিস্তারের আগেই ধরা পড়ার চড়া দাম গোনা।',
      'সিমুলেশনে বাসস্থানটা বদলে সবুজ পাতা থেকে মরুভূমি বা কালো লাভায় নিয়ে দেখুন: গতকালের নায়ক এক মুহূর্তে শিকারির সহজ টার্গেট হয়ে যাবে! বিবর্তনে কোনো রঙই চিরস্থায়ীভাবে "সেরা" নয়; পরিবেশের সাথে মানিয়ে যাওয়াই আসল।',
    ],
    realWorldReceiptTitleEn: 'Real-World Receipt: Manchester Peppered Moths (H.B.D. Kettlewell & M. Majerus)',
    realWorldReceiptTitleBn: 'বাস্তব প্রমাণ: শিল্পবিপ্লবের ম্যানচেস্টারের পেপার্ড মথ',
    realWorldReceiptEn:
      'Before factories darkened English oak bark with soot in the 1800s, speckled pale peppered moths hid effortlessly while dark melanic mutants were eaten fast by birds. By 1895, 98% of Manchester moths were pitch dark. When Clean Air laws brought pale lichen back after 1970, birds ate the dark ones again and pale moths surged right back.',
    realWorldReceiptBn:
      '১৮০০ শতকের আগে ইংল্যান্ডের ওক গাছের হালকা ছালের সাথে মিশে থাকা সাদা পেপার্ড মথ নিরাপদ ছিল, আর কালো মথগুলো পাখি খেয়ে ফেলত। শিল্পবিপ্লবের ধোঁয়ায় গাছ কালো হয়ে গেলে ১৮৯৫ সালের মধ্যে ম্যানচেস্টারের ৯৮% মথ কালো হয়ে যায়! পরে দূষণ নিয়ন্ত্রণে গাছ আবার হালকা রঙ ফিরে পেলে পাখিরা কালোগুলোকে শিকার করতে থাকে এবং সাদা মথ আবার ফিরে আসে।',
    whisperedRuleLabelEn: 'Back-Row Rule · Context-Dependent Fitness',
    whisperedRuleLabelBn: 'গোপন সূত্র · পরিবেশ-নির্ভর যোগ্যতা',
    whisperedRuleEn:
      'Relative fitness w is never absolute. Flip the habitat background and w₁₁ vs w₂₂ trade places in a single generation.',
    whisperedRuleBn:
      'আপেক্ষিক যোগ্যতা (w) কখনোই স্থির বা চিরন্তন নয়। পরিবেশের পটভূমি বদলে গেলে আগের সেরা জিন পরের প্রজন্মেই অসুবিধাজনক হয়ে ওঠে।',
    rumorBusterRumorEn: 'Rumor: "Fitness means being the biggest, strongest, most aggressive fighter in the forest."',
    rumorBusterRumorBn: 'গুজব: "ফিটনেস বা যোগ্যতা মানে হলো বনের সবচেয়ে শক্তিশালী বা হিংস্র প্রাণী হওয়া।"',
    rumorBusterTruthEn:
      'In evolutionary biology, hiding silently on a matching leaf and leaving 5 grandchildren makes you infinitely "fitter" than a noisy giant who gets spotted by an owl.',
    rumorBusterTruthBn:
      'বিবর্তনের ভাষায় লড়াই করে জেতা নয়, বরং নিরাপদে লুকিয়ে থেকে বেশি সংখ্যক সুস্থ বংশধর রেখে যাওয়াই আসল ফিটনেস।',
    relatedChapterId: 'evo-ch1',
    relatedChapterLabelEn: 'Explore Natural Selection Mechanisms',
    relatedChapterLabelBn: 'প্রাকৃতিক নির্বাচনের কৌশল পড়ো',
  },

  'takeover-extinction': {
    id: 'takeover-extinction',
    shortLabelEn: '3. Takeover Sweep',
    shortLabelBn: '৩. সম্পূর্ণ দখল',
    badgeEn: 'Act III · Selective Sweep',
    badgeBn: 'তৃতীয় অঙ্ক · চূড়ান্ত দখল',
    readMinutes: 4,
    titleEn: 'How the 7% Underdog Quietly Took Over 100% of the Forest (No Mercy Left)',
    titleBn: 'কীভাবে মাত্র ৭% থেকে শুরু করা এক দল নীরবে বনের ১০০% রাজত্ব দখল করে নিল',
    subtitleEn: 'Compounding reproduction curves, S-shaped fixation, and why winning wipes out old diversity.',
    subtitleBn: 'চক্রবৃদ্ধি হারে বংশবৃদ্ধি, S-আকৃতির গ্রাফ এবং কেন একটির চূড়ান্ত জয়ে বাকি রঙগুলো ০% হয়ে যায়।',
    hookEn:
      'Do not blink between Generation 10 and Generation 40: compound interest works for DNA even harder than it works for Wall Street, turning a tiny edge into a clean 100% sweep.',
    hookBn:
      '১০ থেকে ৪০ প্রজন্মের মাঝখানে চোখ সরাবেন না: ব্যাংকের চক্রবৃদ্ধি সুদের চেয়েও দ্রুত কাজ করে ডিএনএ-র বংশবৃদ্ধি, যা সামান্য সুবিধাকেও কয়েক প্রজন্মেই ১০০% একচ্ছত্র আধিপত্যে বদলে দেয়।',
    teaParagraphsEn: [
      'Watch the live area chart inside the lab and you will notice an unmistakable S-curve. When the winning morph is very rare (near 5%), takeoff feels sluggish because there simply are not many parents carrying it yet. Once it hits the messy middle around 50%, diversity peaks and change shoots upward at maximum speed.',
      'Afterward, the runners-up face compounding starvation for breeding spots. Even if they escape predators half the time, fixed population space means every extra Autumn Crimson hatchling leaves one fewer seat for Leaf Green or Volcanic Slate. Within dozens of generations, the losing colors hit 0% and go locally extinct.',
      'And here is the twist biologists obsess over: a selective sweep actually erases genetic diversity in the short run! When one morph hits fixation (100%), the forest becomes uniform, ready for mutation and migration to slowly rebuild variation before the next environmental surprise hits.',
    ],
    teaParagraphsBn: [
      'ল্যাবের লাইভ গ্রাফটার দিকে তাকালে দেখবেন সেটা ঠিক ইংরেজি S অক্ষরের মতো এগোচ্ছে। জয়ী রঙ যখন খুব কম (~৫%) থাকে, তখন সংখ্যা ধীরে বাড়ে; কারণ ছানা দেওয়ার মতো মা-বাবা তখনো কম। কিন্তু একবার ৫০%-এর কাছাকাছি পৌঁছালেই বৈচিত্র্য সর্বোচ্চ হয় এবং পরিবর্তনের গতি রকেটের মতো উঠে যায়।',
      'এরপর হেরে যাওয়া রঙগুলোর জন্য প্রজন্মের পর প্রজন্ম টিকে থাকা অসম্ভব হয়ে পড়ে। সীমিত জায়গায় জয়ী রঙের প্রতিটি নতুন ছানা মানে অন্য রঙের একজনের জায়গা কমে যাওয়া। এভাবেই কয়েক ডজন প্রজন্মের ভেতর বেমানান রঙগুলো ০%-এ নেমে বিলুপ্ত হয়ে যায়।',
      'আর এখানেই মজার বৈপরীত্য: প্রাকৃতিক নির্বাচন কিন্তু শেষ ধাপে জেনেটিক বৈচিত্র্য কমিয়ে ১০০% একরূপতা তৈরি করে! এরপর আবার অনেক বছর ধরে নতুন মিউটেশন জমে দলটিকে ভবিষ্যতের অজানা পরিবর্তনের জন্য প্রস্তুত করতে থাকে।',
    ],
    realWorldReceiptTitleEn: 'Real-World Receipt: Adult Lactase Persistence & Delta-to-Omicron Sweeps',
    realWorldReceiptTitleBn: 'বাস্তব প্রমাণ: মানুষের ল্যাকটেজ জিন ও করোনার ওমিক্রন দখল',
    realWorldReceiptEn:
      'About 7,500–10,000 years ago, cattle herding turned adult milk digestion (lactase persistence) into a huge survival edge (~s = 0.05). Within roughly 300–400 generations, rare lactase-persistence alleles swept to ~98% across northern Europe. Modern viral sweeps happen even faster: Omicron swept close to 100% globally inside a single winter.',
    realWorldReceiptBn:
      'প্রায় ৭,৫০০ থেকে ১০,০০০ বছর আগে পশুপালন শুরু হওয়ার পর বড় বয়সে দুধ হজম করার জিন (ল্যাকটেজ পার্সিস্টেন্স) বিশাল সুবিধা এনে দেয়। মাত্র ৩০০–৪০০ প্রজন্মের ভেতর উত্তর ইউরোপে বিরল সেই জিন প্রায় ৯৮% মানুষের মধ্যে ছড়িয়ে পড়ে। আর ভাইরাসের ক্ষেত্রে ওমিক্রন তো এক শীতকালেই প্রায় ১০০% দখল নিয়ে নিয়েছিল।',
    whisperedRuleLabelEn: 'Back-Row Rule · 4/s Time-to-Fixation Rule of Thumb',
    whisperedRuleLabelBn: 'গোপন সূত্র · ৪/s সময়ে সম্পূর্ণ দখল',
    whisperedRuleEn:
      'For an additive beneficial allele with advantage s, rising from 10% to 90% takes roughly 4 / s generations. With s = 0.25, that dramatic sweep unfolds in ~16–25 generations.',
    whisperedRuleBn:
      'যদি কোনো উপকারী জিনের সুবিধা s হয়, তবে ১০% থেকে ৯০%-এ পৌঁছাতে সময় লাগে মোটামুটি 4 / s প্রজন্ম। যেমন s = 0.25 হলে মাত্র ১৬–২৫ প্রজন্মেই পুরো চিত্র বদলে যায়।',
    rumorBusterRumorEn: 'Rumor: "Positive selection makes populations permanently more genetically diverse."',
    rumorBusterRumorBn: 'গুজব: "পজিটিভ সিলেকশন সব সময় দলের ভেতর জেনেটিক বৈচিত্র্য আরও বাড়িয়ে দেয়।"',
    rumorBusterTruthEn:
      'Directional sweeps actually do the opposite at that locus: fixing one champion allele at 100% drives competing alleles to 0%, leaving mutation and balancing selection to restore variety later.',
    rumorBusterTruthBn:
      'একমুখী নির্বাচন আসলে ওই জিনের জায়গায় বৈচিত্র্য কমিয়ে দেয়: একটি জিনকে ১০০%-এ নিয়ে বাকিগুলোকে ০%-এ নামিয়ে আনে। পরে আবার নতুন মিউটেশন বৈচিত্র্য ফেরায়।',
    relatedChapterId: 'evo-ch1',
    relatedChapterLabelEn: 'Explore Selective Sweeps & Time Curves',
    relatedChapterLabelBn: 'সিলেক্টিভ সুইপ ও সময়ের গ্রাফ পড়ো',
  },
};
