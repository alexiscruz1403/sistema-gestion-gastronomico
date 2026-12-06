'use client';

import { type ComponentProps, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { formatAmountInput, parseAmountInput } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Input } from './input';

type Props = Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type' | 'prefix'> & {
  value: number | null | undefined;
  onChange: (value: number | undefined) => void;
  /** Lo que va delante del número: "$" o "+$". */
  prefix?: string;
};

/** Cuántos dígitos y comas hay antes de la posición `pos` (lo que no cambia al reformatear). */
const significantBefore = (text: string, pos: number) =>
  text.slice(0, pos).replace(/[^\d,]/g, '').length;

/**
 * Campo de monto con separador de miles mientras se escribe (1000 -> 1.000).
 * Entrega un número (o undefined si está vacío), listo para los esquemas de precio.
 */
export function MoneyInput({
  value,
  onChange,
  prefix = '$',
  className,
  onBlur,
  ref: externalRef,
  ...props
}: Props) {
  const ref = useRef<HTMLInputElement>(null);
  // El formulario necesita el elemento (foco en errores) y este campo también (cursor).
  const setRef = useCallback(
    (el: HTMLInputElement | null) => {
      ref.current = el;
      if (typeof externalRef === 'function') externalRef(el);
      else if (externalRef) externalRef.current = el;
    },
    [externalRef],
  );
  const [text, setText] = useState(() => formatAmountInput(value));
  // Último valor que entregó o recibió el campo: si llega otro (reset del formulario), se muestra.
  const [synced, setSynced] = useState(value);
  const caret = useRef<number | null>(null);

  if (!Object.is(value, synced)) {
    setSynced(value);
    setText(formatAmountInput(value));
  }

  // Sin dependencias a propósito: el valor puede llegar en más de un render (el del campo y el
  // del formulario). El cursor se ubica cuando el DOM ya muestra el texto final.
  useLayoutEffect(() => {
    const el = ref.current;
    const want = caret.current;
    if (!el || want === null || el.value !== text) return;
    caret.current = null;
    if (document.activeElement !== el) return;
    // Después de la misma cantidad de dígitos que había antes de formatear.
    let seen = 0;
    let pos = 0;
    while (pos < text.length && seen < want) {
      if (/[\d,]/.test(text[pos]!)) seen++;
      pos++;
    }
    el.setSelectionRange(pos, pos);
  });

  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-mute">
        {prefix}
      </span>
      <Input
        ref={setRef}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className={cn(prefix.length > 1 ? 'pl-8' : 'pl-7', 'tabular-nums', className)}
        value={text}
        onChange={(e) => {
          const raw = e.target.value;
          caret.current = significantBefore(raw, e.target.selectionStart ?? raw.length);
          const next = parseAmountInput(raw);
          setText(next.text);
          setSynced(next.value);
          onChange(next.value);
        }}
        onBlur={(e) => {
          // "1.500," o "1.500,5" quedan como "1.500" y "1.500,5"
          setText(formatAmountInput(parseAmountInput(text).value));
          onBlur?.(e);
        }}
        {...props}
      />
    </div>
  );
}
