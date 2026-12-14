import type { TrackMeta } from '../types/textbook';

interface BookCoverProps {
  track: TrackMeta;
  chapterCount: number;
  liveCount: number;
  isBn: boolean;
  size?: 'card' | 'thumb';
}

interface CoverTheme {
  bg: string;
  accent: string;
  ink: string;
  subInk: string;
  tagEn: string;
  tagBn: string;
  authorEn: string;
  authorBn: string;
}

const COVER_THEMES: Record<string, CoverTheme> = {
  molbio: {
    bg: 'linear-gradient(155deg, #0d3b32 0%, #125648 52%, #082721 100%)',
    accent: '#6ee7b7',
    ink: '#f8fafc',
    subInk: 'rgba(226, 245, 238, 0.84)',
    tagEn: 'Molecular Genetics',
    tagBn: 'আণবিক জীববিজ্ঞান',
    authorEn: 'Foundations Series',
    authorBn: 'মৌলিক পাঠ্যবই',
  },
  evolution: {
    bg: 'linear-gradient(155deg, #102a43 0%, #1d4e6b 50%, #0b1d2e 100%)',
    accent: '#7dd3fc',
    ink: '#f8fafc',
    subInk: 'rgba(224, 242, 254, 0.84)',
    tagEn: 'Population Genomics',
    tagBn: 'বিবর্তনীয় জিনোমিক্স',
    authorEn: 'Selection & Drift',
    authorBn: 'নির্বাচন ও ড্রিফট',
  },
  cellbio: {
    bg: 'linear-gradient(155deg, #42182a 0%, #6b2442 52%, #290e1a 100%)',
    accent: '#fda4af',
    ink: '#fff7f8',
    subInk: 'rgba(255, 228, 232, 0.85)',
    tagEn: 'Cellular Architecture',
    tagBn: 'কোষ জীববিজ্ঞান',
    authorEn: 'Drift-Barrier Edition',
    authorBn: 'ড্রিফট-ব্যারিয়ার সংস্করণ',
  },
  bioinformatics: {
    bg: 'linear-gradient(155deg, #2d1e0f 0%, #5c3a18 52%, #1e1309 100%)',
    accent: '#fcd34d',
    ink: '#fffdf7',
    subInk: 'rgba(254, 243, 199, 0.86)',
    tagEn: 'Sequence Algorithms',
    tagBn: 'বায়োইনফরমেটিক্স',
    authorEn: 'DNA & Protein Lab Manual',
    authorBn: 'অ্যালগরিদম ও সিকোয়েন্স',
  },
  futuyma: {
    bg: 'linear-gradient(160deg, #1b2430 0%, #0f172a 100%)',
    accent: '#34d399',
    ink: '#ffffff',
    subInk: 'rgba(241, 245, 249, 0.9)',
    tagEn: 'Fifth Edition',
    tagBn: 'পঞ্চম সংস্করণ',
    authorEn: 'Douglas J. Futuyma · Mark Kirkpatrick',
    authorBn: 'ডগলাস ফুতুইমা · মার্ক কার্কপ্যাট্রিক',
  },
};

function CoverArtworkSvg({ trackId, accent }: { trackId: string; accent: string }) {
  if (trackId === 'molbio') {
    return (
      <svg viewBox="0 0 120 84" className="h-20 w-28" fill="none" aria-hidden="true">
        <path
          d="M16 14C34 14 34 70 52 70C70 70 70 14 88 14C100 14 104 34 106 42"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M16 70C34 70 34 14 52 14C70 14 70 70 88 70C100 70 104 50 106 42"
          stroke="rgba(255,255,255,0.72)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {[24, 34, 52, 70, 80, 96].map((x) => (
          <line
            key={x}
            x1={x}
            y1="26"
            x2={x}
            y2="58"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="1.5"
            strokeDasharray="2 3"
          />
        ))}
        <circle cx="52" cy="14" r="3.5" fill={accent} />
        <circle cx="88" cy="70" r="3.5" fill="#fbbf24" />
      </svg>
    );
  }

  if (trackId === 'evolution') {
    return (
      <svg viewBox="0 0 120 84" className="h-20 w-28" fill="none" aria-hidden="true">
        <path
          d="M12 42H42M42 42L66 20H104M42 42L66 64H104M66 20L84 12H104M66 64L84 72H104"
          stroke="rgba(255,255,255,0.78)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="42" r="4" fill={accent} />
        <circle cx="104" cy="12" r="3.2" fill={accent} />
        <circle cx="104" cy="20" r="3.2" fill="#fcd34d" />
        <circle cx="104" cy="64" r="3.2" fill="#fda4af" />
        <circle cx="104" cy="72" r="3.2" fill={accent} />
      </svg>
    );
  }

  if (trackId === 'cellbio') {
    return (
      <svg viewBox="0 0 120 84" className="h-20 w-28" fill="none" aria-hidden="true">
        <ellipse
          cx="60"
          cy="42"
          rx="44"
          ry="31"
          fill="rgba(255,255,255,0.06)"
          stroke={accent}
          strokeWidth="2"
        />
        <circle
          cx="56"
          cy="42"
          r="15"
          fill="rgba(255,255,255,0.1)"
          stroke="rgba(255,255,255,0.8)"
          strokeWidth="1.8"
        />
        <circle cx="56" cy="42" r="5.5" fill={accent} />
        <ellipse cx="86" cy="30" rx="8" ry="4.5" stroke={accent} strokeWidth="1.5" />
        <circle cx="30" cy="32" r="2.6" fill="#fde68a" />
        <circle cx="34" cy="54" r="2.6" fill={accent} />
        <circle cx="80" cy="57" r="2.6" fill="rgba(255,255,255,0.8)" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 84" className="h-20 w-28" fill="none" aria-hidden="true">
      {[0, 1, 2, 3].map((row) => (
        <g key={row}>
          {[0, 1, 2, 3, 4, 5].map((col) => {
            const active = (row + col) % 3 === 0 || row === col;
            return (
              <rect
                key={col}
                x={16 + col * 15}
                y={14 + row * 15}
                width="11"
                height="11"
                rx="2.5"
                fill={active ? accent : 'rgba(255,255,255,0.16)'}
                fillOpacity={active ? 0.85 : 1}
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}

export function BookCover({
  track,
  chapterCount,
  liveCount,
  isBn,
  size = 'card',
}: BookCoverProps) {
  const theme = COVER_THEMES[track.id] ?? COVER_THEMES.molbio;
  const isFutuyma = track.id === 'futuyma';

  if (size === 'thumb') {
    return (
      <div
        className="library-book-cover relative h-16 w-12 shrink-0 select-none overflow-hidden"
        style={{ background: theme.bg }}
        aria-hidden="true"
      >
        {isFutuyma && (
          <img
            src="./books/evolution-5th-edition/cover.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: isFutuyma
              ? 'linear-gradient(180deg, rgba(10,16,24,0.72) 0%, rgba(10,16,24,0.22) 55%, rgba(10,16,24,0.85) 100%)'
              : 'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.24) 100%)',
          }}
        />
        <span className="library-book-spine-crease" />
        <div className="relative flex h-full flex-col justify-between p-1.5 pl-3 text-[8px] font-display leading-tight text-white">
          <span className="line-clamp-3 font-semibold">{track.title}</span>
          <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: theme.accent }} />
        </div>
      </div>
    );
  }

  if (isFutuyma) {
    return (
      <div
        className="library-book-cover relative mx-auto aspect-[3/4] w-full max-w-[240px] select-none"
        style={{ background: theme.bg }}
      >
        <img
          src="./books/evolution-5th-edition/cover.webp"
          alt="Evolution 5th Edition Cover: Horseshoe crabs on shore at sunset"
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(12, 18, 28, 0.88) 0%, rgba(12, 18, 28, 0.35) 38%, rgba(12, 18, 28, 0.14) 58%, rgba(10, 15, 24, 0.92) 100%)',
          }}
        />
        <span className="library-book-spine-crease" />
        <div className="relative flex h-full flex-col justify-between p-4 pl-6 text-white">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[10.5px] font-code">
              <span
                className="rounded px-1.5 py-0.5 font-medium"
                style={{ backgroundColor: 'rgba(16, 185, 129, 0.25)', color: '#a7f3d0' }}
              >
                {isBn ? theme.tagBn : theme.tagEn}
              </span>
              <span className="tabular-nums text-white/80">
                {liveCount}/{chapterCount} {isBn ? 'লাইভ' : 'Live'}
              </span>
            </div>
            <h3 className="font-display text-2xl leading-tight tracking-tight text-white drop-shadow-sm">
              {track.title}
            </h3>
          </div>

          <div className="space-y-1 border-t border-white/25 pt-2.5">
            <div className="font-serif text-[12px] font-medium leading-snug text-white">
              {isBn ? theme.authorBn : theme.authorEn}
            </div>
            <div className="font-code text-[10px] text-white/75 tabular-nums">
              {isBn ? `${chapterCount}টি অধ্যায় · সম্পূর্ণ বই` : `${chapterCount} Chapters · Complete Textbook`}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="library-book-cover relative mx-auto aspect-[3/4] w-full max-w-[240px] select-none"
      style={{ background: theme.bg, color: theme.ink }}
    >
      <div
        className="pointer-events-none absolute inset-3 left-5 rounded-[6px] border"
        style={{ borderColor: 'rgba(255, 255, 255, 0.16)' }}
      />
      <span className="library-book-spine-crease" />
      <div className="relative flex h-full flex-col justify-between p-5 pl-7">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className="rounded px-1.5 py-0.5 font-code text-[10px] font-medium"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                color: theme.accent,
              }}
            >
              {isBn ? theme.tagBn : theme.tagEn}
            </span>
            <span className="font-code text-[10px] tabular-nums opacity-80">
              {chapterCount} {isBn ? 'অধ্যায়' : 'Chs'}
            </span>
          </div>
          <h3 className="font-display pt-1 text-[17px] leading-[1.25] text-white">
            {track.title}
          </h3>
        </div>

        <div className="flex items-center justify-center py-1">
          <CoverArtworkSvg trackId={track.id} accent={theme.accent} />
        </div>

        <div className="space-y-1 border-t border-white/20 pt-2">
          <div className="text-[11px] font-medium" style={{ color: theme.subInk }}>
            {isBn ? theme.authorBn : theme.authorEn}
          </div>
          <div className="font-code text-[10px] opacity-75">
            {isBn ? 'প্রাণ কীভাবে বদলায় গ্রন্থাগার' : 'How Life Evolves Library'}
          </div>
        </div>
      </div>
    </div>
  );
}
