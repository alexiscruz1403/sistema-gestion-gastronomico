'use client';

import { type MenuProduct, unitPriceCents, validateSelection } from '@gastro/shared';
import { CircleAlert, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, SheetContent } from '@/components/ui/dialog';
import { formatCents } from '@/lib/format';
import { type CartLine, cartTotals, useCart } from '@/stores/cart-store';

export interface PricedLine extends CartLine {
  /** false si el producto o alguna opción ya no se puede pedir. */
  ok: boolean;
}

/** Recalcula cada línea con la carta actual: el precio guardado puede haber cambiado. */
export function priceLines(
  lines: readonly CartLine[],
  products: Map<string, MenuProduct>,
): PricedLine[] {
  return lines.map((l) => {
    const product = products.get(l.productId);
    if (!product) return { ...l, ok: false };
    const sel = { variantId: l.variantId, modifierOptionIds: l.modifierOptionIds };
    return {
      ...l,
      unitPriceCents: unitPriceCents(product, sel),
      ok: validateSelection(product, sel).length === 0,
    };
  });
}

export function CartSheet({
  open,
  onOpenChange,
  branchId,
  lines,
  tableLabel,
  checkoutHref,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branchId: string;
  lines: PricedLine[];
  tableLabel: string | null;
  checkoutHref: string;
}) {
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const valid = useMemo(() => lines.filter((l) => l.ok), [lines]);
  const { subtotalCents } = cartTotals(valid);
  const hasInvalid = valid.length !== lines.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        title="Tu pedido"
        description={tableLabel ? `Mesa ${tableLabel}` : 'Para retirar'}
        footer={
          lines.length > 0 && (
            <div>
              <div className="flex justify-between py-1 text-[17px] font-bold">
                <span>Subtotal</span>
                <span>{formatCents(subtotalCents)}</span>
              </div>
              {valid.length > 0 ? (
                <Button size="lg" className="mt-2 w-full" asChild>
                  <Link href={checkoutHref}>Continuar</Link>
                </Button>
              ) : (
                <Button size="lg" className="mt-2 w-full" disabled>
                  Continuar
                </Button>
              )}
              <p className="mt-2 text-center text-xs text-mute">
                El precio final lo confirma el local.
              </p>
            </div>
          )
        }
      >
        {lines.length === 0 ? (
          <div className="grid place-items-center py-12 text-center text-mute">
            <ShoppingBag className="mb-2 size-6" aria-hidden />
            Todavía no agregaste nada.
          </div>
        ) : (
          <ul>
            {lines.map((l) => (
              <li
                key={l.key}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b py-3.5"
              >
                <span className="min-w-0">
                  <b className="block font-semibold">
                    {l.quantity > 1 && <span className="text-mute">{l.quantity}× </span>}
                    {l.name}
                  </b>
                  {(l.variantName || l.modifierNames.length > 0) && (
                    <span className="block text-[13px] text-mute">
                      {[l.variantName, ...l.modifierNames].filter(Boolean).join(' · ')}
                    </span>
                  )}
                  {l.notes && (
                    <span className="block text-[13px] text-mute italic">“{l.notes}”</span>
                  )}
                  {!l.ok && (
                    <span className="mt-1 flex items-center gap-1 text-[13px] text-bad">
                      <CircleAlert className="size-3.5" aria-hidden />
                      Ya no está disponible así. Quitalo y volvé a elegirlo.
                    </span>
                  )}
                </span>
                <b className="text-right font-semibold">
                  {l.ok ? formatCents(l.unitPriceCents * l.quantity) : '-'}
                </b>
                <span className="col-span-2 mt-1 flex items-center gap-2">
                  <span className="flex items-center rounded-lg bg-sunk">
                    <button
                      type="button"
                      className="grid size-9 place-items-center transition-transform active:scale-90"
                      aria-label={l.quantity === 1 ? `Quitar ${l.name}` : `Uno menos de ${l.name}`}
                      onClick={() => setQuantity(branchId, l.key, l.quantity - 1)}
                    >
                      {l.quantity === 1 ? (
                        <Trash2 className="size-4" aria-hidden />
                      ) : (
                        <Minus className="size-4" aria-hidden />
                      )}
                    </button>
                    <output className="min-w-6 text-center text-sm font-semibold">
                      {l.quantity}
                    </output>
                    <button
                      type="button"
                      className="grid size-9 place-items-center transition-transform active:scale-90"
                      aria-label={`Uno más de ${l.name}`}
                      onClick={() => setQuantity(branchId, l.key, l.quantity + 1)}
                    >
                      <Plus className="size-4" aria-hidden />
                    </button>
                  </span>
                  {l.quantity > 1 && (
                    <Button variant="ghost" size="sm" onClick={() => remove(branchId, l.key)}>
                      Quitar
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        {hasInvalid && (
          <p className="mt-3 text-[13px] text-mute">
            Los ítems que ya no están disponibles no suman al subtotal.
          </p>
        )}
      </SheetContent>
    </Dialog>
  );
}
