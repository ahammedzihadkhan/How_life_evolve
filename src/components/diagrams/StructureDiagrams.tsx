import { useEffect, useState } from 'react';
import { useInViewport } from '../../hooks/useInViewport';
import { Btn, Figure, num, StepSlider, type DiagramProps } from './kit';
import { calendarDate } from './model';

const INK = 'var(--ink-primary)';
const MUTED = 'var(--ink-muted)';
const LINE = 'var(--hairline-strong)';
const ACC = 'var(--accent)';
const AMB = 'var(--accent-amber)';

/* ---------- Ladder or bush ---------- */
export function BushDiagram({ isBn }: DiagramProps) {
  const [bush, setBush] = useState(false);
  const names = isBn ? ['গিবন', 'ওরাংওটাং', 'গরিলা', 'শিম্পাঞ্জি', 'মানুষ'] : ['Gibbon', 'Orangutan', 'Gorilla', 'Chimpanzee', 'Human'];
  const tipX = [70, 190, 310, 430, 550];
  return (
    <Figure
      title={isBn ? 'মই, নাকি ঝোপ?' : 'A ladder or a bush?'}
      controls={
        <>
          <Btn pressed={!bush} onClick={() => setBush(false)}>{isBn ? 'পোস্টারের ছবি' : 'The poster version'}</Btn>
          <Btn pressed={bush} onClick={() => setBush(true)}>{isBn ? 'আসল ছবি' : 'What we actually find'}</Btn>
        </>
      }
      note={
        bush
          ? isBn ? 'সবাই আজ বেঁচে আছে, তাই সবাই একই উচ্চতায়। প্রতিটি জোড়ায় একজন করে পুরোনো পূর্বপুরুষ, যে এখন আর নেই।' : 'All five are alive today, so they sit at the same height. Each fork is an ancestor that is long gone.'
          : isBn ? 'এটা ভুল। গিবন কখনো ওরাংওটাং হয়নি, শিম্পাঞ্জিও মানুষ হতে যাচ্ছে না।' : 'This is wrong. Gibbons never turned into orangutans, and chimps are not on their way to becoming us.'
      }
    >
      <svg viewBox="0 0 620 250" className="w-full" role="img" aria-label={isBn ? 'এপদের সম্পর্ক' : 'How apes are related'}>
        {bush ? (
          <g key="b" fill="none" stroke={ACC} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path className="diagram-draw" pathLength={1} d="M310 240V215H70V52" />
            <path className="diagram-draw" pathLength={1} d="M310 215H380V175H190V52" />
            <path className="diagram-draw" pathLength={1} d="M380 175H430V135H310V52" />
            <path className="diagram-draw" pathLength={1} d="M430 135H490V95H430V52M490 95H550V52" />
          </g>
        ) : (
          <g key="l">
            {tipX.map((x, i) => (
              <rect key={x} x={x - 50} y={205 - i * 34} width="100" height={35 + i * 34} fill={AMB} opacity={0.35 + i * 0.13} />
            ))}
            <path d="M40 150L520 26M520 26L498 22M520 26L506 44" stroke={AMB} strokeWidth="3" fill="none" />
          </g>
        )}
        {names.map((n, i) => (
          <text key={n} x={tipX[i]} y={bush ? 36 : 195 - i * 34} textAnchor="middle" fontSize="15" fill={INK} style={{ transition: 'y 500ms' }}>{n}</text>
        ))}
        {!bush && <path d="M20 30L600 235M600 30L20 235" stroke="var(--semantic-neg)" strokeWidth="4" opacity="0.35" />}
      </svg>
    </Figure>
  );
}

/* ---------- History timeline ---------- */
const EVENTS: Array<[number, string, string, string, string]> = [
  [1809, 'Lamarck', 'Lamarck argues that species change, though his explanation is wrong.', 'লামার্ক', 'লামার্ক বলেন প্রজাতি বদলায়। তাঁর ব্যাখ্যাটা অবশ্য ভুল ছিল।'],
  [1831, 'Beagle', 'Darwin sails on HMS Beagle and is away for almost five years.', 'বিগল', 'ডারউইন এইচএমএস বিগল জাহাজে যাত্রা করেন, ফেরেন প্রায় পাঁচ বছর পরে।'],
  [1858, 'Wallace', "Wallace's letter arrives. His paper and Darwin's are read on the same evening in London.", 'ওয়ালেস', 'ওয়ালেসের চিঠি আসে। লন্ডনে একই সন্ধ্যায় দুজনের লেখা পড়া হয়।'],
  [1859, 'Origin', 'On the Origin of Species is published. The first printing sells out to booksellers at once.', 'অরিজিন', 'অন দ্য অরিজিন অব স্পিশিস প্রকাশিত হয়। প্রথম ছাপা সঙ্গে সঙ্গেই বিক্রেতারা তুলে নেন।'],
  [1866, 'Mendel', "Mendel publishes his pea experiments. Almost nobody reads them.", 'মেন্ডেল', 'মেন্ডেল মটরশুঁটির পরীক্ষা ছাপেন। প্রায় কেউ পড়েনি।'],
  [1900, 'Peas again', "Three botanists rediscover Mendel's rules.", 'আবার মটর', 'তিন উদ্ভিদবিদ মেন্ডেলের নিয়ম নতুন করে খুঁজে পান।'],
  [1953, 'DNA', 'The double helix shows how genes can be copied.', 'ডিএনএ', 'ডাবল হেলিক্স দেখায় জিন কীভাবে কপি হয়।'],
  [2005, 'Chimp genome', 'The chimpanzee genome is published. Letter by letter, matching stretches differ from ours by about 1.2 percent.', 'শিম্পাঞ্জির জিনোম', 'শিম্পাঞ্জির জিনোম প্রকাশিত হয়। মিলিয়ে পড়া যায় এমন অংশে আমাদের সঙ্গে অক্ষরের তফাত প্রায় ১.২ শতাংশ।'],
];

export function TimelineDiagram({ isBn }: DiagramProps) {
  const [i, setI] = useState(0);
  const e = EVENTS[i];
  return (
    <Figure
      title={isBn ? 'দুই শতকের গল্প' : 'Two centuries in eight stops'}
      controls={
        <>
          <Btn disabled={i === 0} onClick={() => setI(i - 1)}>{isBn ? 'আগের' : 'Back'}</Btn>
          <Btn primary disabled={i === EVENTS.length - 1} onClick={() => setI(i + 1)}>{isBn ? 'পরের' : 'Next'}</Btn>
        </>
      }
      note={`${num(e[0], isBn)}: ${isBn ? e[4] : e[2]}`}
    >
      <ol className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {EVENTS.map((ev, k) => (
          <li key={ev[0]} className="min-w-0">
            <button
              type="button"
              onClick={() => setI(k)}
              aria-current={k === i ? 'step' : undefined}
              className="btn-transition flex h-full w-full flex-col items-center gap-1 rounded-[8px] border px-1 py-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              style={{ borderColor: k === i ? ACC : 'var(--hairline)', backgroundColor: k <= i ? 'var(--accent-soft)' : 'transparent' }}
            >
              <span className="text-[14px] font-medium text-[var(--ink-primary)]">{num(ev[0], isBn)}</span>
              <span className="text-[12px] text-[var(--ink-secondary)]">{isBn ? ev[3] : ev[1]}</span>
            </button>
          </li>
        ))}
      </ol>
    </Figure>
  );
}

/* ---------- Interactive family tree ---------- */
interface Node { id: string; ma?: number; kids?: [Node, Node]; en?: string; bn?: string }
const tip = (id: string, en: string, bn: string): Node => ({ id, en, bn });
const fork = (id: string, ma: number, a: Node, b: Node): Node => ({ id, ma, kids: [a, b] });

const ANIMALS: Node = fork('n1', 430, tip('salmon', 'Salmon', 'স্যামন'),
  fork('n2', 350, tip('frog', 'Frog', 'ব্যাঙ'),
    fork('n3', 320, fork('n4', 280, tip('lizard', 'Lizard', 'টিকটিকি'), tip('pigeon', 'Pigeon', 'কবুতর')),
      fork('n5', 87, tip('mouse', 'Mouse', 'ইঁদুর'), fork('n6', 6.5, tip('chimp', 'Chimpanzee', 'শিম্পাঞ্জি'), tip('human', 'Human', 'মানুষ'))))));

const PRIMATES: Node = fork('p1', 43, tip('capuchin', 'Capuchin monkey', 'কাপুচিন বানর'),
  fork('p2', 29, tip('macaque', 'Macaque', 'রিসাস বানর'),
    fork('p3', 15, tip('orang', 'Orangutan', 'ওরাংওটাং'),
      fork('p4', 9, tip('gorilla', 'Gorilla', 'গরিলা'), fork('p5', 6.5, tip('chimp', 'Chimpanzee', 'শিম্পাঞ্জি'), tip('human', 'Human', 'মানুষ'))))));

export function TreeDiagram({ isBn, primates }: DiagramProps & { primates?: boolean }) {
  const root = primates ? PRIMATES : ANIMALS;
  const [spun, setSpun] = useState<string[]>([]);
  const [picked, setPicked] = useState<string[]>(primates ? ['macaque', 'human'] : ['frog', 'human']);

  const order: Node[] = [];
  const walk = (n: Node) => {
    if (!n.kids) return void order.push(n);
    (spun.includes(n.id) ? [...n.kids].reverse() : n.kids).forEach(walk);
  };
  walk(root);
  const gap = 38;
  const depth = (n: Node): number => (n.kids ? 1 + Math.max(...n.kids.map(depth)) : 0);
  const dMax = depth(root);
  const X = (n: Node) => 420 - (depth(n) / dMax) * 385;
  const Y = (n: Node): number => (n.kids ? (Y(n.kids[0]) + Y(n.kids[1])) / 2 : 24 + order.indexOf(n) * gap);
  const has = (n: Node, id: string): boolean => n.id === id || !!n.kids?.some((k) => has(k, id));
  let mrca = root;
  while (picked.length === 2 && mrca.kids) {
    const inside = mrca.kids.find((k) => picked.every((p) => has(k, p)));
    if (!inside) break;
    mrca = inside;
  }
  const lines: React.ReactElement[] = [];
  const draw = (n: Node) =>
    n.kids?.forEach((k) => {
      const lit = picked.length === 2 && has(mrca, n.id) && picked.some((p) => has(k, p));
      lines.push(
        <path
          key={k.id}
          d={`M${X(n)} ${Y(n)}V${Y(k)}H${X(k)}`}
          fill="none"
          stroke={lit ? AMB : MUTED}
          strokeWidth={lit ? 4.5 : 2.5}
          strokeLinejoin="round"
          style={{ transition: 'd 600ms, stroke 300ms' }}
        />
      );
      draw(k);
    });
  draw(root);
  const name = (id: string) => {
    const n = order.find((o) => o.id === id);
    return (isBn ? n?.bn : n?.en) ?? '';
  };
  const forks: string[] = [];
  const collect = (n: Node) => { if (n.kids) { forks.push(n.id); n.kids.forEach(collect); } };
  collect(root);

  return (
    <Figure
      title={isBn ? 'দুটো প্রাণী বেছে নাও' : 'Pick two animals'}
      controls={
        <>
          <Btn primary onClick={() => { const f = forks[Math.floor(Math.random() * forks.length)]; setSpun((s) => (s.includes(f) ? s.filter((x) => x !== f) : [...s, f])); }}>
            {isBn ? 'একটা জোড়া ঘোরাও' : 'Spin a fork'}
          </Btn>
          <Btn onClick={() => setSpun([])}>{isBn ? 'আগের মতো সাজাও' : 'Straighten'}</Btn>
        </>
      }
      note={
        picked.length === 2
          ? isBn
            ? `${name(picked[0])} ও ${name(picked[1])}: শেষ সাধারণ পূর্বপুরুষ প্রায় ${num(mrca.ma ?? 0, true)} মিলিয়ন বছর আগে (${num((mrca.ma ?? 0) / 10, true)} কোটি)।`
            : `${name(picked[0])} and ${name(picked[1])} last shared an ancestor roughly ${mrca.ma} million years ago.`
          : isBn ? 'আরেকটা প্রাণী বেছে নাও।' : 'Now pick a second animal.'
      }
    >
      <div className="relative mx-auto w-full max-w-[640px]">
        <svg viewBox={`0 0 620 ${order.length * gap + 14}`} className="w-full" role="img" aria-label={isBn ? 'প্রাণীদের বংশগাছ' : 'Family tree of animals'}>
          <path d={`M10 ${Y(root)}H${X(root)}`} stroke={MUTED} strokeWidth="2.5" />
          {lines}
          {picked.length === 2 && <circle cx={X(mrca)} cy={Y(mrca)} r="9" fill={AMB} style={{ transition: 'cx 500ms, cy 500ms' }} />}
          {order.map((n) => {
            const on = picked.includes(n.id);
            const toggle = () => setPicked((p) => (p.includes(n.id) ? p.filter((x) => x !== n.id) : [...p.slice(-1), n.id]));
            return (
              <g
                key={n.id}
                role="button"
                tabIndex={0}
                aria-pressed={on}
                aria-label={isBn ? n.bn : n.en}
                onClick={toggle}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } }}
                className="cursor-pointer"
                style={{ transform: `translate(430px, ${Y(n)}px)`, transition: 'transform 600ms' }}
              >
                <rect y="-16" width="184" height="32" rx="8" fill={on ? AMB : 'var(--bg-raised)'} stroke={LINE} />
                <text x="92" y="5" textAnchor="middle" fontSize="15" fill={on ? 'var(--bg-card)' : INK}>{isBn ? n.bn : n.en}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </Figure>
  );
}

/* ---------- Same bones, different limbs ---------- */
const PARTS: Array<{ id: string; color: string; en: string; bn: string }> = [
  { id: 'upper', color: '#c2410c', en: 'Upper arm: one bone', bn: 'ওপরের বাহু: একটা হাড়' },
  { id: 'fore', color: '#0f766e', en: 'Forearm: two bones', bn: 'নিচের বাহু: দুটো হাড়' },
  { id: 'wrist', color: '#7c5ab8', en: 'Wrist: small bones', bn: 'কবজি: ছোট ছোট হাড়' },
  { id: 'digits', color: '#1d6fa5', en: 'Fingers', bn: 'আঙুল' },
];
// Per animal: upper length, forearm length, thickness, finger lengths, finger spread.
const LIMBS: Array<{ en: string; bn: string; u: number; f: number; w: number; d: number[]; s: number }> = [
  { en: 'Human arm', bn: 'মানুষের হাত', u: 66, f: 58, w: 9, d: [30, 46, 50, 46, 36], s: 9 },
  { en: 'Bat wing', bn: 'বাদুড়ের ডানা', u: 42, f: 70, w: 5, d: [14, 96, 104, 94, 80], s: 19 },
  { en: 'Whale flipper', bn: 'তিমির পাখনা', u: 28, f: 32, w: 17, d: [32, 72, 80, 56, 36], s: 7 },
  { en: 'Cat leg', bn: 'বিড়ালের পা', u: 60, f: 64, w: 9, d: [12, 40, 44, 42, 34], s: 5 },
];

export function LimbsDiagram({ isBn }: DiagramProps) {
  const [sel, setSel] = useState('upper');
  const col = (id: string) => (id === sel ? PARTS.find((p) => p.id === id)!.color : '#cfc6b2');
  const part = PARTS.find((p) => p.id === sel)!;
  return (
    <Figure
      title={isBn ? 'একই হাড় খুঁজে বের করো' : 'Find the same bone in all four'}
      controls={PARTS.map((p) => (
        <Btn key={p.id} pressed={p.id === sel} onClick={() => setSel(p.id)}>{isBn ? p.bn.split(':')[0] : p.en.split(':')[0]}</Btn>
      ))}
      note={isBn ? `${part.bn}। চারটি প্রাণীতেই একই জায়গায় আছে, শুধু মাপ আলাদা। (সরল করে আঁকা)` : `${part.en}. It sits in the same place in all four animals, only the proportions differ. (Simplified drawing)`}
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {LIMBS.map((l) => {
          const yF = 14 + l.u + 5;
          const yW = yF + l.f + 6;
          const yD = yW + 17;
          return (
            <div key={l.en} className="min-w-0 text-center">
              <svg viewBox="0 0 140 270" className="mx-auto h-[210px] w-full" aria-hidden="true">
                <g stroke="#5b5241" strokeWidth="1.2" style={{ transition: 'fill 300ms' }}>
                  <rect x={70 - l.w / 2 - 2} y="14" width={l.w + 4} height={l.u} rx={l.w / 2} fill={col('upper')} />
                  <rect x={70 - l.w - 2} y={yF} width={l.w} height={l.f} rx={l.w / 2} fill={col('fore')} />
                  <rect x="72" y={yF} width={l.w} height={l.f} rx={l.w / 2} fill={col('fore')} />
                  {[0, 1, 2, 3].map((i) => <circle key={i} cx={58 + i * 8} cy={yW + 4} r="4" fill={col('wrist')} />)}
                  {[0, 1, 2].map((i) => <circle key={i} cx={62 + i * 8} cy={yW + 11} r="4" fill={col('wrist')} />)}
                  {l.d.map((len, i) => (
                    <g key={i} transform={`translate(${56 + i * 7} ${yD}) rotate(${(2 - i) * l.s})`}>
                      {[0, 1, 2].map((j) => (
                        <rect key={j} x={-l.w / 4 - 1} y={j * (len / 3)} width={l.w / 2 + 2} height={len / 3 - 1.5} rx="2" fill={col('digits')} />
                      ))}
                    </g>
                  ))}
                </g>
              </svg>
              <div className="text-[13px] text-[var(--ink-primary)]">{isBn ? l.bn : l.en}</div>
            </div>
          );
        })}
      </div>
    </Figure>
  );
}

/* ---------- Rock layers ---------- */
const LAYERS: Array<[number, string, string, string, string, string]> = [
  [20, '#d9c48f', 'Grazing mammals', 'Horses, early elephants and grasses. No large dinosaurs.', 'ঘাসখেকো স্তন্যপায়ী', 'ঘোড়া, আদি হাতি, ঘাস। বড় ডাইনোসর নেই।'],
  [100, '#b9a06b', 'Dinosaurs and first flowers', 'Large dinosaurs, small mammals, and the first flowering plants spreading.', 'ডাইনোসর ও প্রথম ফুল', 'বড় ডাইনোসর, ছোট স্তন্যপায়ী আর ছড়িয়ে পড়তে থাকা প্রথম ফুলের গাছ।'],
  [300, '#8c8a63', 'Coal forests', 'Giant ferns, big insects, amphibians and the earliest reptiles. No flowers, no mammals.', 'কয়লার বন', 'দৈত্যাকার ফার্ন, বড় পোকা, উভচর আর প্রথম সরীসৃপ। ফুল বা স্তন্যপায়ী নেই।'],
  [375, '#7d6f6a', 'Fish near the shore', 'Fleshy-finned fish, and creatures such as Tiktaalik starting to prop themselves up.', 'তীরের কাছের মাছ', 'মাংসল পাখনার মাছ, আর টিকটালিকের মতো প্রাণী যারা ভর দিয়ে উঠতে শুরু করেছে।'],
  [510, '#5f5a63', 'Trilobites', 'Sea animals with shells and jointed legs. Nothing with a backbone on land yet.', 'ট্রাইলোবাইট', 'খোলস আর জোড়া লাগানো পায়ের সামুদ্রিক প্রাণী। ডাঙায় মেরুদণ্ডী কেউ নেই।'],
];

export function LayersDiagram({ isBn }: DiagramProps) {
  const [i, setI] = useState(3);
  const l = LAYERS[i];
  return (
    <Figure
      title={isBn ? 'নিচে মানে পুরোনো' : 'Deeper means older'}
      note={`${isBn ? `প্রায় ${num(l[0] / 10, true)} কোটি বছর আগে। ${l[5]}` : `About ${l[0]} million years ago. ${l[3]}`}`}
    >
      <div className="overflow-hidden rounded-[10px]">
        {LAYERS.map((x, k) => (
          <button
            key={x[0]}
            type="button"
            onClick={() => setI(k)}
            aria-pressed={k === i}
            className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[14px] font-medium transition-[padding] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
            style={{ backgroundColor: x[1], color: k < 3 ? '#1b1d1a' : '#ffffff', paddingBlock: k === i ? 22 : 10, boxShadow: k === i ? 'inset 6px 0 0 var(--accent-amber)' : 'none' }}
          >
            <span className="min-w-0">{isBn ? x[4] : x[2]}</span>
            <span className="shrink-0">{isBn ? `${num(x[0] / 10, true)} কোটি বছর` : `${x[0]} million years`}</span>
          </button>
        ))}
      </div>
    </Figure>
  );
}

/* ---------- Earth's history as a calendar ---------- */
const YEAR: Array<[number, string, string]> = [
  [4540, 'Earth forms', 'পৃথিবীর জন্ম'],
  [3500, 'Microbes are leaving traces in rock', 'পাথরে জীবাণুর চিহ্ন পাওয়া যায়'],
  [2400, 'Oxygen builds up in the air', 'বাতাসে অক্সিজেন জমতে শুরু করে'],
  [1650, 'Cells with a nucleus are around', 'নিউক্লিয়াসযুক্ত কোষ দেখা যায়'],
  [575, 'Large soft-bodied sea creatures', 'নরম শরীরের বড় সামুদ্রিক প্রাণী'],
  [470, 'Plants move onto land', 'গাছ ডাঙায় ওঠে'],
  [375, 'Fish with sturdy, leg-like fins', 'পায়ের মতো শক্ত পাখনার মাছ'],
  [230, 'First dinosaurs', 'প্রথম ডাইনোসর'],
  [66, 'Asteroid strike. The big dinosaurs are gone', 'গ্রহাণুর আঘাত। বড় ডাইনোসর শেষ'],
  [0.3, 'Homo sapiens', 'হোমো সেপিয়েন্স'],
];

export function CalendarDiagram({ isBn }: DiagramProps) {
  const [i, setI] = useState(0);
  const [run, setRun] = useState(false);
  const { ref, isInView } = useInViewport<HTMLDivElement>();
  useEffect(() => {
    if (!run || !isInView) return;
    if (i >= YEAR.length - 1) return setRun(false);
    const id = window.setTimeout(() => setI(i + 1), 1500);
    return () => window.clearTimeout(id);
  }, [run, isInView, i]);
  const d = calendarDate(YEAR[i][0]);
  const when = d.toLocaleString(isBn ? 'bn-BD' : 'en-GB', {
    day: 'numeric', month: 'long', timeZone: 'UTC',
    ...(YEAR[i][0] < 1 ? { hour: 'numeric', minute: '2-digit' } : {}),
  });
  const pct = (1 - YEAR[i][0] / 4540) * 100;
  return (
    <div ref={ref}>
      <Figure
        title={isBn ? 'পৃথিবীর ইতিহাস এক বছরে' : "Earth's history in one year"}
        controls={
          <>
            <Btn primary onClick={() => { if (i === YEAR.length - 1) setI(0); setRun((r) => !r); }}>{run ? (isBn ? 'থামাও' : 'Pause') : isBn ? 'চালাও' : 'Play'}</Btn>
            <Btn disabled={i === 0} onClick={() => { setRun(false); setI(i - 1); }}>{isBn ? 'আগের' : 'Back'}</Btn>
            <Btn disabled={i === YEAR.length - 1} onClick={() => { setRun(false); setI(i + 1); }}>{isBn ? 'পরের' : 'Next'}</Btn>
          </>
        }
        note={isBn ? 'তারিখগুলো আনুমানিক। নতুন জীবাশ্ম পেলে কোনো কোনোটা একটু সরে যায়।' : 'The dates are estimates. Some of them move a little when new fossils turn up.'}
      >
        <div className="space-y-4 text-center">
          <div>
            <div className="text-[20px] font-medium text-[var(--accent-ink)]">{when}</div>
            <div className="min-h-6 text-[15px] text-[var(--ink-primary)]">{isBn ? YEAR[i][2] : YEAR[i][1]}</div>
          </div>
          <div className="relative h-5 rounded-full bg-[var(--bg-deep)]">
            <div className="absolute inset-y-0 left-0 rounded-full bg-[var(--accent)]" style={{ width: `${pct}%`, transition: 'width 1100ms' }} />
          </div>
          <div className="flex justify-between text-[12px] text-[var(--ink-muted)]">
            <span>{isBn ? '১ জানুয়ারি' : '1 January'}</span>
            <span>{isBn ? '৩১ ডিসেম্বর' : '31 December'}</span>
          </div>
        </div>
      </Figure>
    </div>
  );
}

/* ---------- Walking whales ---------- */
const WHALES: Array<{ name: string; bn: string; ma: number; leg: number; hind: number; nose: number; fluke: number; body: number; en: string; noteBn: string }> = [
  { name: 'Pakicetus', bn: 'পাকিসেটাস', ma: 50, leg: 62, hind: 64, nose: 0, fluke: 0, body: 88, en: 'A wolf-sized animal on four slim legs. Its ear bone already looks like a whale\'s.', noteBn: 'নেকড়ের মাপের চার পেয়ে প্রাণী। কানের হাড় এর মধ্যেই তিমির মতো।' },
  { name: 'Ambulocetus', bn: 'অ্যাম্বুলোসেটাস', ma: 48, leg: 40, hind: 48, nose: 0.12, fluke: 0.1, body: 108, en: 'Short legs and big feet. It could walk a little and swim well.', noteBn: 'ছোট পা, বড় পাতা। একটু হাঁটতে আর ভালো সাঁতরাতে পারত।' },
  { name: 'Rodhocetus', bn: 'রোডোসেটাস', ma: 47, leg: 28, hind: 32, nose: 0.35, fluke: 0.25, body: 116, en: 'The nostrils have moved back. The ankle bones match those of early hippo relatives.', noteBn: 'নাকের ফুটো পেছনে সরেছে। গোড়ালির হাড় জলহস্তীর আদি আত্মীয়দের মতো।' },
  { name: 'Dorudon', bn: 'ডোরুডন', ma: 38, leg: 22, hind: 7, nose: 0.65, fluke: 0.85, body: 132, en: 'A full-time swimmer with a tail fluke. The hind legs are tiny and useless for walking.', noteBn: 'পুরোপুরি সাঁতারু, লেজে পাখনা। পেছনের পা এত ছোট যে হাঁটা যায় না।' },
  { name: 'Modern whale', bn: 'আজকের তিমি', ma: 0, leg: 24, hind: 0, nose: 1, fluke: 1, body: 142, en: 'A blowhole on top of the head. Small hip bones are still there inside the body.', noteBn: 'মাথার ওপরে শ্বাসছিদ্র। শরীরের ভেতরে ছোট কোমরের হাড় এখনো আছে।' },
];

export function WhaleDiagram({ isBn }: DiagramProps) {
  const [i, setI] = useState(0);
  const w = WHALES[i];
  const T = { transition: 'all 900ms ease-in-out' };
  return (
    <Figure
      title={isBn ? 'ডাঙা থেকে সাগরে' : 'From land to sea'}
      controls={<StepSlider label={isBn ? 'ধাপ' : 'Stage'} value={i} max={4} onChange={setI} />}
      note={isBn ? `${w.bn}${w.ma ? `, প্রায় ${num(w.ma / 10, true)} কোটি বছর আগে` : ''}। ${w.noteBn} (পাশাপাশি আত্মীয়, সরাসরি বাবা-ছেলে নয়।)` : `${w.name}${w.ma ? `, about ${w.ma} million years ago` : ''}. ${w.en} (Think of these as cousins near the main line, drawn very simply.)`}
    >
      <svg viewBox="0 0 620 230" className="w-full" role="img" aria-label={isBn ? w.bn : w.name}>
        <rect y="186" width="620" height="44" fill="#d9c58f" />
        <rect width="620" height="230" fill="#4e9bc4" style={{ ...T, opacity: i * 0.13, transform: `translateY(${150 - i * 38}px)` }} />
        <g fill="#6b7a80">
          <path d="M370 76Q470 90 566 99L566 108Q470 134 370 148Z" />
          <g style={{ ...T, transform: `translate(562px,102px) scale(${w.fluke})` }}>
            <path d="M0 0Q22-40 46-36Q30-10 34 2Q30 14 46 40Q20 42 0 6Z" />
          </g>
          {[250, 278].map((x) => <rect key={x} x={x} y="130" width="15" rx="7" height={w.leg} fill={x === 250 ? '#56646a' : undefined} style={T} />)}
          {[404, 430].map((x) => <rect key={x} x={x} y="128" width="15" rx="7" height={w.hind} fill={x === 430 ? '#56646a' : undefined} style={{ ...T, opacity: w.hind ? 1 : 0 }} />)}
          <ellipse cx="345" cy="112" rx={w.body} ry="38" style={T} />
          <path d="M350 74Q250 66 190 82Q140 94 98 111Q92 124 110 127Q200 146 350 150Z" />
          <path d="M100 119Q150 124 192 121" fill="none" stroke="#3b464a" strokeWidth="2" />
        </g>
        <circle cx="196" cy="106" r="4.5" fill="#1b1d1a" />
        <circle cx={104 + w.nose * 108} cy={105 - w.nose * 21} r="6" fill="#e11d48" stroke="#fff" strokeWidth="1.5" style={T} />
        <text x="104" y="62" fontSize="14" fill={INK}>{isBn ? 'লাল বিন্দু: নাকের ফুটো' : 'Red dot: nostrils'}</text>
      </svg>
    </Figure>
  );
}

/* ---------- Mass extinctions (species loss as tabulated by Barnosky et al. 2011) ---------- */
const DIED: Array<[number, number, string, string, string, string]> = [
  [443, 86, 'End Ordovician', 'Ice sheets grew, sea level fell, then it all reversed.', 'অর্ডোভিসিয়ানের শেষ', 'বরফ বাড়ল, সাগর নামল, তারপর উল্টোটা হলো।'],
  [359, 75, 'Late Devonian', 'Losses came in pulses over a long time. Low oxygen in the sea is a leading suspect.', 'ডেভোনিয়ানের শেষ ভাগ', 'দীর্ঘ সময় ধরে ধাপে ধাপে ক্ষতি। বড় সন্দেহ সাগরে অক্সিজেনের অভাব।'],
  [251, 96, 'End Permian', 'Huge eruptions in Siberia heated and poisoned the oceans. It was the worst of all.', 'পার্মিয়ানের শেষ', 'সাইবেরিয়ার বিশাল অগ্ন্যুৎপাতে সাগর গরম ও বিষাক্ত হয়। সবচেয়ে ভয়াবহ এটাই।'],
  [200, 80, 'End Triassic', 'More eruptions, as the Atlantic began to open.', 'ট্রায়াসিকের শেষ', 'আবার অগ্ন্যুৎপাত, আটলান্টিক তখন খুলতে শুরু করেছে।'],
  [65, 76, 'End Cretaceous', 'An asteroid hit Mexico. Only the bird branch of dinosaurs made it.', 'ক্রিটেশাসের শেষ', 'মেক্সিকোতে গ্রহাণুর আঘাত। ডাইনোসরের শুধু পাখি শাখাটা টেকে।'],
];

export function ExtinctionsDiagram({ isBn }: DiagramProps) {
  const [i, setI] = useState(2);
  return (
    <Figure
      title={isBn ? 'কত শতাংশ প্রজাতি হারিয়েছিল?' : 'What share of species was lost?'}
      note={`${isBn ? DIED[i][5] : DIED[i][3]} ${isBn ? `আনুমানিক ক্ষতি ${num(DIED[i][1], true)} শতাংশ। নতুন গবেষণায় কোনো কোনো সংখ্যা এর চেয়ে কম।` : `Estimated loss: ${DIED[i][1]} percent. Some newer studies give lower figures.`}`}
    >
      <div className="space-y-2">
        {DIED.map((x, k) => (
          <button
            key={x[0]}
            type="button"
            onClick={() => setI(k)}
            aria-pressed={k === i}
            className="block w-full rounded-[8px] px-2 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            style={{ backgroundColor: k === i ? 'var(--accent-soft)' : 'transparent' }}
          >
            <span className="flex justify-between gap-3 text-[13px] text-[var(--ink-primary)]">
              <span className="min-w-0">{isBn ? x[4] : x[2]}</span>
              <span className="shrink-0">{num(x[1], isBn)}%</span>
            </span>
            <span className="mt-1 block h-3 rounded-full bg-[var(--bg-deep)]">
              <span className="block h-3 rounded-full" style={{ width: `${x[1]}%`, backgroundColor: k === i ? AMB : ACC, transition: 'background-color 300ms' }} />
            </span>
          </button>
        ))}
      </div>
    </Figure>
  );
}

/* ---------- Half an eye ---------- */
const EYES: Array<[string, string, number]> = [
  ['A flat patch of light-sensitive cells. It tells day from night, and it notices a passing shadow. Some jellyfish and worms manage with little more.', 'আলো বোঝে এমন কোষের চ্যাপ্টা একটা স্তর। দিন-রাত বোঝে, ছায়া পড়লে টের পায়। কিছু জেলিফিশ ও কৃমির এতেই চলে।', 22],
  ['The patch sinks into a cup. Now one side is shaded, so the animal can tell where light comes from. Flatworms have this.', 'স্তরটা দেবে বাটির মতো হয়েছে। এক পাশে ছায়া পড়ে, তাই আলো কোন দিক থেকে আসছে বোঝা যায়। চ্যাপ্টা কৃমির এমন চোখ আছে।', 14],
  ['The opening narrows to a pinhole. A dim but real picture forms. The nautilus sees this way today.', 'মুখটা ছোট হয়ে সুচের ফুটো। আবছা হলেও ছবি তৈরি হয়। নটিলাস আজও এভাবে দেখে।', 8],
  ['Clear jelly fills the cup and protects it, and starts to bend light. Some sea snails have a simple version.', 'স্বচ্ছ জেলি ভেতরটা ভরে দেয়, রক্ষা করে, আলোও একটু বাঁকায়। কিছু সামুদ্রিক শামুকের এমন চোখ আছে।', 4],
  ['A lens focuses the light, and an iris controls how much gets in. Octopuses and people both ended up here, by separate routes.', 'লেন্স আলোকে এক জায়গায় আনে, আইরিস আলোর পরিমাণ ঠিক করে। অক্টোপাস আর মানুষ আলাদা পথে এখানে পৌঁছেছে।', 0],
];

export function EyeDiagram({ isBn }: DiagramProps) {
  const [i, setI] = useState(0);
  const dip = [4, 62, 86, 92, 96][i];
  const gap = [70, 58, 9, 16, 24][i];
  return (
    <Figure
      title={isBn ? 'অর্ধেক চোখেরও কাজ আছে' : 'Every step is already useful'}
      controls={<StepSlider label={isBn ? 'ধাপ' : 'Step'} value={i} max={4} onChange={setI} />}
      note={isBn ? EYES[i][1] : EYES[i][0]}
    >
      <svg viewBox="0 0 620 230" className="w-full" role="img" aria-label={isBn ? EYES[i][1] : EYES[i][0]}>
        <defs>
          <clipPath id="eye-screen"><rect x="410" y="35" width="190" height="150" rx="12" /></clipPath>
          <filter id={`eye-blur-${i}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={EYES[i][2]} /></filter>
        </defs>
        {/* The skin runs top to bottom at x=150; light arrives from the left. */}
        <path
          d={`M150 10V${115 - gap}C${150 + dip * 0.5} ${115 - 95},${150 + dip * 1.7} ${115 - 60},${150 + dip * 1.7} 115C${150 + dip * 1.7} ${115 + 60},${150 + dip * 0.5} ${115 + 95},150 ${115 + gap}V220`}
          fill="none" stroke="#b78e6d" strokeWidth="16" strokeLinejoin="round" style={{ transition: 'd 700ms' }}
        />
        <path
          d={`M${156 + dip * 1.0} 62Q${148 + dip * 1.85} 115 ${156 + dip * 1.0} 168`}
          fill="none" stroke={ACC} strokeWidth="8" strokeLinecap="round" style={{ transition: 'd 700ms' }}
        />
        {i >= 3 && <ellipse cx="225" cy="115" rx="62" ry="52" fill="#a9d2e4" opacity="0.45" />}
        {i === 4 && <ellipse cx="172" cy="115" rx="13" ry="28" fill="#dff1f8" stroke="#4e9bc4" strokeWidth="2" />}
        {[-1, 0, 1].map((k) => (
          <path
            key={k}
            className="diagram-dash"
            d={i >= 2 ? `M20 ${115 + k * 34}L160 ${115 + k * 5}L${150 + dip * 1.35} ${115 - k * (i === 4 ? 2 : 30)}` : `M20 ${115 + k * 34}H${142 + dip * (1.2 - Math.abs(k) * 0.3)}`}
            fill="none" stroke={AMB} strokeWidth="3"
          />
        ))}
        <text x="505" y="24" textAnchor="middle" fontSize="14" fill={MUTED}>{isBn ? 'প্রাণীটা যা দেখে' : 'What the animal sees'}</text>
        <g clipPath="url(#eye-screen)">
          <rect x="410" y="35" width="190" height="150" fill="#bfe0ec" />
          <g filter={i < 4 ? `url(#eye-blur-${i})` : undefined}>
            <path d="M455 110Q500 65 555 108Q500 155 455 110Z" fill="#33505c" />
            <path d="M552 108L590 78V140Z" fill="#33505c" />
            <circle cx="480" cy="102" r="6" fill="#fff" />
          </g>
        </g>
      </svg>
    </Figure>
  );
}

/* ---------- What holds a theory up ---------- */
const PROPS: Array<[string, string, string, string]> = [
  ['Fossils', 'Predicted: a fish with a wrist, in rock 375 million years old. Found: Tiktaalik, in 2004.', 'জীবাশ্ম', 'অনুমান ছিল: ৩৭.৫ কোটি বছরের পাথরে কবজিওয়ালা মাছ মিলবে। ২০০৪ সালে মিলল টিকটালিক।'],
  ['DNA', 'Predicted: we have one chromosome pair fewer than other great apes, so two must have joined. Found: the join, in human chromosome 2, in 1991.', 'ডিএনএ', 'অনুমান ছিল: অন্য বড় এপদের চেয়ে আমাদের এক জোড়া ক্রোমোজোম কম, তাই দুটো জোড়া লেগেছে। ১৯৯১ সালে মানুষের ২ নম্বর ক্রোমোজোমে জোড়াটা পাওয়া গেল।'],
  ['Geography', 'Predicted: remote islands hold only what can cross the sea. Found: Hawaii had no native frogs, but plenty of unique birds and insects.', 'ভূগোল', 'অনুমান ছিল: দূরের দ্বীপে শুধু তারাই থাকবে, যারা সাগর পেরোতে পারে। হাওয়াইয়ে স্থানীয় ব্যাঙ ছিল না, ছিল নিজস্ব অনেক পাখি ও পোকা।'],
  ['Experiments', 'Predicted: bacteria kept apart in flasks will change. Found: all twelve of Lenski\'s populations did, starting in 1988.', 'পরীক্ষা', 'অনুমান ছিল: আলাদা ফ্লাস্কে রাখা ব্যাকটেরিয়া বদলাবে। ১৯৮৮ থেকে লেনস্কির বারোটি দলই বদলেছে।'],
];

export function SupportsDiagram({ isBn }: DiagramProps) {
  const [seen, setSeen] = useState<number[]>([]);
  const last = seen[seen.length - 1];
  const tilt = [9, 6, 3, 1.5, 0][seen.length];
  return (
    <Figure
      title={isBn ? 'চারটা খুঁটি বসাও' : 'Put the four supports in place'}
      controls={PROPS.map((p, k) => (
        <Btn key={p[0]} pressed={seen.includes(k)} onClick={() => setSeen((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))}>
          {isBn ? p[2] : p[0]}
        </Btn>
      ))}
      note={last === undefined ? (isBn ? 'একটা একটা করে চাপো। প্রতিটাই একটা অনুমান, যা ভুল প্রমাণিত হতে পারত।' : 'Tap them one at a time. Each was a prediction that could have failed.') : isBn ? PROPS[last][3] : PROPS[last][1]}
    >
      <svg viewBox="0 0 620 220" className="w-full" role="img" aria-label={isBn ? 'তত্ত্বের খুঁটি' : 'Supports under a theory'}>
        <line x1="20" x2="600" y1="205" y2="205" stroke={INK} strokeWidth="3" />
        {PROPS.map((p, k) => (
          <g key={p[0]} style={{ transform: `translateY(${seen.includes(k) ? 0 : 14}px)`, transition: 'all 600ms' }}>
            <rect x={65 + k * 130} y="98" width="100" height="106" rx="6" fill={ACC} opacity={seen.includes(k) ? 1 : 0.18} />
            <text x={115 + k * 130} y="156" textAnchor="middle" fontSize="15" fill={seen.includes(k) ? 'var(--on-accent)' : INK}>{isBn ? p[2] : p[0]}</text>
          </g>
        ))}
        <g style={{ transform: `rotate(${tilt}deg)`, transformOrigin: '310px 80px', transition: 'transform 700ms' }}>
          <rect x="40" y="42" width="540" height="50" rx="8" fill={AMB} />
          <text x="310" y="74" textAnchor="middle" fontSize="19" fill="#fff">
            {seen.length === 4 ? (isBn ? 'বৈজ্ঞানিক তত্ত্ব' : 'Scientific theory') : isBn ? 'একটা ধারণা' : 'An idea'}
          </text>
        </g>
      </svg>
    </Figure>
  );
}
