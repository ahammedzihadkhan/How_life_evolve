import { useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';

/**
 * Real-time 60fps graphic motion canvas illustrating three core pillars
 * of evolution and biology: rotating DNA double helix with mutation sparks,
 * branching Tree of Life speciation, and cellular gene-flow waves.
 */
export function EvolutionMotionStrip() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let isVisible = false;
    let isTabVisible = document.visibilityState === 'visible';
    const start = performance.now();

    const syncLoop = () => {
      const shouldRun = isVisible && isTabVisible && !reduced;
      if (shouldRun && !raf) {
        raf = requestAnimationFrame(render);
      } else if (!shouldRun && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const render = (now: number) => {
      const t = reduced ? 1.2 : (now - start) / 1000;
      const dpr = Math.max(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight || 112;
      if (w < 40 || h < 40) {
        if (!reduced) raf = requestAnimationFrame(render);
        return;
      }

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Subtle atmospheric backdrop
      const bg = ctx.createLinearGradient(0, 0, w, 0);
      bg.addColorStop(0, 'rgba(20, 32, 24, 0.92)');
      bg.addColorStop(0.5, 'rgba(24, 38, 29, 0.95)');
      bg.addColorStop(1, 'rgba(19, 28, 25, 0.92)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const segW = w / 3;

      // === Panel 1: Rotating 3D DNA Double Helix & Mutation Spark ===
      const dnaLeft = 18;
      const dnaRight = segW - 18;
      const dnaMidY = h * 0.52;
      const dnaAmp = Math.min(24, h * 0.24);
      const rungs = 13;

      for (let i = 0; i < rungs; i++) {
        const u = i / (rungs - 1);
        const x = dnaLeft + u * (dnaRight - dnaLeft);
        const phase = u * Math.PI * 2.4 - t * 1.9;
        const y1 = dnaMidY + Math.sin(phase) * dnaAmp;
        const y2 = dnaMidY - Math.sin(phase) * dnaAmp;
        const depth = Math.cos(phase);
        const isMutantRung = i === 7;

        // Base-pair rung
        ctx.strokeStyle = isMutantRung
          ? 'rgba(251, 191, 36, 0.85)'
          : `rgba(110, 212, 159, ${0.22 + (depth + 1) * 0.18})`;
        ctx.lineWidth = isMutantRung ? 2 : 1.3;
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, y2);
        ctx.stroke();

        // Strand A nucleotide
        ctx.fillStyle = isMutantRung ? '#fbbf24' : depth > 0 ? '#54b986' : '#2e5b44';
        ctx.beginPath();
        ctx.arc(x, y1, isMutantRung ? 4.2 : 2.8 + depth * 0.7, 0, Math.PI * 2);
        ctx.fill();

        // Strand B nucleotide (botanical ochre highlight on mutant rung)
        ctx.fillStyle = isMutantRung ? '#e09f4e' : depth < 0 ? '#7dd3fc' : '#33658a';
        ctx.beginPath();
        ctx.arc(x, y2, isMutantRung ? 4.2 : 2.8 - depth * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // === Panel 2: Branching Tree of Life (Speciation Motion) ===
      const treeX0 = segW + 22;
      const treeX1 = segW * 2 - 22;
      const treeMidY = h * 0.54;
      const growth = 0.88 + Math.sin(t * 1.1) * 0.08;

      const drawBranch = (
        x0: number,
        y0: number,
        x1: number,
        y1: number,
        color: string,
        width: number,
        phaseOffset: number
      ) => {
        const sway = Math.sin(t * 1.5 + phaseOffset) * 2.5;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) * 0.5, y0 + sway, x1, y1 + sway * 0.6);
        ctx.stroke();

        // Flowing evolutionary signal dot along branch
        const p = (t * 0.42 + phaseOffset) % 1;
        const px = x0 + (x1 - x0) * p;
        const py = y0 + (y1 + sway * 0.6 - y0) * p;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      };

      const rootX = treeX0;
      const node1X = treeX0 + (treeX1 - treeX0) * 0.34 * growth;
      const node2X = treeX0 + (treeX1 - treeX0) * 0.68 * growth;
      const tipX = treeX1;

      // Trunk -> split 1
      drawBranch(rootX, treeMidY, node1X, treeMidY, '#54b986', 2.4, 0.1);
      // Upper lineage
      drawBranch(node1X, treeMidY, node2X, treeMidY - 18, '#6ed49f', 1.8, 0.9);
      drawBranch(node2X, treeMidY - 18, tipX, treeMidY - 28, '#86efac', 1.4, 1.7);
      drawBranch(node2X, treeMidY - 18, tipX, treeMidY - 8, '#7dd3fc', 1.4, 2.3);
      // Lower lineage
      drawBranch(node1X, treeMidY, node2X, treeMidY + 18, '#d9a441', 1.8, 1.4);
      drawBranch(node2X, treeMidY + 18, tipX, treeMidY + 8, '#f2ca78', 1.4, 2.8);
      drawBranch(node2X, treeMidY + 18, tipX, treeMidY + 28, '#f87171', 1.4, 3.4);

      // LUCA Root Node
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(rootX, treeMidY, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // === Panel 3: Cellular Membrane & Adaptive Wave Flow ===
      const cX = segW * 2.5;
      const cY = h * 0.54;
      const rx = Math.min(48, segW * 0.28);
      const ry = Math.min(26, h * 0.26);

      // Breathing cell membrane
      const pulse = 1 + Math.sin(t * 2.1) * 0.04;
      ctx.save();
      ctx.translate(cX, cY);
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = 'rgba(110, 212, 159, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Nucleus
      ctx.fillStyle = 'rgba(84, 185, 134, 0.25)';
      ctx.beginPath();
      ctx.arc(-8, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#54b986';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Orbiting ATP / mRNA transcripts
      for (let k = 0; k < 5; k++) {
        const ang = t * 1.4 + (k * Math.PI * 2) / 5;
        const ox = Math.cos(ang) * (rx * 0.68);
        const oy = Math.sin(ang) * (ry * 0.65);
        ctx.fillStyle = k % 2 === 0 ? '#fde047' : '#7dd3fc';
        ctx.beginPath();
        ctx.arc(ox, oy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Section Dividers & Crisp Labels
      ctx.strokeStyle = 'rgba(239, 233, 224, 0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(segW, 10);
      ctx.lineTo(segW, h - 10);
      ctx.moveTo(segW * 2, 10);
      ctx.lineTo(segW * 2, h - 10);
      ctx.stroke();

      ctx.font = '600 10.5px Arial, "Kalpurush", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#a6cfb5';
      ctx.fillText(
        isBn ? '১. ডিএনএ ও হঠাৎ মিউটেশন' : '1. DNA Helix & Mutation',
        12,
        17
      );
      ctx.fillText(
        isBn ? '২. প্রাণবৃক্ষ ও প্রজাতি শাখা' : '2. Tree of Life Speciation',
        segW + 12,
        17
      );
      ctx.fillText(
        isBn ? '৩. কোষ ও জিনের প্রবাহ' : '3. Cellular Trait Flow',
        segW * 2 + 12,
        17
      );

      ctx.restore();

      if (!reduced && isVisible && isTabVisible) {
        raf = requestAnimationFrame(render);
      } else {
        raf = 0;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        syncLoop();
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    const handleVisibility = () => {
      isTabVisible = document.visibilityState === 'visible';
      syncLoop();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Paint one static frame immediately on mount so canvas is never blank before scroll
    if (reduced) {
      render(performance.now());
    }
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isBn]);

  return (
    <div className="relative z-10 overflow-hidden rounded-[12px] border border-[var(--inv-hairline)]">
      <canvas
        ref={canvasRef}
        aria-label={
          isBn
            ? 'জীববিজ্ঞান ও বিবর্তনের চলমান গ্রাফিক্স: ডিএনএ, প্রাণবৃক্ষ ও কোষ প্রবাহ'
            : 'Animated evolution and biology motion graphic: DNA helix, Tree of Life, and cellular trait flow'
        }
        className="block h-[96px] w-full sm:h-[112px]"
      />
    </div>
  );
}
