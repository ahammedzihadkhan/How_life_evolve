import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';

export type ResizeOrientation = 'vertical' | 'horizontal';

export interface UseResizablePaneOptions {
  storageKey: string;
  defaultSize: number;
  min: number;
  max: number;
  orientation?: ResizeOrientation;
  invert?: boolean;
  step?: number;
  snapCollapseThreshold?: number;
  onSnapCollapse?: () => void;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(val)));
}

function readStoredSize(storageKey: string, defaultSize: number, min: number, max: number): number {
  if (typeof window === 'undefined') return defaultSize;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return defaultSize;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return defaultSize;
    return clamp(parsed, min, max);
  } catch {
    return defaultSize;
  }
}

export function useResizablePane({
  storageKey,
  defaultSize,
  min,
  max,
  orientation = 'vertical',
  invert = false,
  step = 16,
  snapCollapseThreshold,
  onSnapCollapse,
}: UseResizablePaneOptions) {
  const [size, setSizeState] = useState<number>(() =>
    readStoredSize(storageKey, defaultSize, min, max)
  );
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startClient: number;
    startSize: number;
  } | null>(null);

  const persistSize = useCallback(
    (next: number) => {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(storageKey, String(next));
      } catch {
        // Ignore storage quota or SSR errors
      }
    },
    [storageKey]
  );

  const setSize = useCallback(
    (next: number) => {
      const clamped = clamp(next, min, max);
      setSizeState(clamped);
      persistSize(clamped);
    },
    [min, max, persistSize]
  );

  const reset = useCallback(() => {
    setSizeState(defaultSize);
    persistSize(defaultSize);
  }, [defaultSize, persistSize]);

  const clearGlobalResizeAttr = useCallback(() => {
    if (typeof document !== 'undefined') {
      delete document.documentElement.dataset.resizing;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearGlobalResizeAttr();
    };
  }, [clearGlobalResizeAttr]);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      const startClient = orientation === 'vertical' ? e.clientX : e.clientY;
      dragRef.current = {
        pointerId: e.pointerId,
        startClient,
        startSize: size,
      };
      setIsDragging(true);
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.resizing = orientation === 'vertical' ? 'col' : 'row';
      }
    },
    [orientation, size]
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const active = dragRef.current;
      if (!active || active.pointerId !== e.pointerId) return;
      const client = orientation === 'vertical' ? e.clientX : e.clientY;
      const rawDelta = client - active.startClient;
      const signedDelta = invert ? -rawDelta : rawDelta;
      const rawTarget = active.startSize + signedDelta;

      if (
        typeof snapCollapseThreshold === 'number' &&
        onSnapCollapse &&
        rawTarget < snapCollapseThreshold
      ) {
        dragRef.current = null;
        setIsDragging(false);
        clearGlobalResizeAttr();
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        onSnapCollapse();
        return;
      }

      const clamped = clamp(rawTarget, min, max);
      setSizeState(clamped);
      persistSize(clamped);
    },
    [orientation, invert, snapCollapseThreshold, onSnapCollapse, min, max, persistSize, clearGlobalResizeAttr]
  );

  const endDrag = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const active = dragRef.current;
      if (!active || active.pointerId !== e.pointerId) return;
      dragRef.current = null;
      setIsDragging(false);
      clearGlobalResizeAttr();
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    },
    [clearGlobalResizeAttr]
  );

  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLElement>) => {
      const decKey = orientation === 'vertical' ? (invert ? 'ArrowRight' : 'ArrowLeft') : invert ? 'ArrowDown' : 'ArrowUp';
      const incKey = orientation === 'vertical' ? (invert ? 'ArrowLeft' : 'ArrowRight') : invert ? 'ArrowUp' : 'ArrowDown';

      if (e.key === decKey) {
        e.preventDefault();
        setSize(size - step);
      } else if (e.key === incKey) {
        e.preventDefault();
        setSize(size + step);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setSize(min);
      } else if (e.key === 'End') {
        e.preventDefault();
        setSize(max);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        reset();
      }
    },
    [orientation, invert, size, step, min, max, setSize, reset]
  );

  return {
    size,
    setSize,
    isDragging,
    reset,
    sashProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onDoubleClick: reset,
      onKeyDown,
      'aria-orientation': orientation,
      'aria-valuemin': min,
      'aria-valuemax': max,
      'aria-valuenow': size,
    },
  };
}
