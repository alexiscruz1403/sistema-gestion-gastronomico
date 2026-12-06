'use client';

import { type MenuProduct, type OrderItemInput, type OrderItemView, toCents } from '@gastro/shared';
import { useCallback, useState } from 'react';
import { type CartLine, MAX_LINE_QUANTITY, type NewLine, lineKey } from '@/stores/cart-store';

/**
 * Líneas de un pedido en edición (mostrador o "Modificar ítems"). Misma forma que el carrito del
 * cliente, en memoria: se suman las líneas iguales y el precio final lo calcula el servidor.
 */
export interface DraftLine extends CartLine {
  /** Agregada en esta edición (se marca "Nuevo"). */
  isNew?: boolean;
}

const clamp = (n: number) => Math.max(1, Math.min(MAX_LINE_QUANTITY, n));

export function fromOrderItems(items: readonly OrderItemView[]): DraftLine[] {
  return items.map((i) => {
    const base = {
      productId: i.productId,
      variantId: i.variantId,
      modifierOptionIds: i.modifiers.map((m) => m.modifierOptionId).sort(),
      notes: i.notes ?? '',
    };
    return {
      ...base,
      key: lineKey(base),
      quantity: i.quantity,
      name: i.productName,
      variantName: i.variantName,
      modifierNames: i.modifiers.map((m) => m.name),
      unitPriceCents: toCents(i.unitPrice),
    };
  });
}

export function toItemInputs(lines: readonly DraftLine[]): OrderItemInput[] {
  return lines.map((l) => ({
    productId: l.productId,
    variantId: l.variantId,
    modifierOptionIds: l.modifierOptionIds,
    quantity: l.quantity,
    notes: l.notes || null,
  }));
}

/** Un producto sin variantes ni adicionales se agrega con un toque, sin abrir el detalle. */
export function isSimpleProduct(p: MenuProduct): boolean {
  return p.variants.length === 0 && p.modifierGroups.length === 0;
}

export function simpleLine(p: MenuProduct): NewLine {
  return {
    productId: p.id,
    variantId: null,
    modifierOptionIds: [],
    quantity: 1,
    notes: '',
    name: p.name,
    variantName: null,
    modifierNames: [],
    unitPriceCents: toCents(p.basePrice),
  };
}

export function useDraftLines(initial: DraftLine[] = []) {
  const [lines, setLines] = useState<DraftLine[]>(initial);

  const add = useCallback((line: NewLine, { markNew = false } = {}) => {
    setLines((prev) => {
      const normalized = {
        ...line,
        notes: line.notes.trim(),
        modifierOptionIds: [...line.modifierOptionIds].sort(),
      };
      const key = lineKey(normalized);
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) =>
          l.key === key ? { ...l, quantity: clamp(l.quantity + line.quantity) } : l,
        );
      }
      return [...prev, { ...normalized, key, quantity: clamp(line.quantity), isNew: markNew }];
    });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setLines((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.key !== key)
        : prev.map((l) => (l.key === key ? { ...l, quantity: clamp(quantity) } : l)),
    );
  }, []);

  const reset = useCallback((next: DraftLine[] = []) => setLines(next), []);

  return { lines, add, setQuantity, reset };
}
