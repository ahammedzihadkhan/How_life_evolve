import { useEffect, useMemo, useRef, useState } from 'react';

const YEARS = [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];

type TopicKey = 'crispr' | 'mrna' | 'alphafold' | 'microarray';

const TOPIC_STREAMS: Record<TopicKey, { label: string; counts: number[]; desc: string }> = {
  crispr: {
    label: 'CRISPR-Cas9',
    counts: [12, 48, 130, 310, 520, 740, 890, 960, 1020, 980, 910, 870, 820, 790],
    desc: 'Rapidly surged 2013–2018 before stabilizing into mainstream adoption.',
  },
  mrna: {
    label: 'mRNA Vaccine',
    counts: [18, 22, 25, 29, 34, 41, 48, 56, 390, 880, 940, 620, 410, 320],
    desc: 'Sharp pandemic-driven burst spanning 2020–2022.',
  },
  alphafold: {
    label: 'Protein AI / AlphaFold',
    counts: [5, 6, 8, 9, 12, 16, 24, 45, 78, 290, 540, 810, 1050, 1290],
    desc: 'Active Research Front — accelerating from 2021 right through the present.',
  },
  microarray: {
    label: 'DNA Microarray (Legacy)',
    counts: [850, 780, 690, 590, 480, 390, 310, 250, 190, 150, 120, 95, 80, 70],
    desc: 'Fading legacy technology replaced by RNA-Seq.',
  },
};

export function BurstDetectionLab() {
  const [topicKey, setTopicKey] = useState<TopicKey>('alphafold');
  const [burstRatio, setBurstRatio] = useState(2.2);
  const [gammaCost, setGammaCost] = useState(1.2);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stream = TOPIC_STREAMS[topicKey];

  const burstResult = useMemo(() => {
    const data = stream.counts;
    const mean = data.reduce((a, b) => a + b, 0) / data.length;
    const p0 = mean;
    const p1 = mean * burstRatio;

    const n = data.length;
    const V0 = Array(n).fill(0);
    const V1 = Array(n).fill(0);
    const B0 = Array(n).fill(0);
    const B1 = Array(n).fill(0);

    const logPois = (x: number, lam: number) => x * Math.log(Math.max(0.1, lam)) - lam;
    const penalty = gammaCost * Math.log(n);

    V0[0] = logPois(data[0], p0);
    V1[0] = logPois(data[0], p1) - penalty;

    for (let t = 1; t < n; t++) {
      const from0to0 = V0[t - 1];
      const from1to0 = V1[t - 1];
      if (from0to0 >= from1to0) {
        V0[t] = from0to0 + logPois(data[t], p0);
        B0[t] = 0;
      } else {
        V0[t] = from1to0 + logPois(data[t], p0);
        B0[t] = 1;
      }

      const from0to1 = V0[t - 1] - penalty;
      const from1to1 = V1[t - 1];
      if (from0to1 >= from1to1) {
        V1[t] = from0to1 + logPois(data[t], p1);
        B1[t] = 0;
      } else {
        V1[t] = from1to1 + logPois(data[t], p1);
        B1[t] = 1;
      }
    }

    const states = Array(n).fill(0);
    states[n - 1] = V1[n - 1] > V0[n - 1] ? 1 : 0;
    for (let t = n - 1; t > 0; t--) {
      states[t - 1] = states[t] === 1 ? B1[t] : B0[t];
    }

    const intervals: { start: number; end: number; weight: number }[] = [];
    let curStart = -1;
    let curW = 0;
    for (let t = 0; t < n; t++) {
      if (states[t] === 1) {
        if (curStart === -1) curStart = t;
        curW += Math.max(0, (data[t] - p0) / mean);
      } else if (curStart !== -1) {
        intervals.push({ start: YEARS[curStart], end: YEARS[t - 1], weight: curW });
        curStart = -1;
        curW = 0;
      }
    }
    if (curStart !== -1) {
      intervals.push({ start: YEARS[curStart], end: YEARS[n - 1], weight: curW });
    }

    return { states, intervals, p0, p1 };
  }, [stream, burstRatio, gammaCost]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = 225;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, width, height);

    const padL = 44;
    const padR = 16;
    const padT = 22;
    const padB = 30;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const maxVal = Math.max(...stream.counts, 100) * 1.1;

    const barW = (plotW / YEARS.length) * 0.68;
    const stepX = plotW / YEARS.length;

    const baseY = padT + plotH - (burstResult.p0 / maxVal) * plotH;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = isDark ? '#a8a49c' : '#78756e';
    ctx.beginPath();
    ctx.moveTo(padL, baseY);
    ctx.lineTo(padL + plotW, baseY);
    ctx.stroke();
    ctx.setLineDash([]);

    YEARS.forEach((yr, idx) => {
      const val = stream.counts[idx];
      const isBurst = burstResult.states[idx] === 1;
      const x = padL + idx * stepX + (stepX - barW) / 2;
      const h = (val / maxVal) * plotH;
      const y = padT + plotH - h;

      ctx.fillStyle = isBurst ? (isDark ? '#fbbf24' : '#d97706') : isDark ? '#4cc38a' : '#1b6b56';
      ctx.fillRect(x, y, barW, h);

      if (idx % 2 === 0) {
        ctx.fillStyle = isDark ? '#a8a49c' : '#57554e';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText(String(yr).slice(2), x, height - 10);
      }
    });

    ctx.fillStyle = isDark ? '#fbbf24' : '#b45309';
    ctx.font = '11px IBM Plex Sans, sans-serif';
    ctx.fillText('■ Detected Burst State', padL, 14);
    ctx.fillStyle = isDark ? '#4cc38a' : '#1b6b56';
    ctx.fillText('■ Baseline Rate', padL + 150, 14);
  }, [stream, burstResult]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(TOPIC_STREAMS) as Array<keyof typeof TOPIC_STREAMS>).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTopicKey(k)}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${topicKey === k
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
              }`}
          >
            {TOPIC_STREAMS[k].label}
          </button>
        ))}
      </div>

      <div className="surface-raised grid gap-3 rounded-[12px] p-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Kleinberg burst ratio (s)</span>
            <span className="text-[var(--semantic-warn)] tabular-nums">{burstRatio.toFixed(1)}× mean</span>
          </div>
          <input type="range" min={1.4} max={3.5} step={0.1} value={burstRatio} onChange={(e) => setBurstRatio(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Transition cost (penalty γ)</span>
            <span className="text-[var(--accent)] tabular-nums">γ = {gammaCost.toFixed(1)}</span>
          </div>
          <input type="range" min={0.4} max={3.5} step={0.1} value={gammaCost} onChange={(e) => setGammaCost(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
      </div>

      <div className="surface-card rounded-[12px] p-3">
        <canvas ref={canvasRef} className="block h-[225px] w-full" />
      </div>

      <div className="rounded-[12px] border border-amber-500/30 bg-amber-500/10 p-4 text-xs">
        <div className="mb-1 font-medium text-[var(--semantic-warn)]">
          {stream.label}: <span className="text-[var(--ink-primary)]">{stream.desc}</span>
        </div>
        {burstResult.intervals.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {burstResult.intervals.map((iv, i) => (
              <span
                key={i}
                className="surface-card rounded-[8px] border-amber-500/40 px-2.5 py-1 font-code font-medium text-[var(--semantic-warn)] tabular-nums"
              >
                Burst {iv.start}–{iv.end} (weight: {iv.weight.toFixed(1)})
              </span>
            ))}
          </div>
        ) : (
          <span className="text-[var(--ink-secondary)]">
            No burst triggered at current s &amp; γ — lower the burst ratio or transition penalty.
          </span>
        )}
      </div>
    </div>
  );
}
