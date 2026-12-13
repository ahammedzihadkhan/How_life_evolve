import { useState } from 'react';
import { ChevronDown, ExternalLink, GitBranch, Github, Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { ProofSectionTab } from './EvolutionProofView';
import type { TreeRoomTab } from './TreeRoomView';

interface SiteFooterProps {
  onGoHome: () => void;
  onOpenBooks?: () => void;
  onOpenEvo101: (unitId?: string) => void;
  onOpenTreeRoom: (tab?: TreeRoomTab) => void;
  onOpenTeachLearn: () => void;
  onOpenCommons?: () => void;
  onOpenProof: (tab?: ProofSectionTab) => void;
  onOpenRoadmap: () => void;
  onOpenBlog: () => void;
  onOpenOneZoom: () => void;
}

export function SiteFooter({
  onGoHome,
  onOpenBooks,
  onOpenEvo101,
  onOpenTreeRoom,
  onOpenTeachLearn,
  onOpenCommons,
  onOpenProof,
  onOpenRoadmap,
  onOpenBlog,
  onOpenOneZoom,
}: SiteFooterProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [linksOpen, setLinksOpen] = useState(false);

  return (
    <footer className="mobile-nav-clearance mt-6 hairline-t bg-[var(--bg-deep)] text-[11px] text-[var(--ink-secondary)]">
      <div className="mx-auto w-full max-w-none px-3 py-2.5 sm:px-6 sm:py-3 lg:px-8 space-y-2">
        {/* Compact Collapsible Sitemap Bar (Collapsed by default) */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-expanded={linksOpen}
            onClick={() => setLinksOpen((prev) => !prev)}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
          >
            <span>{isBn ? 'সাইট ম্যাপ ও লিংক' : 'Site Directory'}</span>
            <ChevronDown
              className="h-3 w-3 text-[var(--ink-muted)]"
              style={{
                transform: linksOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 160ms ease',
              }}
              strokeWidth={1.8}
            />
          </button>
          <span className="hidden sm:inline truncate text-[10.5px] text-[var(--ink-muted)]">
            {isBn
              ? 'বিবর্তন ১০১ · ট্রি রুম · শেখানো ও শেখা · আর্কাইভ'
              : 'Evolution 101 · Tree Room · Teach & Learn · Explore'}
          </span>
        </div>

        {linksOpen && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 pt-2 pb-1">
            {/* Column 1: Evolution 101 */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--ink-primary)]">
                {isBn ? 'বিবর্তন ১০১ (Evolution 101)' : 'Evolution 101'}
              </div>
              <ul className="space-y-1 text-[10.5px]">
                {[
                  { id: 'intro', en: 'An Introduction to Evolution', bn: 'বিবর্তনের সূচনা' },
                  { id: 'history', en: 'The History of Life', bn: 'প্রাণের ইতিহাস ও নকশা' },
                  { id: 'mechanisms', en: 'Mechanisms of Evolution', bn: 'বিবর্তনের প্রক্রিয়া' },
                  { id: 'microevolution', en: 'Microevolution', bn: 'মাইক্রো-ইভোলিউশন' },
                  { id: 'speciation', en: 'Speciation', bn: 'নতুন প্রজাতি সৃষ্টি' },
                  { id: 'macroevolution', en: 'Macroevolution', bn: 'ম্যাক্রো-ইভোলিউশন' },
                  { id: 'big-issues', en: 'The Big Issues', bn: 'গভীর প্রশ্ন ও ডেটা' },
                ].map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => onOpenEvo101(u.id)}
                      className="hover:text-[var(--accent-ink)] hover:underline text-left"
                    >
                      {isBn ? u.bn : u.en}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 2: The Tree Room */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--ink-primary)]">
                {isBn ? 'দ্য ট্রি রুম (Tree Room)' : 'The Tree Room'}
              </div>
              <ul className="space-y-1 text-[10.5px]">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenTreeRoom('primer')}
                    className="hover:text-[var(--accent-ink)] hover:underline text-left"
                  >
                    {isBn ? 'বিবর্তন বৃক্ষের মূল পাঠ' : 'How to Read Evolutionary Trees'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenTreeRoom('misinterpretations')}
                    className="hover:text-[var(--accent-ink)] hover:underline text-left"
                  >
                    {isBn ? 'ভুল ব্যাখ্যা ও ৪০ Ma প্রাইমেট বৃক্ষ' : 'Tree Misinterpretations + 40 Ma Tree'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenTreeRoom('field-guide')}
                    className="hover:text-[var(--accent-ink)] hover:underline text-left"
                  >
                    {isBn ? 'ট্রি ফিল্ড গাইড' : 'Field Guide to Evolutionary Trees'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenOneZoom}
                    className="inline-flex items-center gap-1 text-[var(--accent-ink)] hover:underline text-left"
                  >
                    <Globe className="h-3 w-3" />
                    <span>{isBn ? 'OneZoom প্রাণবৃক্ষ উইন্ডো' : 'OneZoom Life Tree Window'}</span>
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Teach & Learn */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--ink-primary)]">
                {isBn ? 'শেখানো ও শেখা (Teach & Learn)' : 'Teach & Learn'}
              </div>
              <ul className="space-y-1 text-[10.5px]">
                <li>
                  <button
                    type="button"
                    onClick={onOpenTeachLearn}
                    className="hover:text-[var(--accent-ink)] hover:underline text-left"
                  >
                    {isBn ? 'টিচ ও লার্ন হাব' : 'Teach & Learn Hub'}
                  </button>
                </li>
                {onOpenBooks && (
                  <li>
                    <button
                      type="button"
                      onClick={onOpenBooks}
                      className="hover:text-[var(--accent-ink)] hover:underline text-left"
                    >
                      {isBn ? 'সব বইয়ের গ্রন্থাগার' : 'Books Library'}
                    </button>
                  </li>
                )}
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenProof('myths')}
                    className="hover:text-[var(--accent-ink)] hover:underline text-left"
                  >
                    {isBn ? '১০টি ভুল ধারণার জবাব' : 'Misconceptions & 10 Myths'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenProof('experiments')}
                    className="hover:text-[var(--accent-ink)] hover:underline text-left"
                  >
                    {isBn ? 'হাতেকলমে প্রমাণ ল্যাব (LTEE ও সুপারবাগ)' : 'Live Proof Experiments'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenProof('glossary')}
                    className="hover:text-[var(--accent-ink)] hover:underline text-left"
                  >
                    {isBn ? 'সহজ শব্দকোষ' : 'Glossary'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenRoadmap}
                    className="hover:text-[var(--accent-ink)] hover:underline text-left"
                  >
                    {isBn ? 'কোর্স রোডম্যাপ (Roadmap)' : 'Course Roadmap'}
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4: Explore, News & References */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--ink-primary)]">
                {isBn ? 'গবেষণা ও সংযুক্ত সাইট' : 'Explore & Connected Sites'}
              </div>
              <ul className="space-y-1 text-[10.5px]">
                <li>
                  <button
                    type="button"
                    onClick={onGoHome}
                    className="hover:text-[var(--accent-ink)] hover:underline text-left"
                  >
                    {isBn ? 'প্রাকৃতিক নির্বাচন ও প্রচ্ছদ' : 'Natural Selection Home Cover'}
                  </button>
                </li>
                {onOpenCommons && (
                  <li>
                    <button
                      type="button"
                      onClick={onOpenCommons}
                      className="font-medium text-[var(--accent-ink)] hover:underline text-left"
                    >
                      {isBn ? 'EvoCommons মিম ও রিলস ক্লাব' : 'EvoCommons Memes & Reels'}
                    </button>
                  </li>
                )}
                <li>
                  <button
                    type="button"
                    onClick={onOpenBlog}
                    className="hover:text-[var(--accent-ink)] hover:underline text-left"
                  >
                    {isBn ? 'ইভো নিউজ ও ব্লগ আর্কাইভ' : 'Evo News & Essay Archive'}
                  </button>
                </li>
                <li>
                  <a
                    href="https://www.onezoom.org/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent-ink)] hover:underline"
                  >
                    <span>OneZoom.org</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://evolution.berkeley.edu/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent-ink)] hover:underline"
                  >
                    <span>UC Berkeley Understanding Evolution</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 hairline-t text-[10.5px] leading-snug text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <GitBranch className="h-3 w-3 text-[var(--accent)]" />
            <span>
              {isBn
                ? 'প্রাণ কীভাবে বদলায় · বিবর্তন, জীববিজ্ঞান ও বায়োইনফরমেটিক্স'
                : 'How Life Evolves · Evolution, Biology & Bioinformatics'}
            </span>
          </span>
          <span className="font-ui inline-flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                window.location.hash = '#/auth';
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-medium text-[var(--accent-ink)] hover:underline"
            >
              {isBn ? 'পরিচিতি (About)' : 'About'}
            </button>
            <span>·</span>
            <span>
              {isBn
                ? 'আহাম্মেদ জিহাদ খান ·'
                : 'Ahammed Zihad Khan ·'}
            </span>
            <a
              href="https://github.com/ahammedzihadkhan"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--accent-ink)] hover:underline"
            >
              <Github className="h-3 w-3 shrink-0" strokeWidth={1.8} />
              <span>@ahammedzihadkhan</span>
              <ExternalLink className="h-2.5 w-2.5 shrink-0" />
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
