'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Mantener apretado para confirmar (DESIGN §9.2). Una capa roja se revela con clip-path mientras
 * se sostiene el puntero o Enter/Espacio; al soltar antes de tiempo vuelve en 200 ms.
 */
export function HoldButton({
  onComplete,
  duration = 1000,
  disabled,
  className,
  children,
}: {
  onComplete: () => void;
  duration?: number;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = useRef(onComplete);
  useEffect(() => {
    done.current = onComplete;
  }, [onComplete]);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  const start = () => {
    if (disabled || timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      done.current();
    }, duration);
  };
  useEffect(() => stop, []);

  return (
    <button
      type="button"
      disabled={disabled}
      className={cn(
        'relative isolate inline-flex h-10 items-center justify-center overflow-hidden rounded-lg bg-bad/10 px-4 text-sm font-semibold text-bad select-none disabled:opacity-50',
        className,
      )}
      onPointerDown={(e) => {
        if (e.button === 0) start();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') stop();
      }}
      onBlur={stop}
    >
      <span>{children}</span>
      <span
        aria-hidden
        className="absolute inset-0 z-10 flex items-center justify-center bg-bad text-white"
        style={{
          clipPath: holding ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)',
          transition: holding ? `clip-path ${duration}ms linear` : 'clip-path 200ms ease-out',
        }}
      >
        {children}
      </span>
    </button>
  );
}
