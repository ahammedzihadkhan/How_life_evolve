import { useEffect, useRef, useState } from 'react';
import { useInViewport } from '../../hooks/useInViewport';
import { Btn, Figure, num, StepSlider, type DiagramProps } from './kit';
import { breed, CODONS, driftRun, mutateOnce } from './model';

const INK = 'var(--ink-primary)';
const MUTED = 'var(--ink-muted)';
const LINE = 'var(--hairline-strong)';
const ACC = 'var(--accent)';
const AMB = 'var(--accent-amber)';

/** Runs `tick` on an interval while `on` and the drawing is on screen. */
function useTicker(on: boolean, ms: number, tick: () => void) {
  const saved = useRef(tick);
  saved.current = tick;
  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => saved.current(), ms);
    return () => window.clearInterval(id);
  }, [on, ms]);
}

/* ---------- Natural selection: beetles hunted by sight ---------- */
const BEETLES = 30;
const beetleSpot = (i: number) => {
  const col = i % 10;
  const row = Math.floor(i / 10);
  return { x: 40 + col * 58 + ((i * 37) % 23) - 11, y: 48 + row * 62 + ((i * 53) % 25) - 12, r: (i * 71) % 360 };
};

export function SelectionDiagram({ isBn }: DiagramProps) {
  const [dark, setDark] = useState(true);
  const [gen, setGen] = useState(0);
  const [pop, setPop] = useState<boolean[]>(() => Array.from({ length: BEETLES }, (_, i) => i % 5 === 0));
  const [eaten, setEaten] = useState<number[]>([]);
  const brown = pop.filter(Boolean).length;

  const next = () => {
    if (eaten.length) return;
    // Two in three of the easy-to-see beetles are caught, one in six of the hidden ones.
    setEaten(pop.flatMap((b, i) => (Math.random() < (b === dark ? 1 / 6 : 2 / 3) ? [i] : [])));
  };
  useEffect(() => {
    if (!eaten.length) return;
    const id = window.setTimeout(() => {
      setPop((p) => breed(p.filter((_, i) => !eaten.includes(i)), BEETLES, Math.random));
      setEaten([]);
      setGen((g) => g + 1);
    }, 900);
    return () => window.clearTimeout(id);
  }, [eaten]);

  return (
    <Figure
      title={isBn ? 'পাখি যা দেখতে পায়, তা-ই খায়' : 'Birds eat what they can see'}
      controls={
        <>
          <Btn primary onClick={next} disabled={eaten.length > 0}>
            {isBn ? 'পরের প্রজন্ম' : 'Next generation'}
          </Btn>
          <Btn pressed={dark} onClick={() => setDark(true)}>{isBn ? 'বাদামি মাটি' : 'Brown soil'}</Btn>
          <Btn pressed={!dark} onClick={() => setDark(false)}>{isBn ? 'সবুজ পাতা' : 'Green leaves'}</Btn>
        </>
      }
      note={
        isBn
          ? `প্রজন্ম ${num(gen, true)}: বাদামি ${num(brown, true)}টি, সবুজ ${num(BEETLES - brown, true)}টি। কোনো পোকা নিজের রং বদলায়নি, বদলেছে দলটা।`
          : `Generation ${gen}: ${brown} brown, ${BEETLES - brown} green. No beetle changed colour. The group did.`
      }
    >
      <svg viewBox="0 0 620 240" className="w-full" role="img" aria-label={isBn ? 'মাটিতে সবুজ ও বাদামি পোকা' : 'Green and brown beetles on the ground'}>
        <rect width="620" height="210" rx="12" fill={dark ? '#7a5b3e' : '#6f9e4c'} style={{ transition: 'fill 600ms' }} />
        {pop.map((b, i) => {
          const s = beetleSpot(i);
          const gone = eaten.includes(i);
          return (
            <g key={i} style={{ transition: 'opacity 500ms, transform 700ms', opacity: gone ? 0 : 1, transform: gone ? 'translateY(-40px)' : 'none' }}>
              <g transform={`translate(${s.x} ${s.y}) rotate(${s.r})`}>
                <path d="M-9-8L-14-12M-10 0H-16M-9 8L-14 12M9-8L14-12M10 0H16M9 8L14 12" stroke="#1c1a17" strokeWidth="1.6" />
                <ellipse rx="10" ry="13" fill={b ? '#8a6545' : '#7fb355'} stroke="#1c1a17" strokeWidth="1.2" />
                <path d="M0-6V13" stroke="#1c1a17" strokeWidth="1" />
                <circle cy="-13" r="5" fill="#1c1a17" />
              </g>
            </g>
          );
        })}
        <rect y="222" width="620" height="12" rx="6" fill="#7fb355" />
        <rect y="222" width={(620 * brown) / BEETLES} height="12" rx="6" fill="#8a6545" style={{ transition: 'width 600ms' }} />
      </svg>
    </Figure>
  );
}

/* ---------- Mutation: copy a strand, read it as protein ---------- */
const START_DNA = 'ATGGAACGTTCAGGA';

export function MutationDiagram({ isBn }: DiagramProps) {
  const [dna, setDna] = useState(START_DNA);
  const [last, setLast] = useState<{ at: number; kind: 'silent' | 'changed' | 'stop' } | null>(null);
  const codons = dna.match(/.{3}/g) ?? [];
  const copy = () => {
    const m = mutateOnce(START_DNA, Math.random);
    setDna(m.dna);
    setLast(m);
  };
  const notes = {
    silent: isBn ? 'একটা অক্ষর বদলেছে, কিন্তু প্রোটিন একই আছে। একে বলে নীরব মিউটেশন।' : 'One letter changed, but the protein is the same. This is a silent mutation.',
    changed: isBn ? 'একটা অক্ষর বদলে প্রোটিনের একটা টুকরো বদলে গেছে। ফল ভালো, খারাপ বা কিছুই না হতে পারে।' : 'One letter changed and swapped one building block. That may help, harm or do nothing.',
    stop: isBn ? 'নতুন অক্ষরগুলো বলছে "থামো"। প্রোটিন মাঝপথে শেষ, সাধারণত এতে ক্ষতি হয়।' : 'The new letters spell "stop". The protein is cut short, which usually does harm.',
  };
  return (
    <Figure
      title={isBn ? 'ডিএনএ কপি করো, ভুল খোঁজো' : 'Copy the DNA and spot the mistake'}
      controls={
        <>
          <Btn primary onClick={copy}>{isBn ? 'আবার কপি করো' : 'Make a copy'}</Btn>
          <Btn onClick={() => { setDna(START_DNA); setLast(null); }}>{isBn ? 'শুরুতে ফেরো' : 'Reset'}</Btn>
        </>
      }
      note={last ? notes[last.kind] : isBn ? 'বোতাম চাপো। প্রতিবার কপিতে একটা করে ভুল হবে, যাতে সেটা চোখে পড়ে। আসল কোষে ভুল হয় অনেক কম।' : 'Press the button. Each copy here gets one mistake so you can see it. Real cells make far fewer.'}
    >
      <div className="space-y-2">
        {[START_DNA, dna].map((row, r) => (
          <div key={r} className="space-y-1">
            <div className="text-[12px] text-[var(--ink-muted)]">
              {r === 0 ? (isBn ? 'মূল' : 'Original') : isBn ? 'কপি' : 'Copy'}
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {(row.match(/.{3}/g) ?? []).map((c, k) => (
                <div key={k} className="min-w-0 rounded-[8px] border border-[var(--hairline-strong)] p-1 text-center">
                  <div className="flex justify-center gap-px text-[15px] font-medium">
                    {[...c].map((ch, j) => {
                      const hit = r === 1 && last?.at === k * 3 + j;
                      return (
                        <span
                          key={j}
                          className="rounded px-0.5 sm:px-1.5"
                          style={{ backgroundColor: hit ? 'var(--accent-amber)' : 'transparent', color: hit ? '#1b1d1a' : INK, transition: 'background-color 400ms' }}
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </div>
                  <div className="text-[12px] text-[var(--accent-ink)]">
                    {(r === 0 ? CODONS[c] : CODONS[codons[k]]) ?? '?'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
        <p className="text-[12px] text-[var(--ink-muted)]">
          {isBn ? 'নিচের ছোট নামগুলো প্রোটিনের টুকরো (অ্যামিনো অ্যাসিড)।' : 'The short names are protein building blocks (amino acids).'}
        </p>
      </div>
    </Figure>
  );
}

/* ---------- Shuffling chromosomes ---------- */
const MUM = ['#0f766e', '#5bb8ae'];
const DAD = ['#b45309', '#e8a45f'];
const PAIRS = [70, 56, 44, 32];

export function ShuffleDiagram({ isBn }: DiagramProps) {
  const [kids, setKids] = useState<Array<{ m: number[]; d: number[] }>>([]);
  const deal = () => PAIRS.map(() => (Math.random() < 0.5 ? 0 : 1));
  const person = (cx: number, y: number, left: string[], right: string[], label: string) => (
    <g key={label} transform={`translate(${cx} ${y})`}>
      {PAIRS.map((h, i) => (
        <g key={i} transform={`translate(${(i - 1.5) * 27} 0)`}>
          <rect x="-10" y={-h / 2} width="9" height={h} rx="4.5" fill={left[i]} />
          <rect x="1" y={-h / 2} width="9" height={h} rx="4.5" fill={right[i]} />
        </g>
      ))}
      <text y="52" textAnchor="middle" fontSize="14" fill={INK}>{label}</text>
    </g>
  );
  return (
    <Figure
      title={isBn ? 'একই মা-বাবা, আলাদা সন্তান' : 'Same parents, different children'}
      controls={
        <Btn primary onClick={() => setKids((k) => [...k.slice(-3), { m: deal(), d: deal() }])}>
          {isBn ? 'আরেকটি সন্তান' : 'Have another child'}
        </Btn>
      }
      note={
        isBn
          ? 'প্রতি জোড়া থেকে মা একটা, বাবা একটা দেয়। এখানে চার জোড়া, মানুষের আছে তেইশ জোড়া।'
          : 'From each pair, each parent passes on one. Four pairs are shown here. You have twenty-three.'
      }
    >
      <svg viewBox="0 0 620 250" className="w-full" role="img" aria-label={isBn ? 'মা-বাবা ও সন্তানের ক্রোমোজোম' : 'Chromosomes of two parents and their children'}>
        {person(210, 45, PAIRS.map(() => MUM[0]), PAIRS.map(() => MUM[1]), isBn ? 'মা' : 'Mother')}
        {person(410, 45, PAIRS.map(() => DAD[0]), PAIRS.map(() => DAD[1]), isBn ? 'বাবা' : 'Father')}
        {kids.map((k, i) => person(85 + i * 150, 185, k.m.map((v) => MUM[v]), k.d.map((v) => DAD[v]), `${isBn ? 'সন্তান' : 'Child'} ${num(i + 1, isBn)}`))}
        {!kids.length && (
          <text x="310" y="190" textAnchor="middle" fontSize="15" fill={MUTED}>
            {isBn ? 'সন্তানরা এখানে আসবে' : 'Children will appear here'}
          </text>
        )}
      </svg>
    </Figure>
  );
}

/* ---------- Genetic drift ---------- */
export function DriftDiagram({ isBn }: DiagramProps) {
  const [size, setSize] = useState(10);
  const [runs, setRuns] = useState<number[][]>(() => Array.from({ length: 5 }, () => driftRun(10, 40, Math.random)));
  const [key, setKey] = useState(0);
  const go = (n: number) => {
    setSize(n);
    setRuns(Array.from({ length: 5 }, () => driftRun(n, 40, Math.random)));
    setKey((k) => k + 1);
  };
  const lost = runs.filter((r) => r[r.length - 1] === 0).length;
  const fixed = runs.filter((r) => r[r.length - 1] === 1).length;
  const colors = [ACC, AMB, '#4f7fbf', '#a0569b', '#7b8a3c'];
  return (
    <Figure
      title={isBn ? 'শুধু ভাগ্যের জোরে' : 'Nothing but luck'}
      controls={
        <>
          {[10, 50, 500].map((n) => (
            <Btn key={n} pressed={n === size} onClick={() => go(n)}>
              {isBn ? `${num(n, true)}টি প্রাণী` : `${n} animals`}
            </Btn>
          ))}
          <Btn onClick={() => go(size)}>{isBn ? 'আবার চালাও' : 'Run again'}</Btn>
        </>
      }
      note={
        isBn
          ? `পাঁচটি দ্বীপ, শুরুতে সবখানে অর্ধেক পাখি নীল। ৪০ প্রজন্ম পরে ${num(lost, true)}টি দ্বীপে নীল হারিয়ে গেছে, ${num(fixed, true)}টিতে সবাই নীল। কোনো রঙেরই বাড়তি সুবিধা ছিল না।`
          : `Five islands, each starting with half its birds blue. After 40 generations blue is gone from ${lost} and has taken over ${fixed}. Neither colour had any advantage.`
      }
    >
      <svg viewBox="0 0 620 230" className="w-full" role="img" aria-label={isBn ? 'প্রজন্ম ধরে নীল পাখির ভাগ' : 'Share of blue birds over generations'}>
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1="56" x2="610" y1={190 - v * 170} y2={190 - v * 170} stroke={LINE} />
            <text x="48" y={195 - v * 170} textAnchor="end" fontSize="14" fill={MUTED}>{num(v * 100, isBn)}%</text>
          </g>
        ))}
        {runs.map((r, i) => (
          <polyline
            key={`${key}-${i}`}
            className="diagram-draw"
            pathLength={1}
            points={r.map((v, g) => `${56 + (g / 40) * 554},${190 - v * 170}`).join(' ')}
            fill="none"
            stroke={colors[i]}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        ))}
        <text x="333" y="220" textAnchor="middle" fontSize="14" fill={MUTED}>{isBn ? 'প্রজন্ম (০ থেকে ৪০)' : 'Generations (0 to 40)'}</text>
      </svg>
    </Figure>
  );
}

/* ---------- Gene flow between two islands ---------- */
export function GeneFlowDiagram({ isBn }: DiagramProps) {
  const [open, setOpen] = useState(false);
  const [t, setT] = useState({ a: 0.05, b: 0.95 });
  const { ref, isInView } = useInViewport<HTMLDivElement>();
  useTicker(open && isInView && t.b - t.a > 0.04, 700, () =>
    setT(({ a, b }) => ({ a: a + (b - a) * 0.12, b: b - (b - a) * 0.12 }))
  );
  const island = (cx: number, share: number, id: string) => (
    <g>
      <ellipse cx={cx} cy="112" rx="125" ry="78" fill="#d9c58f" stroke="#a78f55" />
      {Array.from({ length: 16 }, (_, i) => (
        <circle
          key={`${id}${i}`}
          cx={cx - 78 + (i % 4) * 52 + ((i * 17) % 13) - 6}
          cy={72 + Math.floor(i / 4) * 27}
          r="9"
          fill={i / 16 < share ? '#c2410c' : '#1d6fa5'}
          stroke="#fff"
          strokeWidth="1.5"
          style={{ transition: 'fill 600ms' }}
        />
      ))}
    </g>
  );
  return (
    <div ref={ref}>
      <Figure
        title={isBn ? 'দুই দ্বীপ, একটা সেতু' : 'Two islands and a bridge'}
        controls={
          <>
            <Btn primary onClick={() => setOpen((o) => !o)}>
              {open ? (isBn ? 'সেতু তুলে দাও' : 'Remove the bridge') : isBn ? 'সেতু বানাও' : 'Build a bridge'}
            </Btn>
            <Btn onClick={() => { setOpen(false); setT({ a: 0.05, b: 0.95 }); }}>{isBn ? 'শুরুতে ফেরো' : 'Reset'}</Btn>
          </>
        }
        note={
          open
            ? isBn ? 'প্রাণীরা যাতায়াত করছে, সঙ্গে জিনও। দুই দ্বীপ ধীরে ধীরে একরকম হয়ে যাচ্ছে।' : 'Animals cross, and their genes cross with them. The islands become more alike.'
            : isBn ? 'যাতায়াত নেই। প্রতিটি দ্বীপ নিজের রং নিয়ে আছে।' : 'Nobody crosses. Each island keeps its own mix.'
        }
      >
        <svg viewBox="0 0 620 220" className="w-full" role="img" aria-label={isBn ? 'দুই দ্বীপের প্রাণী' : 'Animals on two islands'}>
          <rect width="620" height="220" rx="12" fill="#a9d2e4" />
          <rect x="245" y="104" width="130" height="16" fill="#8a6545" style={{ opacity: open ? 1 : 0, transition: 'opacity 400ms' }} />
          {island(140, t.a, 'a')}
          {island(480, t.b, 'b')}
          {open && (
            <>
              <circle r="8" cy="108" fill="#1d6fa5" stroke="#fff" className="diagram-cross" />
              <circle r="8" cy="116" fill="#c2410c" stroke="#fff" className="diagram-cross diagram-cross-back" />
            </>
          )}
        </svg>
      </Figure>
    </div>
  );
}

/* ---------- Darwin's finches in the 1977 drought (illustrative shapes) ---------- */
const BEFORE = [3, 9, 18, 26, 22, 13, 6, 3];
const AFTER = [0, 0, 1, 3, 5, 5, 3, 2];

export function FinchDiagram({ isBn }: DiagramProps) {
  const [step, setStep] = useState(0);
  const bars = step === 0 ? BEFORE : AFTER;
  const mean = bars.reduce((s, v, i) => s + v * i, 0) / bars.reduce((s, v) => s + v, 0);
  const x = (i: number) => 60 + i * 68;
  const beak = 10 + mean * 4;
  return (
    <Figure
      title={isBn ? 'খরার আগে ও পরে' : 'Before and after the drought'}
      controls={
        <>
          <Btn pressed={step === 0} onClick={() => setStep(0)}>{isBn ? '১৯৭৬: বৃষ্টি ছিল' : '1976: rain'}</Btn>
          <Btn pressed={step === 1} onClick={() => setStep(1)}>{isBn ? '১৯৭৭-এর খরার পরে' : 'After the 1977 drought'}</Btn>
        </>
      }
      note={
        (step === 0
          ? isBn ? 'নরম ছোট বীজ প্রচুর, তাই সব ধরনের ঠোঁটই চলে।' : 'There are plenty of small soft seeds, so most beaks will do.'
          : isBn ? 'শক্ত বড় বীজই শুধু পড়ে আছে। বেশির ভাগ পাখি মারা গেছে, মোটা ঠোঁটের পাখি তুলনায় বেশি টিকেছে।' : 'Only big hard seeds are left. Most birds died, and those with deep beaks survived more often.') +
        (isBn ? ' (স্তম্ভগুলো বোঝানোর জন্য আঁকা, আসল মাপ নয়।)' : ' (The bars are a sketch to show the pattern, not the measured data.)')
      }
    >
      <svg viewBox="0 0 620 240" className="w-full" role="img" aria-label={isBn ? 'ঠোঁটের গভীরতা অনুযায়ী পাখির সংখ্যা' : 'Number of birds by beak depth'}>
        <g transform="translate(500 58)">
          <circle r="30" fill="#5a4a3c" />
          <circle cx="10" cy="-8" r="4" fill="#fff" />
          <path d={`M24 ${-beak / 2}Q${44 + beak / 2} -4 ${62 + beak / 3} 4Q40 ${beak / 2 + 4} 22 ${beak / 2}Z`} fill="#c98b3c" stroke="#6b4517" style={{ transition: 'd 600ms' }} />
        </g>
        {bars.map((v, i) => (
          <rect key={i} x={x(i) - 26} width="52" rx="4" y={200 - v * 6.2} height={v * 6.2} fill={ACC} style={{ transition: 'y 700ms, height 700ms' }} />
        ))}
        <line x1="26" x2="600" y1="200" y2="200" stroke={INK} />
        <g style={{ transform: `translateX(${x(mean)}px)`, transition: 'transform 700ms' }}>
          <line y1="24" y2="200" stroke={AMB} strokeWidth="2.5" strokeDasharray="6 5" />
          <text x="-6" y="20" fontSize="14" textAnchor="middle" fill={AMB}>{isBn ? 'গড়' : 'average'}</text>
        </g>
        <text x="30" y="225" fontSize="14" fill={MUTED}>{isBn ? 'সরু ঠোঁট' : 'shallow beak'}</text>
        <text x="600" y="225" fontSize="14" textAnchor="end" fill={MUTED}>{isBn ? 'মোটা ঠোঁট' : 'deep beak'}</text>
      </svg>
    </Figure>
  );
}

/* ---------- Lenski's flasks: grow, move a drop, repeat ---------- */
export function FlasksDiagram({ isBn }: DiagramProps) {
  const [day, setDay] = useState(0);
  const [run, setRun] = useState(false);
  const { ref, isInView } = useInViewport<HTMLDivElement>();
  useTicker(run && isInView, 1000, () => setDay((d) => d + 1));
  const phase = day % 5;
  return (
    <div ref={ref}>
      <Figure
        title={isBn ? 'প্রতিদিন নতুন ফ্লাস্ক' : 'A fresh flask every day'}
        controls={
          <>
            <Btn primary onClick={() => setRun((r) => !r)}>{run ? (isBn ? 'থামাও' : 'Pause') : isBn ? 'চালাও' : 'Play'}</Btn>
            <Btn onClick={() => { setRun(false); setDay(0); }}>{isBn ? 'শুরুতে ফেরো' : 'Reset'}</Btn>
          </>
        }
        note={
          isBn
            ? `দিন ${num(day, true)}: প্রায় ${num(Math.round(day * 6.64), true)} প্রজন্ম। প্রতিদিন এক শতাংশ তরল নতুন খাবারে যায়, আর ব্যাকটেরিয়া আবার শত গুণ বাড়ে।`
            : `Day ${day}: about ${Math.round(day * 6.64)} generations. One percent moves to fresh food each day, then the bacteria grow a hundredfold again.`
        }
      >
        <svg viewBox="0 0 620 190" className="w-full" role="img" aria-label={isBn ? 'পাঁচটি ফ্লাস্ক' : 'Five flasks in a row'}>
          {[0, 1, 2, 3, 4].map((i) => {
            const full = i < phase || (i === phase && !run);
            const active = i === phase;
            return (
              <g key={i} transform={`translate(${62 + i * 124} 0)`}>
                <path d="M-14 24V66L-46 140Q-50 156-34 156H34Q50 156 46 140L14 66V24" fill="none" stroke={INK} strokeWidth="2.5" />
                <path d="M-33 112L-44 140Q-47 153-34 153H34Q47 153 44 140L33 112Z" fill={full || active ? '#d8b24a' : '#efe3b8'} opacity={full ? 0.95 : active ? 0.7 : 0.45} style={{ transition: 'fill 900ms, opacity 900ms' }} />
                {(full || active) && [0, 1, 2, 3, 4, 5].map((d) => (
                  <ellipse key={d} cx={-26 + d * 11} cy={126 + ((d * 7) % 17)} rx="4.5" ry="2.4" fill="#6b4517" />
                ))}
                <text y="180" textAnchor="middle" fontSize="14" fill={active ? AMB : MUTED}>
                  {isBn ? 'দিন' : 'day'} {num(day - phase + i, isBn)}
                </text>
                {i < 4 && <path d="M30 46Q62 14 94 42" fill="none" stroke={i < phase ? ACC : LINE} strokeWidth="2.5" strokeDasharray="5 5" />}
              </g>
            );
          })}
        </svg>
      </Figure>
    </div>
  );
}

/* ---------- Speciation: a river divides one population ---------- */
export function SplitDiagram({ isBn }: DiagramProps) {
  const [s, setS] = useState(0);
  const steps = isBn
    ? ['একটাই দল। সবাই সবার সঙ্গে প্রজনন করতে পারে।', 'নদী দলটাকে দুই ভাগ করল। যাতায়াত বন্ধ।', 'দুই পাশে আলাদা মিউটেশন জমছে, পরিবেশও আলাদা।', 'হাজার হাজার প্রজন্ম পরে দুই দল দেখতে ও আচরণে আলাদা।', 'নদী শুকিয়ে গেছে, দুই দল আবার মিশছে। কিন্তু তারা আর একসঙ্গে প্রজনন করে না। এখন তারা দুই প্রজাতি।']
    : ['One population. Anyone can breed with anyone.', 'A river cuts it in two. Nobody crosses.', 'Each side collects its own mutations, in its own surroundings.', 'Thousands of generations later the two sides look and behave differently.', 'The river dries up and they meet again, but they no longer breed together. Now there are two species.'];
  const left = ['#8a7a5c', '#8a7a5c', '#9c7440', '#b4660f', '#b4660f'][s];
  const right = ['#8a7a5c', '#8a7a5c', '#5c7d6e', '#0f766e', '#0f766e'][s];
  const river = s >= 1 && s <= 3;
  return (
    <Figure
      title={isBn ? 'সময় এগিয়ে নাও' : 'Move time forward'}
      controls={<StepSlider label={isBn ? 'সময়' : 'Time'} value={s} max={4} onChange={setS} />}
      note={steps[s]}
    >
      <svg viewBox="0 0 620 220" className="w-full" role="img" aria-label={steps[s]}>
        <rect width="620" height="220" rx="12" fill="#cfd9b4" />
        <path d="M296 0Q336 55 300 110T310 220" fill="none" stroke="#4e9bc4" strokeWidth={river ? 46 : 0} style={{ transition: 'stroke-width 800ms' }} />
        {Array.from({ length: 14 }, (_, i) => {
          const isL = i < 7;
          const k = i % 7;
          const mixed = s === 0 || s === 4;
          const x = mixed
            ? 50 + ((k % 4) * 2 + (isL ? 0 : 1)) * 72 + (k > 3 ? 72 : 0)
            : (isL ? 48 : 385) + (k % 4) * 58 + (k > 3 ? 26 : 0);
          return (
            <g key={i} style={{ transform: `translate(${x}px, ${k > 3 ? 150 : 70}px)`, transition: 'transform 900ms' }}>
              <ellipse rx={isL && s > 2 ? 19 : 15} ry={!isL && s > 2 ? 16 : 11} fill={isL ? left : right} style={{ transition: 'fill 900ms' }} />
              <circle cx="14" cy="-8" r="8" fill={isL ? left : right} style={{ transition: 'fill 900ms' }} />
              {isL && s > 1 && <path d="M10-14L6-28M17-15L20-29" stroke={left} strokeWidth="3" />}
              {!isL && s > 1 && <path d="M-14 0Q-30-6-32-20" stroke={right} strokeWidth="4" fill="none" />}
              <circle cx="17" cy="-10" r="1.8" fill="#fff" />
            </g>
          );
        })}
      </svg>
    </Figure>
  );
}

/* ---------- Antibiotic resistance ---------- */
const CELLS = 60;
export function ResistanceDiagram({ isBn }: DiagramProps) {
  const start = () => Array.from({ length: CELLS }, (_, i) => (i === 17 || i === 42 ? 2 : 1));
  const [cells, setCells] = useState<number[]>(start); // 0 empty, 1 sensitive, 2 resistant
  const [note, setNote] = useState(0);
  const r = cells.filter((c) => c === 2).length;
  const s = cells.filter((c) => c === 1).length;
  const drug = () => {
    setCells((c) => c.map((v) => (v === 1 && Math.random() < 0.85 ? 0 : v)));
    setNote(1);
  };
  const grow = () => {
    setCells((c) => {
      const alive = c.filter(Boolean);
      return alive.length ? c.map((v) => v || alive[Math.floor(Math.random() * alive.length)]) : c;
    });
    setNote(2);
  };
  const notes = isBn
    ? ['হলুদ দুটো আগে থেকেই ওষুধ সহ্য করতে পারে। ওষুধ দাও।', 'বেশির ভাগ সাধারণ ব্যাকটেরিয়া মরে গেছে। জায়গা এখন ফাঁকা।', 'যারা বেঁচে ছিল, তারাই জায়গা ভরাল। আবার ওষুধ দাও, দেখো কী হয়।']
    : ['The two amber ones could already cope with the drug. Give a dose.', 'Most ordinary bacteria are dead. There is empty space now.', 'Survivors filled the space. Give another dose and see what is left.'];
  return (
    <Figure
      title={isBn ? 'ওষুধ দিলে কে টিকে থাকে?' : 'Who is left after the drug?'}
      controls={
        <>
          <Btn primary onClick={drug}>{isBn ? 'ওষুধ দাও' : 'Give a dose'}</Btn>
          <Btn onClick={grow}>{isBn ? 'বাড়তে দাও' : 'Let them grow'}</Btn>
          <Btn onClick={() => { setCells(start()); setNote(0); }}>{isBn ? 'শুরুতে ফেরো' : 'Reset'}</Btn>
        </>
      }
      note={`${notes[note]} ${isBn ? `সাধারণ ${num(s, true)}, প্রতিরোধী ${num(r, true)}।` : `Ordinary: ${s}. Resistant: ${r}.`}`}
    >
      <svg viewBox="0 0 620 220" className="w-full" role="img" aria-label={isBn ? 'পাত্রে ব্যাকটেরিয়া' : 'Bacteria in a dish'}>
        <rect x="4" y="4" width="612" height="212" rx="60" fill="var(--bg-raised)" stroke={LINE} strokeWidth="3" />
        {cells.map((c, i) => (
          <rect
            key={i}
            x={64 + (i % 12) * 42 + ((i * 13) % 9)}
            y={26 + Math.floor(i / 12) * 36 + ((i * 7) % 9)}
            width="28"
            height="13"
            rx="6.5"
            fill={c === 2 ? AMB : ACC}
            style={{ opacity: c ? 1 : 0, transform: `scale(${c ? 1 : 0.2})`, transformBox: 'fill-box', transformOrigin: 'center', transition: 'opacity 500ms, transform 500ms' }}
          />
        ))}
      </svg>
    </Figure>
  );
}

/* ---------- Dice: one lucky throw against keeping the sixes ---------- */
export function DiceDiagram({ isBn }: DiagramProps) {
  const roll = () => 1 + Math.floor(Math.random() * 6);
  const fresh = () => Array.from({ length: 10 }, roll);
  const [a, setA] = useState<number[]>(fresh);
  const [b, setB] = useState<number[]>(fresh);
  const [n, setN] = useState(0);
  const [run, setRun] = useState(false);
  const done = b.every((d) => d === 6);
  useTicker(run && !done, 450, () => {
    setA(fresh());
    setB((p) => p.map((d) => (d === 6 ? 6 : roll())));
    setN((v) => v + 1);
  });
  const row = (dice: number[], y: number, label: string) => (
    <g>
      <text x="10" y={y - 10} fontSize="15" fill={INK}>{label}</text>
      {dice.map((d, i) => (
        <g key={i} transform={`translate(${10 + i * 61} ${y})`}>
          <rect width="50" height="50" rx="9" fill={d === 6 ? ACC : 'var(--bg-raised)'} stroke={LINE} style={{ transition: 'fill 200ms' }} />
          <text x="25" y="33" textAnchor="middle" fontSize="22" fill={d === 6 ? 'var(--on-accent)' : INK}>{num(d, isBn)}</text>
        </g>
      ))}
    </g>
  );
  return (
    <Figure
      title={isBn ? 'দশটা ছক্কা চাই। কোন পথে আগে হবে?' : 'You need ten sixes. Which way gets there?'}
      controls={
        <>
          <Btn primary onClick={() => setRun((r) => !r)} disabled={done}>{run && !done ? (isBn ? 'থামাও' : 'Pause') : isBn ? 'গড়াও' : 'Start rolling'}</Btn>
          <Btn onClick={() => { setA(fresh()); setB(fresh()); setN(0); setRun(false); }}>{isBn ? 'শুরুতে ফেরো' : 'Reset'}</Btn>
        </>
      }
      note={
        done
          ? isBn ? `ছক্কা রেখে দেওয়ার দল ${num(n, true)} বারে শেষ করেছে। একবারে দশটা ছক্কার সম্ভাবনা প্রায় ছয় কোটিতে এক।` : `Keeping the sixes took ${n} rolls. Getting all ten in one throw is about a 1 in 60 million shot.`
          : isBn ? `চাল ${num(n, true)}। ওপরের দল প্রতিবার শূন্য থেকে শুরু করে। নিচের দল ভালোটা রেখে দেয়, নির্বাচনও তা-ই করে।` : `Roll ${n}. The top row starts over each time. The bottom row keeps what worked, as selection does.`
      }
    >
      <svg viewBox="0 0 620 200" className="w-full" role="img" aria-label={isBn ? 'দুই সারি ছক্কা' : 'Two rows of dice'}>
        {row(a, 32, isBn ? 'প্রতিবার সব নতুন করে' : 'Throw everything again')}
        {row(b, 136, isBn ? 'ছক্কা রেখে বাকিগুলো' : 'Keep the sixes')}
      </svg>
    </Figure>
  );
}

/* ---------- Bacteria crossing a giant plate (after Baym et al. 2016) ---------- */
const DOSES = ['0', '3', '30', '300', '3000'];
export function PlateDiagram({ isBn }: DiagramProps) {
  const [day, setDay] = useState(0);
  const [run, setRun] = useState(false);
  const { ref, isInView } = useInViewport<HTMLDivElement>();
  useTicker(run && isInView && day < 11, 800, () => setDay((d) => d + 1));
  const reach = Math.min(1, day / 11);
  return (
    <div ref={ref}>
      <Figure
        title={isBn ? '১১ দিনে বিবর্তন, ক্যামেরার সামনে' : 'Evolution on camera in 11 days'}
        controls={
          <>
            <Btn primary disabled={day >= 11} onClick={() => setRun((r) => !r)}>{run && day < 11 ? (isBn ? 'থামাও' : 'Pause') : isBn ? 'চালাও' : 'Play'}</Btn>
            <Btn onClick={() => { setRun(false); setDay(0); }}>{isBn ? 'শুরুতে ফেরো' : 'Reset'}</Btn>
          </>
        }
        note={
          day >= 11
            ? isBn ? 'প্রায় ১১ দিনে ব্যাকটেরিয়া এমন ওষুধে বাড়ছে, যা শুরুর মাত্রার হাজার গুণ।' : 'In about 11 days the bacteria are growing in 1,000 times the dose that stopped them at the first line.'
            : isBn ? `দিন ${num(day, true)}। প্রতিটি দাগে সবাই আটকে যায়, যতক্ষণ না কোনো একটা মিউট্যান্ট পার হয়।` : `Day ${day}. Everyone stops at each line until a mutant gets across.`
        }
      >
        <svg viewBox="0 0 620 210" className="w-full" role="img" aria-label={isBn ? 'ওষুধের মাত্রা বাড়তে থাকা প্লেট' : 'A plate with rising drug doses'}>
          {DOSES.map((d, i) => (
            <g key={d}>
              <rect x={i * 124} width="124" height="170" fill="#1a2328" opacity={1 - i * 0.07} />
              <line x1={i * 124} x2={i * 124} y2="170" stroke="#6b7c84" />
              <text x={i * 124 + 62} y="196" textAnchor="middle" fontSize="15" fill={INK}>{num(d, isBn)}x</text>
            </g>
          ))}
          {[0, 1, 2, 3, 4, 5].map((l) => {
            const w = Math.max(10, reach * 620 - ((l * 37) % 60) * (day >= 11 ? 0 : 1));
            return <rect key={l} y={4 + l * 27.5} height="24" rx="12" width={w} fill="#efe9d6" opacity="0.9" style={{ transition: 'width 750ms ease-out' }} />;
          })}
        </svg>
      </Figure>
    </div>
  );
}

/* ---------- Gene duplication and colour vision ---------- */
export function DuplicationDiagram({ isBn }: DiagramProps) {
  const [s, setS] = useState(0);
  const notes = isBn
    ? ['একটা জিন, একটা কাজ: লম্বা তরঙ্গের আলো ধরা। নীলের জন্য আরেকটা জিন আছে, সেটা এখানে দেখানো হয়নি।', 'কপি করার ভুলে জিনটা দুবার লেখা হয়েছে। এখন একটা বাড়তি।', 'পুরোনোটা কাজ চালাচ্ছে, তাই বাড়তিটায় বদল এলেও ক্ষতি নেই।', 'এখন দুটো আলাদা সেন্সর: একটা লালের দিকে, একটা সবুজের দিকে। লাল ফল সবুজ পাতার মধ্যে চোখে পড়ে।']
    : ['One gene, one job: catching long-wave light. There is a separate gene for blue, not drawn here.', 'A copying slip writes the gene twice. Now there is a spare.', 'The original keeps working, so changes in the spare do no harm.', 'Now there are two sensors, one tuned toward red and one toward green. Red fruit stands out against green leaves.'];
  const fruit = s === 3 ? '#cf3a2b' : '#8f8a3a';
  const leaf = s === 3 ? '#3f8f45' : '#858a3e';
  return (
    <Figure
      title={isBn ? 'একটা জিন থেকে দুটো' : 'How one gene became two'}
      controls={<StepSlider label={isBn ? 'ধাপ' : 'Step'} value={s} max={3} onChange={setS} />}
      note={notes[s]}
    >
      <svg viewBox="0 0 620 200" className="w-full" role="img" aria-label={notes[s]}>
        <line x1="20" x2="370" y1="100" y2="100" stroke={INK} strokeWidth="3" />
        <rect x="50" y="72" width="120" height="56" rx="10" fill={ACC} />
        <text x="110" y="106" textAnchor="middle" fontSize="16" fill="var(--on-accent)">{isBn ? 'মূল জিন' : 'original'}</text>
        <g style={{ transform: `translateX(${s ? 0 : -170}px)`, opacity: s ? 1 : 0, transition: 'transform 800ms, opacity 500ms' }}>
          <rect x="220" y="72" width="120" height="56" rx="10" fill={s === 3 ? '#cf3a2b' : ACC} style={{ transition: 'fill 700ms' }} />
          <text x="280" y="106" textAnchor="middle" fontSize="16" fill={s === 3 ? '#fff' : 'var(--on-accent)'}>{s === 3 ? (isBn ? 'নতুন কাজ' : 'new job') : isBn ? 'বাড়তি কপি' : 'spare copy'}</text>
          {s >= 2 && [238, 268, 306, 326].map((x) => <rect key={x} x={x} y="112" width="5" height="22" fill={AMB} />)}
        </g>
        <g transform="translate(500 100)">
          <circle r="88" fill={leaf} style={{ transition: 'fill 800ms' }} />
          {[[-34, -26], [22, -40], [36, 18], [-18, 34], [2, -2]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="14" fill={fruit} style={{ transition: 'fill 800ms' }} />
          ))}
        </g>
        <text x="195" y="180" textAnchor="middle" fontSize="14" fill={MUTED}>{isBn ? 'ডানে: প্রাণীটা গাছটাকে যেমন দেখে (আন্দাজ)' : 'Right: roughly what the animal sees'}</text>
      </svg>
    </Figure>
  );
}
