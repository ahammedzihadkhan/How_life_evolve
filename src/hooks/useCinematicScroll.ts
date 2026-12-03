import { useEffect } from 'react';

/**
 * Drives 60fps CSS-variable scroll parallax (--scroll-y, --scroll-progress)
 * and IntersectionObserver viewport reveals ([data-cinematic]) without
 * triggering React re-renders on scroll frames.
 */
export function useCinematicScroll(depKey?: string) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;

    const revealAllImmediately = () => {
      document.querySelectorAll<HTMLElement>('[data-cinematic]').forEach((el) => {
        el.setAttribute('data-reveal', 'visible');
      });
    };

    if (reduced) {
      root.style.setProperty('--scroll-y', '0');
      root.style.setProperty('--scroll-progress', '0');
      revealAllImmediately();
      return;
    }

    let rafId = 0;
    const updateScrollVars = () => {
      rafId = 0;
      const y = window.scrollY || window.pageYOffset || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.min(1, Math.max(0, y / maxScroll));
      root.style.setProperty('--scroll-y', y.toFixed(1));
      root.style.setProperty('--scroll-progress', progress.toFixed(4));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollVars);
      }
    };

    updateScrollVars();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    // Viewport reveal choreography
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>('[data-cinematic]')
    );
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-reveal', 'visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );

    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.setAttribute('data-reveal', 'visible');
      } else {
        observer.observe(el);
      }
    });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [depKey]);
}
