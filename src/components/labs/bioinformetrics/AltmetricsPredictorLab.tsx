import { useEffect, useMemo, useRef, useState } from 'react';

const FIELD_BASELINES = {
  genomics: { label: 'Genomics & AI-Bio (Avg: 24)', expected5Yr: 24 },
  clinical: { label: 'Clinical Trials (Avg: 19)', expected5Yr: 19 },
  taxonomy: { label: 'Taxonomy / Zoology (Avg: 6)', expected5Yr: 6 },
} as const;

export function AltmetricsPredictorLab() {
  const [openAccess, setOpenAccess] = useState(true);
  const [preprint, setPreprint] = useState(true);
  const [openCodeData, setOpenCodeData] = useState(true);
  const [policyMentions, setPolicyMentions] = useState(2);
  const [socialAttention, setSocialAttention] = useState(45);
  const [fieldKey, setFieldKey] = useState<keyof typeof FIELD_BASELINES>('genomics');

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const forecast = useMemo(() => {
    const base = FIELD_BASELINES[fieldKey].expected5Yr;
    const years = [0, 1, 2, 3, 4, 5];

    const oaBoost = openAccess ? 1.24 : 1.0;
    const preBoost = preprint ? 1.18 : 1.0;
    const codeBoost = openCodeData ? 1.28 : 1.0;
    const policyBoost = 1 + policyMentions * 0.08;
    const socialEarlyBoost = 1 + Math.min(0.4, socialAttention / 250);

    const traditionalCurve = years.map((y) => (y === 0 ? 0 : Math.round(base * 0.72 * Math.pow(y / 5, 1.35))));

    const predictedCurve = years.map((y) => {
      if (y === 0) return preprint ? Math.round(socialEarlyBoost * 2) : 0;
      const shape = preprint ? Math.pow(y / 5, 1.05) : Math.pow(y / 5, 1.35);
      return Math.round(base * oaBoost * preBoost * codeBoost * policyBoost * socialEarlyBoost * shape);
    });

    const yr5Pred = predictedCurve[5];
    const fwci = yr5Pred / base;

    let patternNote = 'Balanced scientific & societal reach across channels.';
    if (socialAttention > 75 && !openCodeData && policyMentions === 0) {
      patternNote =
        'Warning: High media buzz without open code/data or policy adoption often exhibits "Hype Decay".';
    } else if (openCodeData && policyMentions >= 3) {
      patternNote =
        'Strong Open Science + Policy Footprint: Reproducibility drives durable long-term citations.';
    }

    return { years, traditionalCurve, predictedCurve, yr5Pred, fwci, patternNote };
  }, [openAccess, preprint, openCodeData, policyMentions, socialAttention, fieldKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = 220;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, width, height);

    const padL = 44;
    const padR = 16;
    const padT = 24;
    const padB = 30;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const maxVal = Math.max(30, ...forecast.predictedCurve, ...forecast.traditionalCurve) * 1.15;
    const mapX = (idx: number) => padL + (idx / 5) * plotW;
    const mapY = (v: number) => padT + plotH - (v / maxVal) * plotH;

    ctx.strokeStyle = isDark ? 'rgba(168,164,156,0.16)' : 'rgba(120,117,110,0.16)';
    ctx.strokeRect(padL, padT, plotW, plotH);

    ctx.beginPath();
    ctx.setLineDash([5, 4]);
    forecast.traditionalCurve.forEach((v, i) => {
      const x = mapX(i);
      const y = mapY(v);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isDark ? '#a8a49c' : '#78756e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    forecast.predictedCurve.forEach((v, i) => {
      const x = mapX(i);
      const y = mapY(v);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isDark ? '#4cc38a' : '#1b6b56';
    ctx.lineWidth = 3;
    ctx.stroke();

    forecast.years.forEach((yr, i) => {
      const x = mapX(i);
      const y = mapY(forecast.predictedCurve[i]);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#fbbf24' : '#b45309';
      ctx.fill();

      ctx.fillStyle = isDark ? '#a8a49c' : '#57554e';
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`Y${yr}`, x - 6, height - 10);
    });

    ctx.fillStyle = isDark ? '#4cc38a' : '#1b6b56';
    ctx.font = '11px IBM Plex Sans, sans-serif';
    ctx.fillText(', Predicted 5-Yr Trajectory', padL, 14);
    ctx.fillStyle = isDark ? '#a8a49c' : '#78756e';
    ctx.fillText('-- Closed-Access Baseline', padL + 170, 14);
  }, [forecast]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(FIELD_BASELINES) as Array<keyof typeof FIELD_BASELINES>).map((fk) => (
          <button
            key={fk}
            type="button"
            onClick={() => setFieldKey(fk)}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${fieldKey === fk
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
              }`}
          >
            {FIELD_BASELINES[fk].label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="surface-raised flex flex-wrap gap-2 rounded-[12px] p-3">
          {[
            { label: 'Open access', val: openAccess, set: setOpenAccess },
            { label: 'Preprint (bioRxiv)', val: preprint, set: setPreprint },
            { label: 'Open code/data', val: openCodeData, set: setOpenCodeData },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => item.set(!item.val)}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${item.val
                ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'surface-card text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
            >
              {item.label}: {item.val ? 'On' : 'Off'}
            </button>
          ))}
        </div>

        <div className="surface-raised grid grid-cols-2 gap-3 rounded-[12px] p-3">
          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Policy / clinical mentions</span>
              <span className="tabular-nums text-[var(--ink-primary)]">{policyMentions}</span>
            </div>
            <input type="range" min={0} max={6} value={policyMentions} onChange={(e) => setPolicyMentions(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Early news / social buzz</span>
              <span className="tabular-nums text-[var(--ink-primary)]">{socialAttention}</span>
            </div>
            <input type="range" min={0} max={100} value={socialAttention} onChange={(e) => setSocialAttention(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
          </div>
        </div>
      </div>

      <div className="surface-card rounded-[12px] p-3">
        <canvas ref={canvasRef} className="block h-[220px] w-full" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 text-xs">
          <div className="font-medium text-[var(--accent)] tabular-nums">
            Projected 5-year citations: {forecast.yr5Pred} · FWCI = {forecast.fwci.toFixed(2)}
          </div>
          <div className="mt-1 text-[var(--ink-secondary)]">
            (FWCI &gt; 1.00 outperforms the world field average for this discipline)
          </div>
        </div>
        <div className="rounded-[12px] border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-[var(--ink-secondary)]">
          <span className="font-medium text-[var(--semantic-warn)]">Altmetrics signal:</span>{' '}
          {forecast.patternNote}
        </div>
      </div>
    </div>
  );
}
