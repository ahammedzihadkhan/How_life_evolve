import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, ShieldCheck, StepForward } from 'lucide-react';
import { useInViewport } from '../../../hooks/useInViewport';

type DamageKind = 'deamination' | 'tautomer' | 'uv_dimer' | 'slippage';

interface DamageSpec {
  id: DamageKind;
  label: string;
  chemEvent: string;
  templateTop: string[];
  templateBot: string[];
  hitIndex: number;
  lesionLeft: string;
  lesionRight: string;
  daughterWild: string;
  daughterMut: string;
  repairLabel: string;
  repairPathway: string;
  unrepairedOutcome: string;
}

const DAMAGES: DamageSpec[] = [
  {
    id: 'deamination',
    label: 'Cytosine Deamination (C → U)',
    chemEvent:
      'Warm 37 °C water breaks off Cytosine’s -NH₂ tag, turning C into fake Uracil (U) opposite G.',
    templateTop: ['A', 'T', 'G', 'C', 'A', 'T'],
    templateBot: ['T', 'A', 'C', 'G', 'T', 'A'],
    hitIndex: 2,
    lesionLeft: 'U',
    lesionRight: 'G',
    daughterWild: 'G : C',
    daughterMut: 'U : A → T : A',
    repairLabel: 'UDG / BER',
    repairPathway: 'BER (Uracil-DNA Glycosylase ejects fake U -> Pol beta restores C:G)',
    unrepairedOutcome: '50% of daughter cells lock in permanent G:C → A:T Transition after S-phase.',
  },
  {
    id: 'tautomer',
    label: 'Rare Enol Tautomer Slip',
    chemEvent:
      'A quantum proton shift lets incoming Guanine temporarily masquerade and mispair opposite T.',
    templateTop: ['A', 'C', 'T', 'G', 'C', 'A'],
    templateBot: ['T', 'G', 'A', 'C', 'G', 'T'],
    hitIndex: 2,
    lesionLeft: 'G',
    lesionRight: 'T',
    daughterWild: 'T : A',
    daughterMut: 'G : C',
    repairLabel: '3′→5′ Exo / MMR',
    repairPathway: 'Pol 3′→5′ backspace + MutS/MutL MMR clears 99.9% of nascent mispairs.',
    unrepairedOutcome: 'Escapes into one daughter duplex as an A:T → G:C Transition.',
  },
  {
    id: 'uv_dimer',
    label: 'UV Cyclobutane T=T Dimer',
    chemEvent:
      'UV photons weld two neighbor Thymines into a stiff cyclobutane ring that physically kinks the helix.',
    templateTop: ['G', 'A', 'A', 'A', 'C', 'G'],
    templateBot: ['C', 'T', 'T', 'T', 'G', 'C'],
    hitIndex: 2,
    lesionLeft: 'T=T',
    lesionRight: 'A-A',
    daughterWild: 'T-T : A-A',
    daughterMut: 'C=C : G-G',
    repairLabel: 'XPC / NER',
    repairPathway: 'NER (XPC/UvrABC excises ~28-nt oligo around kinked T=T and re-patches cleanly)',
    unrepairedOutcome: 'Stalls replicative Polymerase or forces sloppy translesion synthesis mutations.',
  },
  {
    id: 'slippage',
    label: 'Repeat Slippage Indel (CA)n',
    chemEvent:
      'Polymerase loses its place on repetitive CACACA motifs, bulging an unpaired 2-bp loop outward.',
    templateTop: ['G', 'T', 'G', 'T', 'G', 'A'],
    templateBot: ['C', 'A', 'C', 'A', 'C', 'T'],
    hitIndex: 2,
    lesionLeft: '+CA',
    lesionRight: 'bulge',
    daughterWild: '(CA)₄ / (GT)₄',
    daughterMut: '(CA)₅ (+2bp)',
    repairLabel: 'MMR IDL',
    repairPathway: 'MMR Insertion-Deletion Loop (IDL) excinuclease trims the slipped bulge.',
    unrepairedOutcome: 'Expands repeat array (+2 bp) or causes a catastrophic coding frameshift.',
  },
];

const STAGES = [
  { label: '0 · Damage Hit', targetPhase: 0.7 },
  { label: '1 · Repair Patrol', targetPhase: 1.55 },
  { label: '2 · Helicase Fork', targetPhase: 2.85 },
  { label: '3 · Daughter Split', targetPhase: 3.9 },
];

export function MutationRepairLab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [selected, setSelected] = useState<DamageKind>('deamination');
  const [proofreadingOn, setProofreadingOn] = useState(true);
  const [excisionMmrOn, setExcisionMmrOn] = useState(true);
  const [phase, setPhase] = useState(0.7);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1>(1);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spec = DAMAGES.find((d) => d.id === selected) ?? DAMAGES[0];

  const effectiveRate = useMemo(() => {
    const raw =
      spec.id === 'deamination'
        ? 1e-7
        : spec.id === 'uv_dimer'
          ? 1e-4
          : spec.id === 'slippage'
            ? 1e-4
            : 1e-5;
    const afterProof = proofreadingOn && spec.id === 'tautomer' ? raw * 1e-2 : raw;
    const afterMmr = excisionMmrOn ? afterProof * 1e-3 : afterProof;
    return afterMmr;
  }, [spec.id, proofreadingOn, excisionMmrOn]);

  const lesionRescued =
    (spec.id === 'tautomer' && (proofreadingOn || excisionMmrOn)) ||
    (spec.id !== 'tautomer' && excisionMmrOn);

  // Continuous 60fps phase playback loop in browser only (SSR-safe)
  useEffect(() => {
    if (!isPlaying || !isInView) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPhase((prev) => {
        const next = prev + dt * 0.72 * speed;
        return next >= 4.55 ? 0 : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, isInView, speed]);

  const clampedPhase = Math.min(4, phase);
  const activeStage =
    clampedPhase < 1.0 ? 0 : clampedPhase < 2.1 ? 1 : clampedPhase < 3.4 ? 2 : 3;

  const liveNarration = useMemo(() => {
    if (clampedPhase < 1.0) {
      if (spec.id === 'deamination') {
        return 'Step 1 (Damage Hit): Thermal water knocks the -NH₂ group off Cytosine (slot 3), camouflaging it as Uracil (U).';
      }
      if (spec.id === 'tautomer') {
        return 'Step 1 (Mismatch Hit): A rare proton shift tricks Guanine (G) into crowding opposite Thymine (T), warping the helix.';
      }
      if (spec.id === 'uv_dimer') {
        return 'Step 1 (UV Strike): UV photons weld two adjacent Thymines (T=T), bowing and stiffening the double helix.';
      }
      return 'Step 1 (Repeat Slip): Inside (CA)n repeats, DNA Polymerase slips backward and extrudes an extra +CA hairpin loop.';
    }
    if (clampedPhase < 2.1) {
      if (lesionRescued) {
        return `Step 2 (Repair Success): ${spec.repairLabel} locks onto slot 3, strips out the broken geometry, and restores clean base pairing before division.`;
      }
      return 'Step 2 (Repair Disabled): With cellular scrubbers disabled, the lesion glides past unchecked toward S-phase replication.';
    }
    if (clampedPhase < 3.4) {
      return lesionRescued
        ? 'Step 3 (Helicase Unzip): Helicase parts the repaired duplex cleanly, both nascent daughter copies will inherit the wild-type code.'
        : 'Step 3 (Helicase Unzip): Helicase splits the damaged helix, the intact strand copies fine while the damaged strand tricks incoming bases.';
    }
    return lesionRescued
      ? `Step 4 (Result): Both Daughter 1 and Daughter 2 emerge wild-type (${spec.daughterWild}). Layered repair held error down to ${effectiveRate.toExponential(1)} /bp.`
      : `Step 4 (Permanent Bit Flip): Daughter 1 stays wild-type (${spec.daughterWild}), while Daughter 2 locks in the mutation (${spec.daughterMut}).`;
  }, [clampedPhase, spec, lesionRescued, effectiveRate]);

  // High-DPI 60fps Canvas Molecular Animation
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

    const inkPrimary = isDark ? '#efe9e0' : '#22261f';
    const inkMuted = isDark ? '#98948a' : '#5a5c53';
    const accent = isDark ? '#54b986' : '#2e5b44';
    const warn = isDark ? '#e0a63b' : '#9a5b07';
    const danger = isDark ? '#f06e6e' : '#b91c1c';
    const backboneStroke = isDark ? 'rgba(239,233,224,0.26)' : 'rgba(34,38,31,0.22)';

    const n = 6;
    const startX = Math.max(54, width * 0.09);
    const spanW = Math.min(width - startX - 140, 385);
    const slotSpacing = spanW / (n - 1);
    const baseTopY = 86;
    const baseBotY = 138;

    // Fork split progress (0 before t=2.1, sweeps across all 6 bases by t=3.85)
    const forkNorm = clampedPhase <= 2.1 ? 0 : Math.min(1, (clampedPhase - 2.1) / 1.75);
    const helicaseX = startX - 24 + forkNorm * (spanW + 46);

    // Damage fade-in (0->1 during t=0..0.7) & repair completion (0->1 during t=1.2..1.9)
    const hitAlpha = Math.min(1, clampedPhase / 0.65);
    const repairProg =
      !lesionRescued || clampedPhase < 1.15 ? 0 : Math.min(1, (clampedPhase - 1.15) / 0.72);
    const damageVisible = hitAlpha * (1 - repairProg);

    // Helper for per-base Y coordinates as Helicase separates strands into Daughter 1 (top) & Daughter 2 (bottom)
    const getYs = (idx: number) => {
      const bx = startX + idx * slotSpacing;
      const unzip = forkNorm <= 0 ? 0 : Math.max(0, Math.min(1, (helicaseX - bx + 18) / 48));
      const kink =
        spec.id === 'uv_dimer' && (idx === 2 || idx === 3) ? damageVisible * 12 : 0;
      const bulge =
        spec.id === 'slippage' && idx === 2 ? damageVisible * 14 : 0;
      const yTop = baseTopY - unzip * 42 - (spec.id === 'tautomer' && idx === 2 ? damageVisible * 8 : 0);
      const yBot = baseBotY + unzip * 42 + kink + bulge;
      return { bx, yTop, yBot, unzip };
    };

    // Draw top & bottom sugar-phosphate backbones
    ctx.lineWidth = 3;
    ctx.strokeStyle = backboneStroke;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const { bx, yTop } = getYs(i);
      if (i === 0) ctx.moveTo(bx - 22, yTop);
      else ctx.lineTo(bx, yTop);
    }
    ctx.lineTo(startX + (n - 1) * slotSpacing + 22, getYs(n - 1).yTop);
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const { bx, yBot } = getYs(i);
      if (i === 0) ctx.moveTo(bx - 22, yBot);
      else ctx.lineTo(bx, yBot);
    }
    ctx.lineTo(startX + (n - 1) * slotSpacing + 22, getYs(n - 1).yBot);
    ctx.stroke();

    // 5'/3' strand labels
    ctx.fillStyle = inkMuted;
    ctx.font = '10px Arial, sans-serif';
    ctx.fillText('5′', startX - 40, getYs(0).yTop + 4);
    ctx.fillText('3′', startX - 40, getYs(0).yBot + 4);

    // Draw each nucleotide pair
    for (let i = 0; i < n; i++) {
      const { bx, yTop, yBot, unzip } = getYs(i);
      const isHitSlot = i === spec.hitIndex || (spec.id === 'uv_dimer' && i === spec.hitIndex + 1);
      const hurtFrac = isHitSlot ? damageVisible : 0;

      let topBase = spec.templateTop[i];
      let botBase = spec.templateBot[i];

      if (i === spec.hitIndex && hurtFrac > 0.35) {
        if (spec.id === 'deamination') botBase = 'U';
        if (spec.id === 'tautomer') topBase = 'G';
      }

      // Hydrogen bond dashed line between template strands before unzipping
      if (unzip < 0.75) {
        ctx.save();
        ctx.globalAlpha = 1 - unzip;
        ctx.setLineDash(hurtFrac > 0.3 ? [2, 3] : [4, 3]);
        ctx.strokeStyle = hurtFrac > 0.3 ? danger : isDark ? 'rgba(76,195,138,0.45)' : 'rgba(15,118,110,0.4)';
        ctx.lineWidth = hurtFrac > 0.3 ? 1.8 : 1.3;
        ctx.beginPath();
        ctx.moveTo(bx, yTop + 13);
        ctx.lineTo(bx, yBot - 13);
        ctx.stroke();
        ctx.restore();
      }

      // Top strand base pill
      const topDamaged = spec.id === 'tautomer' && i === spec.hitIndex && hurtFrac > 0.35;
      ctx.beginPath();
      ctx.arc(bx, yTop, 13, 0, Math.PI * 2);
      ctx.fillStyle = topDamaged ? 'rgba(220,38,38,0.18)' : isDark ? '#1e2420' : '#f4f2ec';
      ctx.fill();
      ctx.lineWidth = topDamaged ? 1.8 : 1.2;
      ctx.strokeStyle = topDamaged ? danger : accent;
      ctx.stroke();
      ctx.fillStyle = topDamaged ? danger : inkPrimary;
      ctx.font = '600 12px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(topBase, bx, yTop + 0.5);

      // Bottom strand base pill
      const botDamaged =
        (spec.id === 'deamination' && i === spec.hitIndex && hurtFrac > 0.35) ||
        (spec.id === 'uv_dimer' && (i === 2 || i === 3) && hurtFrac > 0.35) ||
        (spec.id === 'slippage' && i === spec.hitIndex && hurtFrac > 0.35);
      ctx.beginPath();
      ctx.arc(bx, yBot, 13, 0, Math.PI * 2);
      ctx.fillStyle = botDamaged ? 'rgba(220,38,38,0.18)' : isDark ? '#1e2420' : '#f4f2ec';
      ctx.fill();
      ctx.lineWidth = botDamaged ? 1.8 : 1.2;
      ctx.strokeStyle = botDamaged ? danger : isDark ? '#818cf8' : '#0f766e';
      ctx.stroke();
      ctx.fillStyle = botDamaged ? danger : inkPrimary;
      ctx.fillText(botBase, bx, yBot + 0.5);

      // Nascent copied daughter bases appear cleanly once helicase unzips past this slot
      if (unzip > 0.55) {
        const synAlpha = Math.min(1, (unzip - 0.55) / 0.4);
        ctx.save();
        ctx.globalAlpha = synAlpha;
        // Daughter 1 new partner (below yTop)
        const d1Base = spec.templateBot[i];
        ctx.beginPath();
        ctx.arc(bx, yTop + 29, 10, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? 'rgba(76,195,138,0.2)' : 'rgba(15,118,110,0.14)';
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.font = '600 10px Arial, sans-serif';
        ctx.fillText(d1Base, bx, yTop + 29.5);

        // Daughter 2 new partner (above yBot)
        const mutHere = isHitSlot && !lesionRescued;
        const d2Base = mutHere
          ? spec.id === 'deamination'
            ? 'A'
            : spec.id === 'uv_dimer'
              ? 'G'
              : spec.id === 'slippage'
                ? '+G'
                : 'C'
          : spec.templateTop[i];
        ctx.beginPath();
        ctx.arc(bx, yBot - 29, 10, 0, Math.PI * 2);
        ctx.fillStyle = mutHere ? 'rgba(220,38,38,0.22)' : isDark ? 'rgba(76,195,138,0.2)' : 'rgba(15,118,110,0.14)';
        ctx.fill();
        ctx.strokeStyle = mutHere ? danger : accent;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = mutHere ? danger : accent;
        ctx.fillText(d2Base, bx, yBot - 28.5);
        ctx.restore();
      }
    }

    // Specific damage effects during Step 0-1
    const hitX = startX + spec.hitIndex * slotSpacing;
    if (spec.id === 'deamination' && clampedPhase < 2.0 && hitAlpha > 0.1) {
      const floatUp = Math.min(28, clampedPhase * 28);
      const aAlpha = Math.max(0, 1 - Math.max(0, clampedPhase - 0.8));
      if (aAlpha > 0.05) {
        ctx.save();
        ctx.globalAlpha = aAlpha;
        ctx.fillStyle = warn;
        ctx.font = '600 11px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('-NH₂ ejected', hitX + 16, baseBotY + 26 + floatUp * 0.45);
        ctx.restore();
      }
    }

    if (spec.id === 'uv_dimer' && damageVisible > 0.25) {
      const x1 = startX + 2 * slotSpacing;
      const x2 = startX + 3 * slotSpacing;
      const yKink = getYs(2).yBot;
      ctx.save();
      ctx.globalAlpha = damageVisible;
      ctx.strokeStyle = warn;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x1 + 10, yKink + 13);
      ctx.lineTo((x1 + x2) / 2, yKink + 23);
      ctx.lineTo(x2 - 10, yKink + 13);
      ctx.stroke();
      ctx.fillStyle = warn;
      ctx.font = '600 10px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('T=T kink', (x1 + x2) / 2, yKink + 36);
      ctx.restore();
    }

    if (spec.id === 'slippage' && damageVisible > 0.25) {
      const yB = getYs(2).yBot;
      ctx.save();
      ctx.globalAlpha = damageVisible;
      ctx.fillStyle = danger;
      ctx.font = '600 10px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+CA bulge loop', hitX, yB + 27);
      ctx.restore();
    }

    // Animated Repair Scanner Lens (t = 1.0 -> 2.1)
    if (clampedPhase >= 1.0 && clampedPhase <= 2.1) {
      const scanT = (clampedPhase - 1.0) / 1.1;
      const sweepX =
        spec.id === 'tautomer' && proofreadingOn
          ? startX + slotSpacing * (3.1 - scanT * 1.4) // Reverse 3'->5' backspace motion
          : startX + scanT * spanW;
      ctx.save();
      ctx.strokeStyle = lesionRescued ? accent : warn;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(sweepX - 24, 62, 48, 102);
      ctx.fillStyle = lesionRescued ? accent : warn;
      ctx.font = '600 10px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lesionRescued ? spec.repairLabel : 'No Repair', sweepX, 53);
      ctx.restore();
    }

    // Moving Helicase Wedge (t = 2.1 -> 3.9)
    if (clampedPhase >= 2.1) {
      ctx.save();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(helicaseX + 14, 112);
      ctx.lineTo(helicaseX - 8, 99);
      ctx.lineTo(helicaseX - 8, 125);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = inkMuted;
      ctx.font = '10px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Helicase', Math.min(width - 140, helicaseX + 2), 137);
      ctx.restore();
    }

    // Right-hand Daughter Cell Outcome Badges (visible once unzip completes or during fork)
    if (forkNorm > 0.35) {
      const rx = startX + spanW + 34;
      const rw = Math.max(92, width - rx - 8);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (forkNorm - 0.35) * 1.6);

      // Daughter 1 box
      ctx.fillStyle = isDark ? 'rgba(76,195,138,0.14)' : 'rgba(15,118,110,0.09)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(rx, 24, rw, 50, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = inkPrimary;
      ctx.font = '500 11px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Daughter 1', rx + rw / 2, 42);
      ctx.fillStyle = accent;
      ctx.font = '600 10.5px Arial, sans-serif';
      ctx.fillText(spec.daughterWild, rx + rw / 2, 60);

      // Daughter 2 box
      ctx.fillStyle = lesionRescued
        ? isDark
          ? 'rgba(76,195,138,0.14)'
          : 'rgba(15,118,110,0.09)'
        : 'rgba(220,38,38,0.12)';
      ctx.strokeStyle = lesionRescued ? accent : danger;
      ctx.beginPath();
      ctx.roundRect(rx, 150, rw, 50, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = inkPrimary;
      ctx.font = '500 11px Arial, sans-serif';
      ctx.fillText('Daughter 2', rx + rw / 2, 168);
      ctx.fillStyle = lesionRescued ? accent : danger;
      ctx.font = '600 10.5px Arial, sans-serif';
      ctx.fillText(lesionRescued ? spec.daughterWild : spec.daughterMut, rx + rw / 2, 186);
      ctx.restore();
    }

    ctx.textAlign = 'left';
  }, [clampedPhase, spec, lesionRescued, proofreadingOn]);

  return (
    <div ref={viewRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {DAMAGES.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                setSelected(d.id);
                setPhase(0);
                setIsPlaying(true);
              }}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${selected === d.id
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
                }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--on-accent)] hover:opacity-90"
          >
            {isPlaying ? <Pause className="h-4 w-4" strokeWidth={1.5} /> : <Play className="h-4 w-4" strokeWidth={1.5} />}
            <span>{isPlaying ? 'Pause' : 'Play animation'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
            className="btn-transition surface-raised inline-flex min-h-9 items-center rounded-[8px] px-2.5 py-1.5 font-code text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            {speed}× speed
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              const nextStage = (activeStage + 1) % STAGES.length;
              setPhase(STAGES[nextStage].targetPhase);
            }}
            className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <StepForward className="h-4 w-4" strokeWidth={1.5} />
            <span>Step</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPhase(0);
              setIsPlaying(true);
            }}
            aria-label="Replay animation"
            className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Continuous 60fps Molecular Helix & Fork Animation */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {STAGES.map((st, idx) => (
              <button
                key={st.label}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setPhase(st.targetPhase);
                }}
                className={`btn-transition rounded-[6px] px-2.5 py-1 font-code text-xs ${activeStage === idx
                  ? 'bg-[var(--accent-soft)] font-medium text-[var(--accent-ink)]'
                  : 'surface-tonal text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
              >
                {st.label}
              </button>
            ))}
          </div>
          <span className="font-code text-[var(--ink-muted)] tabular-nums">
            Net rate: <strong className="text-[var(--ink-primary)]">{effectiveRate.toExponential(1)}</strong> /bp
          </span>
        </div>

        <canvas
          ref={canvasRef}
          aria-label="Animated DNA mutation, repair, and replication fork simulation"
          className="block h-[225px] w-full rounded-[10px] surface-tonal"
        />

        <div className="flex items-center gap-3">
          <span className="font-code text-xs text-[var(--ink-muted)]">Scrub timeline</span>
          <input
            type="range"
            min={0}
            max={4}
            step={0.02}
            value={clampedPhase}
            onChange={(e) => {
              setIsPlaying(false);
              setPhase(Number(e.target.value));
            }}
            className="flex-1 accent-[var(--accent)]"
          />
        </div>

        <p className="prose-reading rounded-[10px] surface-tonal px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
          <strong className="font-medium text-[var(--ink-primary)]">Live commentary:</strong> {liveNarration}
        </p>
      </div>

      <div className="surface-tonal flex flex-wrap items-center justify-between gap-3 rounded-[12px] p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setProofreadingOn((v) => !v);
              setPhase(0);
              setIsPlaying(true);
            }}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${proofreadingOn
              ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'surface-card text-[var(--ink-muted)]'
              }`}
          >
            3′→5′ Pol Proofreading: {proofreadingOn ? 'Active' : 'Disabled'}
          </button>
          <button
            type="button"
            onClick={() => {
              setExcisionMmrOn((v) => !v);
              setPhase(0);
              setIsPlaying(true);
            }}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${excisionMmrOn
              ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'surface-card text-[var(--ink-muted)]'
              }`}
          >
            BER / NER / MMR Scrubber: {excisionMmrOn ? 'Active' : 'Disabled'}
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
          <ShieldCheck
            className="h-4 w-4 shrink-0"
            strokeWidth={1.5}
            style={{ color: lesionRescued ? 'var(--semantic-pos)' : 'var(--semantic-neg)' }}
          />
          <span>{lesionRescued ? spec.repairPathway : spec.unrepairedOutcome}</span>
        </div>
      </div>
    </div>
  );
}
