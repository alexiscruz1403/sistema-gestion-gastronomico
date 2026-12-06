'use client';

import { Minus, Plus, Trash2 } from 'lucide-react';
import { formatCents } from '@/lib/format';
import { type DraftLine } from './draft-lines';

/** Líneas editables con stepper de cantidad (mostrador y modificar ítems). */
export function DraftLineList({
  lines,
  onQuantity,
  invalid,
}: {
  lines: DraftLine[];
  onQuantity: (key: string, quantity: number) => void;
  /** Claves de líneas que ya no se pueden pedir así. */
  invalid?: ReadonlySet<string>;
}) {
  return (
    <ul>
      {lines.map((l) => (
        <li key={l.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 border-b py-3">
          <span className="min-w-0">
            <b className="font-semibold">{l.name}</b>
            {l.isNew && (
              <span className="ml-2 rounded-full bg-acc-soft px-1.5 py-0.5 text-[11px] font-semibold text-acc">
                Nuevo
              </span>
            )}
            {(l.variantName || l.modifierNames.length > 0) && (
              <span className="block text-[13px] text-mute">
                {[l.variantName, ...l.modifierNames].filter(Boolean).join(' · ')}
              </span>
            )}
            {l.notes && <span className="block text-[13px] text-mute italic">“{l.notes}”</span>}
            {invalid?.has(l.key) && (
              <span className="block text-[13px] text-bad">Ya no está disponible así.</span>
            )}
          </span>
          <b className="text-right font-semibold">{formatCents(l.unitPriceCents * l.quantity)}</b>
          <span className="col-span-2 mt-1.5 flex items-center rounded-lg bg-sunk justify-self-start">
            <button
              type="button"
              className="grid size-8 place-items-center"
              aria-label={l.quantity === 1 ? `Quitar ${l.name}` : `Uno menos de ${l.name}`}
              onClick={() => onQuantity(l.key, l.quantity - 1)}
            >
              {l.quantity === 1 ? (
                <Trash2 className="size-4" aria-hidden />
              ) : (
                <Minus className="size-4" aria-hidden />
              )}
            </button>
            <output className="min-w-6 text-center text-sm font-semibold">{l.quantity}</output>
            <button
              type="button"
              className="grid size-8 place-items-center"
              aria-label={`Uno más de ${l.name}`}
              onClick={() => onQuantity(l.key, l.quantity + 1)}
            >
              <Plus className="size-4" aria-hidden />
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}
