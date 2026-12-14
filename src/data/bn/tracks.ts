import type { Language, TrackId, TrackMeta } from '../../types/textbook';

export const TRACKS_BN: Record<TrackId, Omit<TrackMeta, 'id'>> = {
  molbio: {
    volumeLabel: 'জীববিজ্ঞানের হাতেখড়ি',
    title: 'আণবিক জীববিজ্ঞান, মিউটেশন ও জিনের যুক্তি',
    englishTitle: 'ডিএনএ ও জিনের মূল কথা',
    description:
      'জীববিজ্ঞান একদম না জেনেই শুরু করো: কোষ কীভাবে ডিএনএ-তে তথ্য জমা রাখে, কপি করার ভুল কীভাবে ঠিক করে, ব্যাকটেরিয়ার সুইচ কীভাবে কাজ করে আর লাফানো জিন কী।',
    badge: '৫ অধ্যায়',
  },
  evolution: {
    volumeLabel: 'বিবর্তন ও বংশগতি',
    title: 'বিবর্তন, প্রাকৃতিক নির্বাচন ও বংশলতিকা',
    englishTitle: 'বিবর্তন ও বংশগতি',
    description:
      'ডিএনএ বদলে যাওয়ার পর পরিবেশ কীভাবে বেছে নেয়, ছোট দলে শুধু ভাগ্যের জোরেই জিন কীভাবে বদলায় (জেনেটিক ড্রিফট), আর অতীতের পূর্বপুরুষদের গাছ কীভাবে আঁকা হয়।',
    badge: '৫ অধ্যায়',
  },
  cellbio: {
    volumeLabel: 'কোষের শক্তির হিসাব',
    title: 'বিবর্তনীয় কোষ জীববিজ্ঞান ও শক্তির অর্থনীতি',
    englishTitle: 'কোষ ও শক্তির হিসাব',
    description:
      'কোষের ভেতরের কারখানার অর্থনীতি: এটিপি (ATP) শক্তির বাজেট, কেন প্রকৃতি ছোটখাটো ভুল মেনে নেয় (ড্রিফট-ব্যারিয়ার), আর প্রোটিনের ভাঁজ।',
    badge: '৫ অধ্যায়',
  },
  bioinformatics: {
    volumeLabel: 'ডিএনএ অ্যালগরিদম',
    title: 'ডিএনএ ও প্রোটিনের বায়োইনফরমেটিক্স অ্যালগরিদম',
    englishTitle: 'বায়োইনফরমেটিক্স অ্যালগরিদম',
    description:
      'এবার কম্পিউটার সায়েন্সের অ্যালগরিদম সরাসরি ডিএনএ-তে লাগাও: সিকোয়েন্স ম্যাচিং, ব্লাস্ট (BLAST) সার্চ, জিনোম জোড়া দেওয়া আর প্রোটিনের ভাঁজ।',
    badge: '১০ অধ্যায়',
  },
  futuyma: {
    volumeLabel: 'ফুতুইমা ও কার্কপ্যাট্রিক (৫ম সংস্করণ)',
    title: 'Evolution (5th Edition)',
    englishTitle: 'Evolution 5th Ed.',
    description:
      'ডগলাস জে. ফুতুইমা ও মার্ক কার্কপ্যাট্রিকের (২০২২) ২২ অধ্যায়ের পূর্ণাঙ্গ বিবর্তন পাঠ্যবই: মূল পাঠ, আসল চিত্র ও অ্যানিমেটেড ব্যাখ্যাসহ। অধ্যায় ১ এখন লাইভ আছে; অধ্যায় ২-২২ শীঘ্রই আসছে।',
    badge: '১/২২ লাইভ',
  },
};

export function getLocalizedTrack(track: TrackMeta, lang: Language): TrackMeta {
  if (lang === 'en') return track;
  const bn = TRACKS_BN[track.id];
  return bn ? { id: track.id, ...bn } : track;
}
