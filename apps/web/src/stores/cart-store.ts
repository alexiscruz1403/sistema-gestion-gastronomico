import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Carrito de la carta pública (RF-MNU-03/04/05). Vive en localStorage, separado por sucursal,
 * y guarda IDs + una foto de nombres y precio para mostrar. El precio que vale lo calcula
 * siempre el servidor (RF-ORD-08).
 */

export interface CartLine {
  /** Clave estable: dos líneas con la misma elección se suman en una. */
  key: string;
  productId: string;
  variantId: string | null;
  modifierOptionIds: string[];
  quantity: number;
  notes: string;
  name: string;
  variantName: string | null;
  modifierNames: string[];
  unitPriceCents: number;
}

export interface CartTable {
  id: string;
  label: string;
  qrToken: string;
}

interface BranchCart {
  lines: CartLine[];
  table: CartTable | null;
}

export const MAX_LINE_QUANTITY = 50;

export type NewLine = Omit<CartLine, 'key'>;

export function lineKey(
  l: Pick<CartLine, 'productId' | 'variantId' | 'modifierOptionIds' | 'notes'>,
) {
  return [
    l.productId,
    l.variantId ?? '-',
    [...l.modifierOptionIds].sort().join(','),
    l.notes.trim(),
  ].join('|');
}

interface CartState {
  carts: Record<string, BranchCart>;
  add: (branchId: string, line: NewLine) => void;
  setQuantity: (branchId: string, key: string, quantity: number) => void;
  remove: (branchId: string, key: string) => void;
  clear: (branchId: string) => void;
  setTable: (branchId: string, table: CartTable | null) => void;
}

const EMPTY: BranchCart = { lines: [], table: null };

function update(
  state: CartState,
  branchId: string,
  fn: (cart: BranchCart) => BranchCart,
): Pick<CartState, 'carts'> {
  return { carts: { ...state.carts, [branchId]: fn(state.carts[branchId] ?? EMPTY) } };
}

const clamp = (n: number) => Math.max(1, Math.min(MAX_LINE_QUANTITY, Math.round(n)));

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      carts: {},
      add: (branchId, line) =>
        set((s) =>
          update(s, branchId, (cart) => {
            const normalized = {
              ...line,
              notes: line.notes.trim(),
              modifierOptionIds: [...line.modifierOptionIds].sort(),
            };
            const key = lineKey(normalized);
            const existing = cart.lines.find((l) => l.key === key);
            const lines = existing
              ? cart.lines.map((l) =>
                  l.key === key
                    ? { ...l, ...normalized, key, quantity: clamp(l.quantity + line.quantity) }
                    : l,
                )
              : [...cart.lines, { ...normalized, key, quantity: clamp(line.quantity) }];
            return { ...cart, lines };
          }),
        ),
      setQuantity: (branchId, key, quantity) =>
        set((s) =>
          update(s, branchId, (cart) => ({
            ...cart,
            lines:
              quantity <= 0
                ? cart.lines.filter((l) => l.key !== key)
                : cart.lines.map((l) => (l.key === key ? { ...l, quantity: clamp(quantity) } : l)),
          })),
        ),
      remove: (branchId, key) =>
        set((s) =>
          update(s, branchId, (cart) => ({
            ...cart,
            lines: cart.lines.filter((l) => l.key !== key),
          })),
        ),
      clear: (branchId) => set((s) => update(s, branchId, (cart) => ({ ...cart, lines: [] }))),
      setTable: (branchId, table) =>
        set((s) => update(s, branchId, (cart) => ({ ...cart, table }))),
    }),
    {
      name: 'gastro-cart',
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

export function selectCart(branchId: string) {
  return (s: CartState): BranchCart => s.carts[branchId] ?? EMPTY;
}

export function cartTotals(lines: readonly Pick<CartLine, 'quantity' | 'unitPriceCents'>[]) {
  return lines.reduce(
    (acc, l) => ({
      count: acc.count + l.quantity,
      subtotalCents: acc.subtotalCents + l.unitPriceCents * l.quantity,
    }),
    { count: 0, subtotalCents: 0 },
  );
}

/** true recién después de hidratar: el carrito vive en localStorage y no existe en el servidor. */
export function useCartHydrated(): boolean {
  return useSyncExternalStore(
    (cb) => useCart.persist.onFinishHydration(cb),
    () => useCart.persist.hasHydrated(),
    () => false,
  );
}
