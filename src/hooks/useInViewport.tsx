import { useEffect, useRef, useState, type ReactNode } from 'react';

interface UseInViewportOptions {
  threshold?: number;
  rootMargin?: string;
}

/**
 * Tracks whether an element is currently visible in the viewport AND the
 * browser tab is active (`visibilityState === 'visible'`).
 * Use this to pause simulation timers, rAF loops, canvas animations, and
 * heavy visuals whenever the user scrolls away or switches tabs.
 */
export function useInViewport<T extends HTMLElement = HTMLDivElement>(
  options: UseInViewportOptions = {}
) {
  const { threshold = 0.05, rootMargin = '40px 0px' } = options;
  const ref = useRef<T | null>(null);
  const [isIntersecting, setIsIntersecting] = useState<boolean>(
    () => typeof window === 'undefined' || typeof IntersectionObserver === 'undefined'
  );
  const [isTabVisible, setIsTabVisible] = useState<boolean>(
    () => typeof document === 'undefined' || document.visibilityState === 'visible'
  );
  const [hasBeenInView, setHasBeenInView] = useState<boolean>(
    () => typeof window === 'undefined' || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsIntersecting(true);
      setHasBeenInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry && entry.isIntersecting);
        setIsIntersecting(visible);
        if (visible) setHasBeenInView(true);
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      setIsTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  return {
    ref,
    isInView: isIntersecting && isTabVisible,
    hasBeenInView,
  };
}

/**
 * Calls SVG SMIL pauseAnimations() / unpauseAnimations() on all descendant SVGs
 * inside `container` whenever `active` changes.
 */
export function syncSvgAnimations(container: HTMLElement | null, active: boolean) {
  if (!container) return;
  const svgs = container.querySelectorAll('svg');
  svgs.forEach((svg) => {
    try {
      if (active) {
        if (typeof svg.unpauseAnimations === 'function') svg.unpauseAnimations();
      } else if (typeof svg.pauseAnimations === 'function') {
        svg.pauseAnimations();
      }
    } catch {
      // Ignore browsers/SVGs without SMIL timeline support
    }
  });
}

interface ViewportPauseGuardProps {
  children: ReactNode;
  className?: string;
}

/**
 * Wraps CSS- or SVG-animated visuals so animations pause automatically
 * when scrolled off-screen or when the browser tab is hidden.
 */
export function ViewportPauseGuard({ children, className }: ViewportPauseGuardProps) {
  const { ref, isInView } = useInViewport<HTMLDivElement>();

  useEffect(() => {
    syncSvgAnimations(ref.current, isInView);
  }, [isInView, ref]);

  return (
    <div
      ref={ref}
      className={className}
      data-viewport-paused={!isInView ? 'true' : undefined}
    >
      {children}
    </div>
  );
}
