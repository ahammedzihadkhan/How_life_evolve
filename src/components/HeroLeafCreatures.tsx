import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useInViewport } from '../hooks/useInViewport';

export interface LeafPointerState {
  xPct: number;
  yPct: number;
  xPx: number;
  yPx: number;
  width: number;
  height: number;
}

interface LeafCreatureSpec {
  id: string;
  xPct: number;
  yPct: number;
  rotateDeg: number;
  scale: number;
  nameEn: string;
  nameBn: string;
  latin: string;
  traitEn: string;
  traitBn: string;
}

const LEAF_CREATURES: LeafCreatureSpec[] = [
  {
    id: 'gecko',
    xPct: 68,
    yPct: 18,
    rotateDeg: -14,
    scale: 1.05,
    nameEn: 'Mossy Leaf-Tailed Gecko',
    nameBn: 'মস পাতা-লেজি গেকো',
    latin: 'Uroplatus sikorae',
    traitEn: 'Cryptic skin fringe erases shadows on bark and veins',
    traitBn: 'দেহের ঢেউখেলানো কিনারা পাতার শিরার ছায়ায় মিশে যায়',
  },
  {
    id: 'katydid',
    xPct: 45,
    yPct: 20,
    rotateDeg: 18,
    scale: 1,
    nameEn: 'Leaf-Mimic Katydid',
    nameBn: 'পাতা-নকল ঘাসফড়িং (ক্যাটিডিড)',
    latin: 'Phyllium giganteum',
    traitEn: 'Translucent wing venation mirrors leaf midrib capillaries',
    traitBn: 'ডানার শিরা অবিকল আসল পাতার শিরাবিন্যাসের মতো দেখায়',
  },
  {
    id: 'mantis',
    xPct: 87,
    yPct: 24,
    rotateDeg: -8,
    scale: 1,
    nameEn: 'Cryptic Forest Mantis',
    nameBn: 'ছদ্মবেশী অরণ্য ম্যান্টিস',
    latin: 'Hymenopus coronatus',
    traitEn: 'Patient ambush predator invisible until light catches its eyes',
    traitBn: 'আলো চোখে না পড়া পর্যন্ত পাতার আড়ালে স্থির ও অদৃশ্য থাকে',
  },
  {
    id: 'moth',
    xPct: 56,
    yPct: 45,
    rotateDeg: 9,
    scale: 0.98,
    nameEn: 'Peppered Moth',
    nameBn: 'পেপার্ড মথ',
    latin: 'Biston betularia',
    traitEn: 'Classic natural selection shift on darkened bark',
    traitBn: 'কালো আবহে ডানার ছোপ প্রাকৃতিক নির্বাচনের ঐতিহাসিক প্রমাণ',
  },
  {
    id: 'beetle',
    xPct: 78,
    yPct: 48,
    rotateDeg: -22,
    scale: 0.96,
    nameEn: 'Bioluminescent Click Beetle',
    nameBn: 'জোনাকি-চোখ ক্লিক বিটল',
    latin: 'Pyrophorus noctilucus',
    traitEn: 'Twin thoracic luciferin spots signal through deep canopy shade',
    traitBn: 'বুকের দুটি জৈব-আলোক বিন্দু অন্ধকার বনের নিচে জ্বলজ্বল করে',
  },
];

const SPORE_MOTES = [
  { dx: -26, dy: -18, r: 1.5, op: 0.55 },
  { dx: 34, dy: -22, r: 1.9, op: 0.42 },
  { dx: -40, dy: 20, r: 1.3, op: 0.38 },
  { dx: 24, dy: 30, r: 1.6, op: 0.5 },
  { dx: 48, dy: 6, r: 1.2, op: 0.35 },
];

function renderCreatureIllustration(
  id: string,
  eyeGlint: number,
  bodyReveal: number
) {
  const bodyOpacity = 0.04 + bodyReveal * 0.9;
  const eyeOpacity = 0.06 + Math.max(eyeGlint, bodyReveal) * 0.94;

  if (id === 'gecko') {
    return (
      <svg viewBox="0 0 92 48" className="h-12 w-24" aria-hidden="true">
        <g opacity={bodyOpacity}>
          {/* Leaf-shaped serrated tail + body */}
          <path
            d="M12 25 C4 20, 4 30, 14 27 C20 29, 25 25, 31 24 C38 22, 46 21, 55 22 C63 23, 69 20, 77 23 C81 24, 81 28, 76 29 C69 31, 61 28, 53 29 C45 30, 38 29, 31 28 C23 27, 17 31, 12 25 Z"
            fill="#2e5b44"
            fillOpacity="0.88"
            stroke="#89d6ab"
            strokeWidth="1.2"
          />
          {/* Leaf-vein markings across tail & dorsum */}
          <path
            d="M14 26 L28 26 M36 25 L66 25 M42 22 L46 25 L42 28 M54 22 L58 25 L54 28"
            fill="none"
            stroke="#a6cfb5"
            strokeWidth="0.9"
            strokeOpacity="0.65"
          />
          {/* Four splayed gripping toes */}
          <path
            d="M44 21 L41 13 M44 21 L45 12 M62 21 L66 13 M62 21 L60 12 M44 29 L40 37 M44 29 L46 38 M61 29 L65 37 M61 29 L59 38"
            fill="none"
            stroke="#6ed49f"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </g>
        {/* Slit amber eyes gleam earlier than body */}
        <g opacity={eyeOpacity}>
          <circle cx="72.5" cy="23.2" r="2.3" fill="#f2ca78" />
          <ellipse cx="72.5" cy="23.2" rx="0.45" ry="1.4" fill="#141712" />
          <circle cx="72.8" cy="27.2" r="2" fill="#f2ca78" opacity="0.85" />
          <ellipse cx="72.8" cy="27.2" rx="0.4" ry="1.2" fill="#141712" />
        </g>
      </svg>
    );
  }

  if (id === 'katydid') {
    return (
      <svg viewBox="0 0 84 48" className="h-11 w-20" aria-hidden="true">
        <g opacity={bodyOpacity}>
          <path
            d="M64 22 C73 14, 79 9, 82 5 M64 25 C74 28, 79 34, 81 39"
            fill="none"
            stroke="#89d6ab"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d="M14 25 C22 10, 46 10, 62 22 C52 36, 26 38, 14 25 Z"
            fill="#336b4d"
            fillOpacity="0.86"
            stroke="#89d6ab"
            strokeWidth="1.2"
          />
          <path
            d="M16 25 C31 23, 47 22, 61 23 M28 24 L35 16 M39 23 L46 16 M31 25 L38 33 M43 24 L50 31"
            fill="none"
            stroke="#cfe8d7"
            strokeWidth="0.95"
            strokeOpacity="0.72"
          />
          <path
            d="M27 30 L17 41 L11 43 M42 32 L38 41 L34 43 M53 18 L57 10"
            fill="none"
            stroke="#6ed49f"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </g>
        <circle cx="63.5" cy="22.8" r="1.7" fill="#f2ca78" opacity={eyeOpacity} />
      </svg>
    );
  }

  if (id === 'mantis') {
    return (
      <svg viewBox="0 0 74 58" className="h-13 w-18" aria-hidden="true">
        <g opacity={bodyOpacity}>
          <path
            d="M14 42 C18 33, 27 31, 35 37 C29 47, 19 49, 14 42 Z"
            fill="#2e5b44"
            fillOpacity="0.88"
            stroke="#89d6ab"
            strokeWidth="1.15"
          />
          <path
            d="M34 37 L46 21"
            stroke="#89d6ab"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M44 23 L56 26 L51 35 L59 38 M42 25 L50 32 L45 39"
            fill="none"
            stroke="#a6cfb5"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon
            points="44,19 52,14 53,22"
            fill="#3b7556"
            stroke="#89d6ab"
            strokeWidth="1"
          />
          <path
            d="M50 14 C54 8, 59 6, 65 5 M52 16 C58 13, 63 12, 68 12"
            fill="none"
            stroke="#89d6ab"
            strokeWidth="0.95"
          />
        </g>
        <g opacity={eyeOpacity}>
          <circle cx="48.5" cy="15.5" r="2.2" fill="#f2ca78" />
          <circle cx="52.2" cy="18.2" r="2.1" fill="#f2ca78" />
        </g>
      </svg>
    );
  }

  if (id === 'moth') {
    return (
      <svg viewBox="0 0 80 54" className="h-12 w-20" aria-hidden="true">
        <g opacity={bodyOpacity}>
          <path
            d="M40 20 C27 10, 10 12, 8 24 C12 31, 27 32, 40 27 C53 32, 68 31, 72 24 C70 12, 53 10, 40 20 Z"
            fill="#28352a"
            fillOpacity="0.92"
            stroke="#9fd1b3"
            strokeWidth="1.2"
          />
          <path
            d="M40 27 C31 29, 20 35, 19 42 C26 44, 35 39, 40 33 C45 39, 54 44, 61 42 C60 35, 49 29, 40 27 Z"
            fill="#202a22"
            fillOpacity="0.92"
            stroke="#7eb997"
            strokeWidth="1.05"
          />
          <circle cx="21" cy="21" r="1.4" fill="#d9e5dc" opacity="0.72" />
          <circle cx="28" cy="25" r="1.1" fill="#f2ca78" opacity="0.62" />
          <circle cx="59" cy="21" r="1.4" fill="#d9e5dc" opacity="0.72" />
          <circle cx="52" cy="25" r="1.1" fill="#f2ca78" opacity="0.62" />
          <ellipse cx="40" cy="26" rx="3.2" ry="9" fill="#4f6b58" stroke="#a6cfb5" strokeWidth="0.9" />
          <path
            d="M38.5 17 C36 12, 33 10, 30 9 M41.5 17 C44 12, 47 10, 50 9"
            fill="none"
            stroke="#a6cfb5"
            strokeWidth="1.1"
          />
        </g>
        <g opacity={eyeOpacity}>
          <circle cx="38.5" cy="18.2" r="1.5" fill="#f2ca78" />
          <circle cx="41.5" cy="18.2" r="1.5" fill="#f2ca78" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 74 44" className="h-10 w-18" aria-hidden="true">
      <g opacity={bodyOpacity}>
        <ellipse
          cx="35"
          cy="22"
          rx="18"
          ry="9.5"
          fill="#1e2d23"
          fillOpacity="0.94"
          stroke="#6ed49f"
          strokeWidth="1.2"
        />
        <line x1="17" y1="22" x2="45" y2="22" stroke="#54b986" strokeWidth="0.9" opacity="0.7" />
        <path
          d="M52 19 C59 15, 64 13, 68 10 M52 25 C59 29, 64 31, 68 34"
          fill="none"
          stroke="#89d6ab"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M27 13 L23 7 M38 12 L38 6 M27 31 L23 37 M38 32 L38 38"
          fill="none"
          stroke="#6ed49f"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
      {/* Twin bioluminescent thoracic spots glow even in edge darkness */}
      <g opacity={Math.max(0.14, eyeOpacity)}>
        <circle cx="47.5" cy="18.2" r="3.2" fill="#e0a63b" opacity="0.4" />
        <circle cx="47.5" cy="18.2" r="1.75" fill="#fde047" />
        <circle cx="47.5" cy="25.8" r="3.2" fill="#e0a63b" opacity="0.4" />
        <circle cx="47.5" cy="25.8" r="1.75" fill="#fde047" />
      </g>
    </svg>
  );
}

interface HeroLeafCreaturesProps {
  pointer: LeafPointerState | null;
}

export function HeroLeafCreatures({ pointer }: HeroLeafCreaturesProps) {
  const { lang } = useLanguage();
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const isBn = lang === 'bn';
  const [spottedIds, setSpottedIds] = useState<string[]>([]);

  const states = useMemo(() => {
    return LEAF_CREATURES.map((creature) => {
      if (!pointer || pointer.width < 120 || pointer.height < 80) {
        return {
          creature,
          eyeGlint: 0,
          bodyReveal: 0,
          dist: Infinity,
          shiftX: 0,
          shiftY: 0,
        };
      }

      const cx = (creature.xPct / 100) * pointer.width;
      const cy = (creature.yPct / 100) * pointer.height;
      const dx = pointer.xPx - cx;
      const dy = pointer.yPx - cy;
      const dist = Math.hypot(dx, dy);

      const eyeGlint = Math.max(0, Math.min(1, 1 - dist / 250));
      const bodyReveal = Math.max(0, Math.min(1, 1 - dist / 195));
      const shiftX = bodyReveal * Math.max(-5, Math.min(5, -dx * 0.03));
      const shiftY = bodyReveal * Math.max(-4, Math.min(4, -dy * 0.03));

      return { creature, eyeGlint, bodyReveal, dist, shiftX, shiftY };
    });
  }, [pointer]);

  const nearestRevealed = useMemo(() => {
    let best: (typeof states)[number] | null = null;
    for (const s of states) {
      if (s.bodyReveal > 0.32 && (!best || s.dist < best.dist)) {
        best = s;
      }
    }
    return best;
  }, [states]);

  useEffect(() => {
    const newlySpotted = states
      .filter((s) => s.bodyReveal > 0.55)
      .map((s) => s.creature.id);
    if (newlySpotted.length === 0) return;

    setSpottedIds((prev) => {
      const merged = Array.from(new Set([...prev, ...newlySpotted]));
      return merged.length === prev.length ? prev : merged;
    });
  }, [states]);

  return (
    <div
      ref={viewRef}
      data-viewport-paused={!isInView ? 'true' : undefined}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] overflow-hidden select-none"
    >
      {/* Botanical flashlight glow + spore motes on leaf hover */}
      {pointer && (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(240px circle at ${pointer.xPct.toFixed(1)}% ${pointer.yPct.toFixed(1)}%, rgba(110, 212, 159, 0.22), rgba(84, 185, 134, 0.08) 46%, transparent 72%)`,
          }}
        >
          {SPORE_MOTES.map((mote, i) => (
            <span
              key={i}
              className="absolute rounded-full bg-[#e8f5ec]"
              style={{
                left: `calc(${pointer.xPct.toFixed(1)}% + ${mote.dx}px)`,
                top: `calc(${pointer.yPct.toFixed(1)}% + ${mote.dy}px)`,
                width: `${mote.r * 2}px`,
                height: `${mote.r * 2}px`,
                opacity: mote.op,
              }}
            />
          ))}
        </div>
      )}

      {/* Hidden Cryptic Creatures Nestled Across the Veined Leaf */}
      {states.map(({ creature, eyeGlint, bodyReveal, shiftX, shiftY }) => {
        const scale = creature.scale + bodyReveal * 0.12;
        return (
          <div
            key={creature.id}
            className={`absolute -translate-x-1/2 -translate-y-1/2 ${
              bodyReveal > 0.45 ? 'leaf-creature-breathe' : ''
            }`}
            style={{
              left: `${creature.xPct}%`,
              top: `${creature.yPct}%`,
              transform: `translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0) rotate(${creature.rotateDeg}deg) scale(${scale.toFixed(3)})`,
              transitionProperty: 'transform',
              transitionDuration: '180ms',
              transitionTimingFunction: 'var(--ease-ui)',
            }}
          >
            {renderCreatureIllustration(creature.id, eyeGlint, bodyReveal)}
          </div>
        );
      })}

      {/* Quiet Discovery Counter & Illuminated Specimen Card (Top-Right Leaf Margin) */}
      <div className="hidden md:flex flex-col items-end gap-1.5 absolute right-3 top-2 max-w-[270px]">
        <span className="rounded-[6px] border border-white/10 bg-[#141712]/60 px-2 py-0.5 font-code text-[10px] text-[#a6cfb5] backdrop-blur-xs">
          {isBn
            ? `পাতায় লুকানো প্রাণী: ${spottedIds.length}/${LEAF_CREATURES.length}টি`
            : `Leaf camouflage: ${spottedIds.length}/${LEAF_CREATURES.length} spotted`}
        </span>

        {nearestRevealed && (
          <div className="rounded-[10px] border border-[#54b986]/35 bg-[#141712]/82 px-3 py-2 text-right backdrop-blur-sm">
            <div className="font-code text-[10px] italic text-[#9fd1b3]">
              {nearestRevealed.creature.latin}
            </div>
            <div className="text-xs font-medium text-[#f8f5ef]">
              {isBn
                ? nearestRevealed.creature.nameBn
                : nearestRevealed.creature.nameEn}
            </div>
            <div className="mt-0.5 text-[10px] leading-snug text-[#cfd6ce]">
              {isBn
                ? nearestRevealed.creature.traitBn
                : nearestRevealed.creature.traitEn}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
