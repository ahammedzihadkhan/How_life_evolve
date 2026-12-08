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
  coverImage?: string;
  coverCaptionEn?: string;
  coverCaptionBn?: string;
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
    id: 'kolkata-hotel-mystery-fact-vs-theory',
    date: '2026-12-08',
    readMinutes: 4,
    category: 'evolution',
    series: 'myth-vs-science',
    status: 'approved',
    authorName: 'Zihad Khan',
    coverImage: './blog-kolkata-mystery.jpg',
    coverCaptionEn:
      'A heritage Kolkata hotel evening mystery illustrating how evidence separates Fact, Hypothesis, and Theory.',
    coverCaptionBn:
      'কলকাতার হোটেল রহস্যের প্রচ্ছদ: প্রমাণ কীভাবে ফ্যাক্ট, হাইপোথিসিস ও তত্ত্বকে আলাদা করে।',
    title: 'A Detective Mystery in a Kolkata Hotel That Explains Facts, Hypotheses, and Evolutionary Theory',
    titleBn: 'কলকাতার হোটেলে এক সুন্দরীর মৃত্যু এবং বিজ্ঞান কীভাবে ফ্যাক্ট থেকে তত্ত্ব বানায়',
    excerpt:
      'For readers new to science: a detective story starting with a shoe label in a Kolkata hotel makes the difference between a scientific fact, a hypothesis, a theory, and evolution crystal clear.',
    excerptBn:
      'যাদের বিজ্ঞান সম্পর্কে ধারণা কম তাদের জন্য একটি সহজ গোয়েন্দা গল্প: কলকাতার হোটেলে জুতোর এক সূত্র ধরে পুলিশি তদন্তের ভেতর দিয়েই বুঝে নিন ফ্যাক্ট, হাইপোথিসিস, তত্ত্ব এবং বিবর্তনের আসল অর্থ।',
    paragraphs: [
      '(Written for readers who are new to science.) In a renowned hotel in Kolkata, the lifeless body of a young woman is recovered. Police find no ID card on her, and facial recognition against national databases turns up nothing. Suddenly, a sharp-eyed officer notices a label inside her shoe: "Made in Bangladesh." Following that clue, investigators deduce she may have traveled from Bangladesh, and further checks confirm that this is true: she was indeed a resident of Bangladesh.',
      'Now the main question becomes how she arrived and died in that Kolkata hotel. In step 1, one officer notices the newly launched Dhaka-Kolkata "Kamala Rocket" steamer arrived three days earlier, the hotel sits right by the launch ghat, and there is mud on her shoes. That sounds plausible, yet lacks solid proof, so it is a hypothesis. It is soon overturned when hotel logs show she checked in four days earlier accompanied by a gentleman.',
      'In step 2, Kolkata Police coordinate with the Bangladesh Embassy, match her fingerprints and photo to national records, and confirm she flew in from Bangladesh ten days earlier aboard a US-Bangla flight with her husband. Interviews with friends reveal a relationship conflict, and her husband is missing, pointing to an initial theory backed by some evidence yet still incomplete. In step 3, deeper records show they left for Chennai two days after arriving, where she allegedly killed her husband and returned alone to Kolkata, refining earlier assumptions into a revised theory that closes earlier gaps while investigation continues.',
      'That the woman came from Bangladesh is a verified Fact. Evolution works the exact same way: evolution itself is a Fact supported by vast evidence across the fossil record, genetics, biogeography, and direct observation. Scientists propose hypotheses and build overarching theories to explain how it happened, constantly refining them as new evidence emerges until a comprehensive, well-tested theory stands.',
    ],
    paragraphsBn: [
      '(যাদের বিজ্ঞান সম্পর্কে ধারণা কম তাদের জন্য) কলকাতার একটি বিখ্যাত হোটেলে এক অপরূপা নারীর নিথর দেহ উদ্ধার করা হয়। পুলিশ তদন্ত করে তার কোনো আইডি প্রুফ খুঁজে পায় না এবং জাতীয় ডেটাবেসে ছবি মিলিয়েও ব্যর্থ হয়। হঠাৎ একজন সতর্ক পুলিশ কর্মকর্তা লক্ষ্য করেন তার জুতায় লেখা "Made in Bangladesh"। এই সূত্র ধরে তারা অনুমান করেন যে মহিলাটি সম্ভবত বাংলাদেশ থেকে এসেছিলেন, এবং তদন্তে জানা যায় ধারণাটি সঠিক ছিল; তিনি আসলেই বাংলাদেশের একজন বাসিন্দা ছিলেন।',
      '১. এক পুলিশ কর্মকর্তা ধারণা করলেন, ঢাকা-কলকাতা স্টিমার সার্ভিস নতুন করে চালু হয়েছে। তিন দিন আগেই ঢাকা থেকে প্রথম "কমলা রকেট" স্টিমার কলকাতা এসেছে, হোটেলটিও লঞ্চ ঘাটের ঠিক কাছেই অবস্থিত, আর মেয়েটির জুতায় কাদামাটিও পাওয়া গেছে। তবে দ্রুতই তার এই ধারণা সম্পূর্ণ ভুল প্রমাণিত হলো যখন বেরিয়ে আসে চার দিন আগে এক ভদ্রলোকের সাথে তিনি এই হোটেলে আসেন।',
      '২. কলকাতা পুলিশ বাংলাদেশ দূতাবাসের সাথে যোগাযোগ করে ছবি ও আঙুলের ছাপ বাংলাদেশের ন্যাশনাল রেকর্ডের সাথে মিলিয়ে নিশ্চিত হয় যে তিনি বাংলাদেশি এবং দশ দিন আগে ইউএস-বাংলা বিমানে চড়ে স্বামীর সাথে কলকাতায় রওনা হয়েছিলেন। পরিবার ও বন্ধুদের সূত্রে জানা যায় তাদের মধ্যে সম্পর্কজনিত সমস্যা চলছিল এবং স্বামীরও খোঁজ মিলছে না। ৩. আরও তদন্তে জানা যায় দশ দিন আগে কলকাতায় আসলেও দুই দিন পরেই তারা চেন্নাই চলে যান, সেখানে স্বামীকে হত্যা করে তিনি একাই কলকাতায় ফিরে আসেন।',
      'এই যে মেয়েটি বাংলাদেশি এবং বাংলাদেশ থেকে কলকাতায় এসেছে, এটা সত্য ও একটি ফ্যাক্ট। কীভাবে এসেছে তা নিয়ে প্রথমটি হাইপোথিসিস, দ্বিতীয়টি প্রাথমিক তত্ত্ব এবং তৃতীয়টি হলো সংশোধিত তত্ত্ব। ঠিক একইভাবে বিবর্তন একটি ফ্যাক্ট যা জীবাশ্ম রেকর্ড, জিনগত তথ্য, ভৌগোলিক বিতরণ এবং পর্যবেক্ষণযোগ্য প্রমাণ দ্বারা সমর্থিত; আর বিজ্ঞানীরা নতুন প্রমাণের ভিত্তিতে বিবর্তন ব্যাখ্যাকারী তত্ত্বগুলো ক্রমাগত পরিমার্জন করে চলেছেন। (এক্সপার্টরা সংশোধন করে দিবেন)',
    ],
    blocks: [
      {
        id: 'khm-intro-note',
        type: 'paragraph',
        contentEn: '(Written especially for readers who have little background in formal science.)',
        contentBn: '(যাদের বিজ্ঞান সম্পর্কে ধারণা কম তাদের জন্য)',
      },
      {
        id: 'khm-h1',
        type: 'heading',
        contentEn: 'A Mysterious Death Inside a Kolkata Hotel',
        contentBn: 'কলকাতার হোটেলে এক সুন্দরীর মৃত্যু!',
      },
      {
        id: 'khm-p1',
        type: 'paragraph',
        contentEn:
          'Inside a famous hotel in Kolkata, the lifeless body of a young woman is discovered. Police search her room and find no ID cards, and matching her photograph against national databases fails. Suddenly, an observant police officer notices "Made in Bangladesh" stamped on her shoes. Following that lead, detectives suspect the woman may have traveled from Bangladesh. Subsequent checks confirm that this lead was right: the woman really was a resident of Bangladesh.',
        contentBn:
          'কলকাতার একটি বিখ্যাত হোটেলে এক অপরূপা নারীর lifeless body উদ্ধার করা হয়। পুলিশ তদন্ত করে তার কোনো আইডি প্রুফ খুঁজে পায় না। জাতীয় ডেটাবেসে তার ছবি মিলিয়েও ব্যর্থ হয়। হঠাৎ, একজন সতর্ক পুলিশ কর্মকর্তা লক্ষ্য করেন তার জুতায় "Made in Bangladesh" লেখা। এই সূত্র ধরে তারা অনুমান করে যে মহিলাটি সম্ভবত বাংলাদেশ থেকে এসেছিলেন। তদন্তে জানা যায় যে ধারণাটি সঠিক ছিল, মহিলাটি আসলেই বাংলাদেশের একজন বাসিন্দা ছিলেন।',
      },
      {
        id: 'khm-p2',
        type: 'paragraph',
        contentEn:
          'Yet how did she die in that Kolkata hotel? That is now the central question, and police launch a rigorous investigation to uncover the mystery.',
        contentBn:
          'কিন্তু তিনি কলকাতার হোটেলে কীভাবে মারা গেলেন? এটিই এখন প্রধান প্রশ্ন। পুলিশ জোর তদন্ত শুরু করেছে মৃত্যুর রহস্য উন্মোচন করতে।',
      },
      {
        id: 'khm-h-clues',
        type: 'heading',
        contentEn: 'Three Stages of Evidence Inside the Police Investigation',
        contentBn: 'তদন্তের তিন ধাপ এবং পরিবর্তিত ধারণা',
      },
      {
        id: 'khm-p-step1',
        type: 'paragraph',
        contentEn:
          '1. One officer guesses that because the Dhaka-Kolkata steamer service recently resumed, the first "Kamala Rocket" steamer arrived three days ago in all the headlines, the hotel stands right beside the launch terminal, and mud clings to her shoes, she probably arrived by river boat. Yet who was she with, and what was the motive? Very quickly this initial guess is disproved: hotel records reveal she arrived four days earlier accompanied by a gentleman.',
        contentBn:
          '১. এক পুলিশ কর্মকর্তা ধারণা করলেন, ঢাকা-কলকাতা স্টিমার সার্ভিস নতুন করে চালু হয়েছে। তিন দিন আগেই ঢাকা থেকে প্রথম "কমলা রকেট" স্টিমার কলকাতা এসেছে, তা আমরা সকলেই খবরের শিরোনামে দেখেছি। আবার হোটেলটিও লঞ্চ ঘাটের ঠিক কাছে অবস্থিত। মেয়েটির জুতায় কাদামাটিও পাওয়া গেছে। তাই ধারণা করা যেতে পারে, হয়তো সে লঞ্চ করেই এসেছে। কিন্তু কার সাথে এসেছিল এবং খুনের কারণ কী? দ্রুতই তার এই ধারণা সম্পূর্ণ ভুল প্রমাণিত হলো। তদন্তে বেরিয়ে আসে চার দিন আগে একজন ভদ্রলোকের সাথে তিনি এই হোটেলে আসেন।',
      },
      {
        id: 'khm-p-step2',
        type: 'paragraph',
        contentEn:
          '2. Kolkata Police coordinate with the Bangladesh Embassy, cross-check her photograph and fingerprints against Bangladesh national records, and confirm both her identity and that she flew out of Dhaka ten days ago on a US-Bangla flight with her husband. Family and friends report she was seeing another man and that tensions were rising over it, while her husband cannot be traced. Suspicion now turns toward her husband.',
        contentBn:
          '২. কলকাতা পুলিশ বাংলাদেশ দূতাবাসের সাথে যোগাযোগ করে বিভিন্ন তথ্য, তার ছবি, আঙুলের ছাপ বাংলাদেশের ন্যাশনাল রেকর্ডের সাথে মিলিয়ে নিশ্চিত হয় যে সে বাংলাদেশি এবং দশ দিন আগে US Bangla বিমানে চেপে তার স্বামীর সাথে কলকাতার উদ্দেশ্যে রওনা দেয়। মেয়েটির পরিবার ও বন্ধুদের সূত্র ধরে জানা গেল যে, তার অন্য এক ছেলের সাথে সম্পর্ক ছিল এবং এই বিষয়টি নিয়ে তাদের মধ্যে সমস্যা চলছিল। এদিকে তার স্বামীর সন্ধান পাওয়া যাচ্ছে না। এখন পুলিশের সন্দেহ চলে যায় তার স্বামীর দিকে।',
      },
      {
        id: 'khm-p-step3',
        type: 'paragraph',
        contentEn:
          '3. Further investigation reveals that although the couple landed in Kolkata ten days ago, they traveled on to Chennai two days later. There she murdered her husband and returned alone to Kolkata. Why did she come back to Kolkata, and who killed her there? The investigation remains open.',
        contentBn:
          '৩. তদন্তে জানা গেল যে, তারা দশ দিন আগে কলকাতা আসলেও দুই দিন পরেই তারা চেন্নাই চলে যান। সেখানে তিনি তার স্বামীকে হত্যা করেন এবং একা কলকাতায় ফিরে আসেন। সে কেনই বা আবার কলকাতা আসলেন আর তাকে কেন কে হত্যা করল?',
      },
      {
        id: 'khm-h-science',
        type: 'heading',
        contentEn: 'How This Mystery Mirrors Fact, Hypothesis, and Theory in Evolution',
        contentBn: 'ফ্যাক্ট, হাইপোথিসিস, তত্ত্ব এবং বিবর্তনের সম্পর্ক',
      },
      {
        id: 'khm-p-mapping',
        type: 'paragraph',
        contentEn:
          'That the young woman was Bangladeshi and traveled from Bangladesh to Kolkata is undeniable truth: that is a Fact. Yet three explanations emerged for how she arrived and died. The first was a plausible guess without supporting evidence, making it a Hypothesis. The second was an initial Theory, more reasoned and backed by airline and embassy evidence, yet still unable to explain the whole puzzle. The third is a Revised Theory that resolves the gaps of the second on the basis of stronger evidence, while detectives continue searching for the final pieces.',
        contentBn:
          'এই যে মেয়েটি বাংলাদেশি এবং সে বাংলাদেশ থেকে কলকাতায় এসেছে, এটা সত্য এবং এটা হচ্ছে ফ্যাক্ট। কিন্তু সে কীভাবে কলকাতায় এসেছে, সেটা নিয়ে তিন ধরনের ব্যাখ্যা দাঁড়িয়েছে। প্রথমটি একটা অনুমান, যা যুক্তিসঙ্গত হলেও এর স্বপক্ষে কোনো প্রমাণ নেই, তাই এটি একটি হাইপোথিসিস। দ্বিতীয়টি তত্ত্ব, যা প্রথম ধারণার চেয়ে বেশি যুক্তিসঙ্গত এবং কিছু প্রমাণ পাওয়া গেলেও ঘটনাটির সম্পূর্ণ ব্যাখ্যা দিতে পারে না। তৃতীয় ধারণাটি হলো সংশোধিত তত্ত্ব, বিভিন্ন প্রমাণের ভিত্তিতে যা দ্বিতীয় তত্ত্বের সীমাবদ্ধতাগুলো দূর করে। ঘটনাটির রহস্য উদঘাটনে তদন্ত চলমান।',
      },
      {
        id: 'khm-p-evo',
        type: 'paragraph',
        contentEn:
          'Evolution is a Fact supported by overwhelming evidence from the fossil record, genetics, the geographic distribution of organisms, and directly observed evolutionary change. To explain how evolution occurred, scientists propose hypotheses and build scientific theories that fit together coherently and are continually refined with new discoveries. Just as in this police investigation, scientific explanations grow and sharpen as fresh clues arrive until the full picture stands as an established theory. (Feedback and corrections from science experts are warmly welcome.)',
        contentBn:
          'বিবর্তন একটি ফ্যাক্ট যা প্রচুর প্রমাণ দ্বারা সমর্থিত। জীবাশ্ম রেকর্ড, জিনগত তথ্য, জীবের ভৌগোলিক বিতরণ এবং পর্যবেক্ষণযোগ্য বিবর্তনসহ বিভিন্ন উৎস থেকে এই প্রমাণ পাওয়া যায়। বিবর্তন কীভাবে ঘটেছে তা ব্যাখ্যা করার জন্য বিজ্ঞানীরা বিভিন্ন হাইপোথিসিস এবং তত্ত্ব তৈরি করেছেন। এই তত্ত্বগুলো একে অপরের সাথে সামঞ্জস্যপূর্ণ এবং ক্রমাগত নতুন তথ্য দ্বারা পরিমার্জিত হচ্ছে। এটি আমাদের মনে করিয়ে দেয় যে তথ্য এবং প্রমাণের ভিত্তিতে ধারণা ও তত্ত্ব তৈরি হয় এবং সেগুলো সময়ের সাথে সাথে পরিবর্তিত হতে পারে। যেমন এই তদন্তে দেখা যাচ্ছে, বিভিন্ন প্রমাণ ও সূত্রের ভিত্তিতে নানা ধারণা ও তত্ত্ব উঠে আসছে এবং সেগুলো ক্রমাগত পরিমার্জিত হচ্ছে। এক পর্যায়ে গিয়ে হত্যাকাণ্ডের আসামি ও কারণ উদঘাটন হলে সেটি তখন প্রতিষ্ঠিত তত্ত্বে পরিণত হবে। (এক্সপার্টরা সংশোধন করে দিবেন)',
      },
    ],
    references: [
      'National Academy of Sciences & Institute of Medicine (2008). Science, Evolution, and Creationism (Fact vs. Hypothesis vs. Theory).',
      'UC Berkeley Museum of Paleontology. Understanding Science: How Science Works and What Counts as a Theory.',
    ],
    referenceUrls: [
      'https://nap.nationalacademies.org/catalog/11876/science-evolution-and-creationism',
      'https://undsci.berkeley.edu/understanding-science-101/how-science-works/',
    ],
    relatedChapterId: 'evo-ch1',
    relatedLabel: 'Ch 01: Darwin & Natural Selection',
    relatedLabelBn: 'অধ্যায় ০১: ডারউইন ও প্রাকৃতিক নির্বাচন',
    tags: ['Fact vs Theory', 'Hypothesis', 'Scientific Method', 'Beginner Guide'],
    tagsBn: ['ফ্যাক্ট বনাম তত্ত্ব', 'হাইপোথিসিস', 'বৈজ্ঞানিক পদ্ধতি', 'সহজ বিবর্তন'],
  },
  {
    id: 'neanderthal-vs-sapiens-3d-skeleton',
    date: '2026-12-07',
    readMinutes: 6,
    category: 'evolution',
    series: 'paper-breakdowns',
    status: 'approved',
    authorName: 'Zihad Khan · Osteology Lab',
    coverImage: './specimens/neanderthal-vs-sapiens-skeletons.jpg',
    coverCaptionEn:
      'Mounted skeleton comparison of Homo sapiens (left) vs. Homo neanderthalensis composite (right), Photo: Wapondaponda via Wikimedia Commons (CC BY-SA 3.0).',
    coverCaptionBn:
      'Homo sapiens (বামে) ও Homo neanderthalensis (ডানে) পূর্ণাঙ্গ কঙ্কাল প্রদর্শনী · আলোকচিত্র: Wapondaponda (CC BY-SA 3.0)।',
    title: '3D Kebara 2 Reconstruction: How Neanderthal Skeletons Compare With Homo sapiens',
    titleBn: '৩ডি কেবারা ২ ও নিয়ান্ডারথাল কঙ্কাল: মানুষের সাথে কোথায় মিল ও কোথায় অমিল?',
    excerpt:
      'CT reconstructions of the Kebara 2 thorax overturn old hunched stereotypes: spin a 3D interactive comparator showing why Neanderthals had wider bell-shaped ribcages, compact limbs, and larger average brains.',
    excerptBn:
      '২০১৮ সালের ৩ডি সিটি স্ক্যান গবেষণা পুরোনো কুঁজো ভুল ধারণা বদলে দিয়েছে: লাইভ ৩ডি কঙ্কালে ঘুরিয়ে দেখুন নিয়ান্ডারথালদের প্রশস্ত বক্ষপিঞ্জর, খাটো হাত-পা এবং বড় মস্তিষ্ক-খোল।',
    paragraphs: [
      'For decades after early fossil discoveries, popular illustrations mistakenly depicted Homo neanderthalensis as hunched and stooped. High-resolution 3D virtual CT reconstruction of the Kebara 2 thorax (Gomez-Olivencia et al., 2018) demonstrated that Neanderthals stood completely upright with their upper spine set deeper inside a wider, bell-shaped lower ribcage.',
      'This expansive lower chest and horizontal rib orientation favored deep diaphragmatic breathing, supplying high oxygen volume for a muscular, high-energy ~78 kg cold-adapted build (Bergmann and Allen ecogeographic rules). Notice their shorter forearms (brachial index ~73.5%) and shorter shins (crural index ~78.5%) alongside bowed, thick-walled femora.',
      '[lab:neanderthal-3d]',
      'Genomic sequencing reveals that Homo neanderthalensis and Homo sapiens diverged roughly 550 to 765 thousand years ago yet share 99.7% DNA identity, with Eurasian admixture events around 50 to 60 thousand years ago leaving 1 to 4% Neanderthal ancestry in non-African people today.',
    ],
    paragraphsBn: [
      'আধুনিক ৩ডি সিটি স্ক্যানের আগে অনেকে নিয়ান্ডারথালদের ভুল করে কুঁজো হিসেবে আঁকতেন। কিন্তু ২০১৮ সালে কেবারা ২ (Kebara 2) জীবাশ্মের ৩ডি পুনর্গঠন প্রমাণ করেছে যে নিয়ান্ডারথালরা সোজা হয়েই দাঁড়াত এবং তাদের মেরুদণ্ড বক্ষপিঞ্জরের ভেতরের দিকে ঢোকানো ছিল।',
      'নিচের দিক চওড়া বক্ষপিঞ্জর ডায়াফ্রামের মাধ্যমে গভীর শ্বাস নিতে সাহায্য করত, যা তাদের ভারী (~৭৮ কেজি) শীতপ্রধান দেহের বিপুল অক্সিজেন চাহিদা মেটাত। অ্যালেন ও বার্গম্যানের নিয়ম অনুযায়ী তাদের হাত-পায়ের নিচের অংশ ছিল ছোট ও মজবুত এবং ফিমার হাড় ছিল সামান্য বাঁকানো।',
      '[lab:neanderthal-3d]',
      'জিনোম গবেষণায় দেখা গেছে হোমো নিয়ান্ডারথালেনসিস ও হোমো স্যাপিয়েন্সের DNA-তে ৯৯.৭% মিল রয়েছে এবং আজকের অ-আফ্রিকান মানুষের জিনোমেও প্রায় ১ থেকে ৪% নিয়ান্ডারথাল ডিএনএ টিকে আছে।',
    ],
    references: [
      'Gomez-Olivencia, A., et al. (2018). 3D virtual reconstruction of the Kebara 2 Neandertal thorax. Nature Communications, 9, 4387.',
      'Sawyer, G. J., & Maley, B. (2005). Neanderthal reconstructed. The Anatomical Record Part B, 283B(1), 23-31.',
      'Green, R. E., et al. (2010). A draft sequence of the Neandertal genome. Science, 328(5979), 710-722.',
    ],
    referenceUrls: [
      'https://www.nature.com/articles/s41467-018-06803-z',
      'https://anatomypubs.onlinelibrary.wiley.com/doi/10.1002/ar.b.20057',
      'https://humanorigins.si.edu/evidence/human-fossils/species/homo-neanderthalensis',
    ],
    relatedChapterId: 'evo-ch4',
    relatedLabel: 'Ch 04: Phylogenetic Trees',
    relatedLabelBn: 'অধ্যায় ০৪: বিবর্তন বৃক্ষ',
    tags: ['Homo neanderthalensis', 'Kebara 2', '3D Anatomy', 'Osteology'],
    tagsBn: ['নিয়ান্ডারথাল', 'কেবারা ২', '৩ডি কঙ্কাল', 'মানব বিবর্তন'],
  },
  {
    id: 'ecoli-long-term-evolution-experiment',
    date: '2026-12-08',
    readMinutes: 9,
    category: 'evolution',
    series: 'evolution-in-real-life',
    status: 'approved',
    authorName: 'Zihad Khan · Wikipedia Archive',
    title: 'Inside the E. coli Long-Term Evolution Experiment From 1988 to 80,000 Generations',
    titleBn: '১৯৮৮ থেকে ৮০,০০০ প্রজন্ম ধরে চলা ই. কোলাই লং-টার্ম ইভোলিউশন পরীক্ষা',
    excerpt:
      'Started by Richard Lenski in 1988 across 12 asexual E. coli flasks, the LTEE has tracked power-law fitness gains, hypermutators, de novo proto-genes, and Cit+ innovation past 80,000 generations.',
    excerptBn:
      '১৯৮৮ সালের ২৪ ফেব্রুয়ারি রিচার্ড লেনস্কির শুরু করা ১২টি ফ্লাস্কের ই. কোলাই পরীক্ষা ৮০,০০০ প্রজন্ম ছাড়িয়ে গেছে। এতে ফিটনেস বৃদ্ধি, মিউটেশন ঘড়ি এবং অ্যারোবিক সাইট্রেট খাওয়ার নতুন বৈশিষ্ট্যের উদ্ভব হাতে-কলমে ধরা পড়েছে।',
    paragraphs: [
      'Begun by Richard Lenski on 24 February 1988 at UC Irvine and continued at Michigan State University and UT Austin under Jeffrey Barrick, the E. coli long-term evolution experiment (LTEE) tracks 12 initially identical asexual populations (Ara-1 to Ara-6 and Ara+1 to Ara+6) grown daily in glucose-limited DM25 medium.',
      'By August 2024 the populations surpassed 80,000 generations. All 12 lines grew ~70% faster by 20,000 generations, evolved larger and rounder cells, and showed unbounded power-law fitness gains through 60,000 generations, while six populations independently evolved hypermutator DNA repair defects.',
      '[lab:ltee]',
      'Around generation 31,500 to 33,127, population Ara-3 evolved aerobic citrate utilization (Cit+) via a 2,933-bp tandem duplication placing the silent citT antiporter gene under the aerobic rnk promoter, illustrating potentiation, actualization, and refinement.',
    ],
    paragraphsBn: [
      '১৯৮৮ সালের ২৪ ফেব্রুয়ারি রিচার্ড লেনস্কি UC Irvine-এ ১২টি অভিন্ন অযৌন E. coli পপুলেশন (REL606 থেকে Ara-1..6 এবং REL607 থেকে Ara+1..6) নিয়ে LTEE শুরু করেন। ২০২৪ সালের আগস্টে পরীক্ষাটি ৮০,০০০ প্রজন্ম অতিক্রম করেছে।',
      'সবগুলো ফ্লাস্কেই কোষের আকার ও ফিটনেস বেড়েছে, ২০,০০০ প্রজন্মে বৃদ্ধির হার ~৭০% দ্রুত হয়েছে এবং ৬০,০০০ প্রজন্ম পর্যন্ত পাওয়ার-ল মডেলের অসীম ফিটনেস উন্নতি দেখা গেছে। ৬টি ফ্লাস্কে DNA মেরামত ব্যবস্থা নষ্ট হয়ে উচ্চ মিউটেশন হার দেখা দিয়েছে।',
      '[lab:ltee]',
      '৩১,৫০০ থেকে ৩৩,১২৭ প্রজন্মের মধ্যে Ara-3 ফ্লাস্ক অক্সিজেনের উপস্থিতিতে সাইট্রেট ব্যবহার করার ক্ষমতা (Cit+) অর্জন করে। ২,৯৩৩ বেস পেয়ারের একটি ট্যান্ডেম ডুপ্লিকেশনের মাধ্যমে citT জিনটি অ্যারোবিক rnk প্রমোটারের নিয়ন্ত্রণে চলে আসে।',
    ],
    blocks: [
      {
        id: 'ltee-video-veritasium',
        type: 'video',
        url: 'https://www.youtube.com/watch?v=w4sLAQvEH-M&t=598s',
        contentEn:
          'Veritasium documentary ("The Longest-Running Evolution Experiment", cued to 9:58) explaining Lenski and Blounts Ara-3 citrate discovery and the frozen fossil record.',
        contentBn:
          'Veritasium ভিডিও তথ্যচিত্র ("The Longest-Running Evolution Experiment", ৯:৫৮ থেকে শুরু), যেখানে লেনস্কির হিমায়িত ফসিল রেকর্ড এবং Ara-3 সাইট্রেট আবিষ্কার দেখানো হয়েছে।',
      },
      {
        id: 'ltee-h-overview',
        type: 'heading',
        contentEn: 'From 24 February 1988 to Over 80,000 Generations',
        contentBn: '১৯৮৮ সালের ২৪ ফেব্রুয়ারি থেকে ৮০,০০০-এর বেশি প্রজন্মের যাত্রা',
      },
      {
        id: 'ltee-p-overview',
        type: 'paragraph',
        contentEn:
          'The E. coli long-term evolution experiment (LTEE) was launched by Richard Lenski at the University of California, Irvine on 24 February 1988, expanded for decades at Michigan State University, and is now overseen by Jeffrey Barrick (who led the 75,000-generation transfer at UT Austin in June 2022, surpassed 80,000 generations in August 2024, and brought the populations back to Michigan State University in August 2025). Lenski carried out the 10,000th daily transfer on March 13, 2017, and only paused briefly when populations exceeded 73,000 generations in early 2020 during COVID-19 before reviving frozen stocks.',
        contentBn:
          'E. coli লং-টার্ম ইভোলিউশন এক্সপেরিমেন্ট (LTEE) ১৯৮৮ সালের ২৪ ফেব্রুয়ারি রিচার্ড লেনস্কি UC Irvine-এ শুরু করেন, পরে দীর্ঘদিন মিশিগান স্টেট ইউনিভার্সিটিতে চালান এবং ২০২২ সালের জুনে ৭৫,০০০ প্রজন্মের পর থেকে জেফরি ব্যারিক এটি পরিচালনা করছেন। ২০২৪ সালের আগস্টে পরীক্ষাটি ৮০,০০০ প্রজন্ম পার করে এবং ২০২৫ সালের আগস্টে ব্যারিক মিশিগান স্টেট ইউনিভার্সিটিতে ল্যাবটি ফিরিয়ে আনেন।',
      },
      {
        id: 'ltee-h-methods',
        type: 'heading',
        contentEn: 'Experimental Approach, DM25 Medium, and Frozen Fossil Record',
        contentBn: 'পরীক্ষার পদ্ধতি, DM25 মিডিয়াম ও হিমায়িত ফসিল রেকর্ড',
      },
      {
        id: 'ltee-p-methods',
        type: 'paragraph',
        contentEn:
          'Lenski chose an asexual E. coli B ancestor lacking plasmids and prophages so evolution proceeds strictly through mutation, genetic drift, and natural selection. Six populations started from REL606 (Ara-1 through Ara-6, red colonies on Tetrazolium Arabinose plates) and six from an Ara+ point mutant REL607 (Ara+1 through Ara+6, white-to-pink colonies). Every day, 1% of each 37 C culture is transferred to fresh DM25 minimal medium containing only 25 mg/L glucose (~500 million ancestor cells max, yielding 6.64 doublings per day) plus an 11x concentration of citrate originally included for iron acquisition. Samples are frozen in glycerol every 500 generations (75 days) as a living "frozen fossil record" that lets scientists directly race evolved clones against their ancestors.',
        contentBn:
          'লেনস্কি এমন একটি অযৌন E. coli B স্ট্রেইন বেছে নেন যাতে কোনো প্লাজমিড বা প্রোফাজ ছিল না, ফলে বিবর্তন কেবল মিউটেশন, জেনেটিক ড্রিফট এবং প্রাকৃতিক নির্বাচনের মাধ্যমেই ঘটে। REL606 (Ara-1 থেকে Ara-6, লাল কলোনি) এবং REL607 (Ara+1 থেকে Ara+6, সাদা/গোলাপি কলোনি) থেকে ১২টি ফ্লাস্ক শুরু হয়। প্রতিদিন ১% ব্যাকটেরিয়া তাজা DM25 মিডিয়ামে (মাত্র ২৫ মি.গ্রা./লি. গ্লুকোজ ও ১১ গুণ বেশি সাইট্রেট) স্থানান্তর করা হয়, যা দিনে ৬.৬৪ প্রজন্ম তৈরি করে। প্রতি ৫০০ প্রজন্ম (৭৫ দিন) পরপর নমুনা গ্লিসারলে হিমায়িত করে জীবন্ত "ফসিল রেকর্ড" তৈরি করা হয়।',
      },
      {
        id: 'ltee-lab-embed',
        type: 'paragraph',
        contentEn: '[lab:ltee]',
        contentBn: '[lab:ltee]',
      },
      {
        id: 'ltee-h-fitness',
        type: 'heading',
        contentEn: 'Power-Law Fitness Gains, Larger Cells, and Hypermutator Clocks',
        contentBn: 'পাওয়ার-ল ফিটনেস উন্নতি, বড় কোষ এবং হাইপারমিউটেটর জিনোম',
      },
      {
        id: 'ltee-p-fitness',
        type: 'paragraph',
        contentEn:
          'All 12 lines adapted rapidly at first and ~70% faster growth than the ancestor by 20,000 generations. A landmark 2013 study by Wiser et al. and follow-up assays through 60,000 generations (2015) revealed that relative fitness follows an unbounded power-law trajectory rather than leveling off at a plateau. Meanwhile, all populations evolved larger, more rounded cells (linked to a penicillin-binding protein mutation trading higher growth against osmotic stress). Six of the twelve lines independently evolved defects in DNA repair (hypermutators). In Ara-1 (Barrick et al., 2009), genome sequencing showed fewer than 100 fixed point mutations in the first 20,000 generations accumulating linearly like a molecular clock, while a 2024 genomic analysis also detected candidate cases of de novo proto-gene birth from previously non-coding DNA.',
        contentBn:
          'সবগুলো ১২টি ফ্লাস্কই ২০,০০০ প্রজন্মের মধ্যে আদি স্ট্রেইনের চেয়ে ~৭০% দ্রুত বর্ধনশীল হয়ে ওঠে। ওয়াইজার এট অল (২০১৩, ২০১৫)-এর ৬০,০০০ প্রজন্মের গবেষণায় দেখা গেছে, ফিটনেস বৃদ্ধি কোনো নির্দিষ্ট সীমায় থেমে যায়নি বরং পাওয়ার-ল মডেল মেনে অবিরাম বাড়ছে। পাশাপাশি সবগুলো ফ্লাস্কের কোষ আকারে বড় ও গোলাকার হয়েছে এবং অর্ধেক ফ্লাস্কে (৬টি) DNA মেরামত ত্রুটিপূর্ণ হয়ে হাইপারমিউটেটর তৈরি হয়েছে। ২০২৪ সালের পূর্ণ জিনোম বিশ্লেষণে আগে কোডিং ছিল না এমন DNA থেকে নতুন প্রোটো-জিন সৃষ্টির প্রাথমিক প্রমাণও মিলেছে।',
      },
      {
        id: 'ltee-h-ecotypes',
        type: 'heading',
        contentEn: 'Metabolic Decay, Ara-2 Cross-Feeding Ecotypes, and Historical Contingency',
        contentBn: 'বিপাকীয় বিশেষায়ন, Ara-2 সহাবস্থান এবং ইতিহাসের প্রভাব',
      },
      {
        id: 'ltee-p-ecotypes',
        type: 'paragraph',
        contentEn:
          'While early work (Cooper & Lenski, 2000) reported decay in unused metabolic pathways after 20,000 generations, later assays by Leiby & Marx attributed much of that loss to neutral mutation accumulation rather than pure trade-offs. In population Ara-2, two distinct colony lineages, Small (S) and Large (L), diverged before generation 6,000 and stably coexisted for tens of thousands of generations because L grows faster on glucose while S specializes during stationary phase.',
        contentBn:
          'Ara-2 পপুলেশনে ৬,০০০ প্রজন্মের আগেই স্মল (S) এবং লার্জ (L) নামে দুটি আলাদা কলোনি ধারা তৈরি হয় এবং স্থায়ীভাবে সহাবস্থান করে। L গ্লুকোজে দ্রুত বাড়ে, আর গ্লুকোজ ফুরিয়ে গেলে স্টেশনারি দশায় S টিকে থাকার সুবিধা পায়।',
      },
      {
        id: 'ltee-h-citrate',
        type: 'heading',
        contentEn: 'How Ara-3 Evolved Aerobic Citrate Growth Through Tandem Duplication',
        contentBn: 'Ara-3 কীভাবে ট্যান্ডেম ডুপ্লিকেশনের মাধ্যমে অক্সিজেনযুক্ত সাইট্রেট ব্যবহার শিখল',
      },
      {
        id: 'ltee-p-citrate',
        type: 'paragraph',
        contentEn:
          'Inability to grow aerobically on citrate (Cit-) is a classic diagnostic trait distinguishing E. coli from Salmonella because its citT antiporter gene is repressed whenever oxygen is present. Around generation 33,127, population Ara-3 turned unusually turbid; thawing frozen stocks traced Cit+ clones back to generation 31,500, confirmed by unique Ara-3 genetic markers. Replaying frozen Ara-3 clones showed Cit+ evolved only ~once per trillion divisions and only from backgrounds after generation 20,000. Sequencing 29 clones in 2012 (Blount et al.) uncovered the structural switch: a 2,933-bp head-to-tail tandem duplication fused an extra copy of citT directly behind the aerobically expressed rnk promoter, creating a novel rnk-citT module. Subsequent copy amplification and Quandt et al. (2014/2015) REGRES mapping revealed three phases aligned with Stephen Jay Goulds historical contingency: Potentiation (including a gltA citrate synthase mutation making the initial tandem duplicate viable), Actualization (the ~1% weak rnk-citT switch), and Refinement (promoter copy amplification plus dctA/dcuS transporter mutations re-importing released succinate, malate, and fumarate for the strong Cit++ phenotype). Later, a cross-feeding Cit- clade went extinct between generations 43,500 and 44,000 due to a rare perturbation, and one restarted replicate became the 13th LTEE line, Ara-7.',
        contentBn:
          'অক্সিজেনের উপস্থিতিতে সাইট্রেট খেতে না পারা (Cit-) সাধারণ E. coli-এর একটি প্রধান শনাক্তকারী বৈশিষ্ট্য, কারণ তখন citT জিনটি বন্ধ থাকে। ৩৩,১২৭ প্রজন্মের দিকে Ara-3 ফ্লাস্ক হঠাৎ ঘোলা হয়ে যায় এবং হিমায়িত ফসিল রেকর্ড পরীক্ষা করে দেখা যায় ৩১,৫০০ প্রজন্মেই Cit+ কোষ তৈরি হয়েছিল। ২০১২ সালে ২৯টি ক্লোনের পূর্ণ জিনোম সিকোয়েন্সিংয়ে দেখা যায় ২,৯৩৩ বেস পেয়ারের একটি ট্যান্ডেম ডুপ্লিকেশনের ফলে citT জিনটি অক্সিজেন-সক্রিয় rnk প্রমোটারের নিচে বসে গেছে (নতুন rnk-citT মডিউল)। গবেষকরা এই নতুন বৈশিষ্ট্য জন্মানোর তিনটি ধাপ চিহ্নিত করেন: পোটেনশিয়েশন (gltA ও আনুষঙ্গিক পূর্ববর্তী মিউটেশন), অ্যাকচুয়ালাইজেশন (দুর্বল Cit+ প্রকাশ), এবং রিফাইনমেন্ট (কপি সংখ্যা বৃদ্ধি ও dctA/dcuS মিউটেশনের মাধ্যমে শক্তিশালী Cit++ হয়ে ওঠা)।',
      },
      {
        id: 'ltee-wiki-link',
        type: 'link',
        url: 'https://en.wikipedia.org/wiki/E._coli_long-term_evolution_experiment',
        contentEn:
          'Read full Wikipedia source article: E. coli long-term evolution experiment (CC BY-SA 4.0)',
        contentBn:
          'মূল উইকিপিডিয়া নিবন্ধ পড়ো: E. coli long-term evolution experiment (CC BY-SA 4.0)',
      },
    ],
    references: [
      'Wikipedia contributors. E. coli long-term evolution experiment (CC BY-SA 4.0, updated past 80,000 generations).',
      'Veritasium (YouTube). The Longest-Running Evolution Experiment (cued to 9:58 / 598s).',
      'Blount ZD, Borland CZ, Lenski RE (2008). Historical contingency and the evolution of a key innovation in an experimental population of E. coli. PNAS 105(23): 7899-7906.',
      'Barrick JE et al. (2009). Genome evolution and adaptation in a long-term experiment with Escherichia coli. Nature 461: 1243-1247.',
      'Blount ZD, Barrick JE, Davidson CJ, Lenski RE (2012). Genomic analysis of a key innovation in an experimental E. coli population. Nature 489: 513-518.',
      'Wiser MJ, Ribeck N, Lenski RE (2013). Long-term dynamics of adaptation in asexual populations. Science 342: 1364-1367.',
      'Quandt EM et al. (2014/2015). Fine-scale genetic dissection of potentiation (gltA) and refinement (dctA) in LTEE Ara-3. eLife.',
    ],
    referenceUrls: [
      'https://en.wikipedia.org/wiki/E._coli_long-term_evolution_experiment',
      'https://www.youtube.com/watch?v=w4sLAQvEH-M&t=598s',
      'https://doi.org/10.1073/pnas.0803151105',
      'https://doi.org/10.1038/nature08480',
      'https://doi.org/10.1038/nature11514',
      'https://doi.org/10.1126/science.1243357',
      'https://doi.org/10.7554/eLife.09696',
    ],
    relatedChapterId: 'evo-ch1',
    relatedLabel: 'Ch 01: Darwin & Natural Selection',
    relatedLabelBn: 'অধ্যায় ০১: ডারউইন ও প্রাকৃতিক নির্বাচন',
    tags: ['LTEE', 'Richard Lenski', 'Cit+', 'Experimental Evolution', '80,000 Generations'],
    tagsBn: ['LTEE', 'লেনস্কি', 'সাইট্রেট', 'পরীক্ষামূলক বিবর্তন', 'ই. কোলাই'],
  },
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
