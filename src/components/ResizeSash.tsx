import type { KeyboardEvent, PointerEvent } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { ResizeOrientation } from '../hooks/useResizablePane';

interface ResizeSashProps {
  orientation?: ResizeOrientation;
  isDragging?: boolean;
  label?: string;
  className?: string;
  onPointerDown: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (e: PointerEvent<HTMLDivElement>) => void;
  onDoubleClick: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void;
  'aria-orientation': ResizeOrientation;
  'aria-valuemin': number;
  'aria-valuemax': number;
  'aria-valuenow': number;
}

export function ResizeSash({
  orientation = 'vertical',
  isDragging = false,
  label,
  className = '',
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onDoubleClick,
  onKeyDown,
  'aria-orientation': ariaOrientation,
  'aria-valuemin': ariaValueMin,
  'aria-valuemax': ariaValueMax,
  'aria-valuenow': ariaValueNow,
}: ResizeSashProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const defaultTitle = isBn
    ? 'টেনে আকার বদলাও · রিসেট করতে ডাবল-ক্লিক'
    : 'Drag to resize · Double-click to reset';

  const isVertical = orientation === 'vertical';

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label ?? (isBn ? 'প্যানেল রিসাইজার' : 'Resize panel')}
      aria-orientation={ariaOrientation}
      aria-valuemin={ariaValueMin}
      aria-valuemax={ariaValueMax}
      aria-valuenow={ariaValueNow}
      title={defaultTitle}
      data-dragging={isDragging ? 'true' : 'false'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onDoubleClick={onDoubleClick}
      onKeyDown={onKeyDown}
      className={`group ${
        /\b(?:absolute|fixed|sticky)\b/.test(className) ? '' : 'relative'
      } select-none touch-none items-center justify-center focus-visible:outline-none ${
        isVertical
          ? 'flex w-[10px] shrink-0 cursor-col-resize'
          : 'flex h-[10px] w-full shrink-0 cursor-row-resize'
      } ${className}`}
    >
      {/* Subtle resting hairline -> crisp illuminated accent sash on hover/focus/drag */}
      <span
        aria-hidden="true"
        className={`rounded-full transition-[width,height,background-color,opacity] duration-150 ${
          isVertical
            ? isDragging
              ? 'h-full w-[3px] bg-[var(--accent)] opacity-100'
              : 'h-full w-[1px] bg-[var(--hairline)] opacity-85 group-hover:w-[3px] group-hover:bg-[var(--accent)] group-hover:opacity-100 group-focus-visible:w-[3px] group-focus-visible:bg-[var(--accent)]'
            : isDragging
              ? 'h-[3px] w-full bg-[var(--accent)] opacity-100'
              : 'h-[1px] w-full bg-[var(--hairline)] opacity-85 group-hover:h-[3px] group-hover:bg-[var(--accent)] group-hover:opacity-100 group-focus-visible:h-[3px] group-focus-visible:bg-[var(--accent)]'
        }`}
      />
      {/* VS Code style center grip indicator */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full transition-opacity duration-150 ${
          isVertical ? 'h-8 w-[3px]' : 'h-[3px] w-10'
        } ${
          isDragging
            ? 'opacity-100 bg-[var(--accent)]'
            : 'opacity-0 bg-[var(--accent)] group-hover:opacity-100 group-focus-visible:opacity-100'
        }`}
      />
    </div>
  );
}
