'use client';

import {
  type MenuGroup,
  type MenuProduct,
  modifierRuleLabel,
  unitPriceCents,
  validateSelection,
} from '@gastro/shared';
import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, SheetContent } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { formatCents, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { MAX_LINE_QUANTITY, type NewLine } from '@/stores/cart-store';
import { Thumb } from './thumb';

const NOTES_MAX = 200;

/** Detalle de un plato: variante, adicionales, cantidad y nota (RF-MNU-03). */
export function ProductSheet({
  product,
  onClose,
  onAdd,
}: {
  product: MenuProduct | null;
  onClose: () => void;
  onAdd: (line: NewLine) => void;
}) {
  return (
    <Dialog open={Boolean(product)} onOpenChange={(o) => !o && onClose()}>
      {product && (
        <ProductForm key={product.id} product={product} onAdd={(l) => (onAdd(l), onClose())} />
      )}
    </Dialog>
  );
}

export function ProductForm({
  product,
  onAdd,
}: {
  product: MenuProduct;
  onAdd: (line: NewLine) => void;
}) {
  const [variantId, setVariantId] = useState<string | null>(
    product.variants.find((v) => v.isDefault)?.id ?? product.variants[0]?.id ?? null,
  );
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [tried, setTried] = useState(false);

  const optionIds = Object.values(selected).flat();
  const selection = { variantId, modifierOptionIds: optionIds };
  const issues = validateSelection(product, selection);
  const missing = new Set(issues.flatMap((i) => (i.code === 'GROUP_MIN' ? [i.groupId] : [])));
  const unit = unitPriceCents(product, selection);

  function toggle(group: MenuGroup, optionId: string) {
    setSelected((prev) => {
      const current = prev[group.id] ?? [];
      if (group.maxSelect === 1) return { ...prev, [group.id]: [optionId] };
      if (current.includes(optionId)) {
        return { ...prev, [group.id]: current.filter((x) => x !== optionId) };
      }
      if (current.length >= group.maxSelect) return prev;
      return { ...prev, [group.id]: [...current, optionId] };
    });
  }

  function submit() {
    if (issues.length > 0) return setTried(true);
    const variant = product.variants.find((v) => v.id === variantId);
    const options = product.modifierGroups.flatMap((g) => g.options);
    onAdd({
      productId: product.id,
      variantId,
      modifierOptionIds: optionIds,
      quantity,
      notes: notes.trim(),
      name: product.name,
      variantName: variant?.name ?? null,
      modifierNames: optionIds.flatMap((id) => options.find((o) => o.id === id)?.name ?? []),
      unitPriceCents: unit,
    });
  }

  return (
    <SheetContent
      side="bottom"
      title={product.name}
      description={product.description ?? undefined}
      footer={
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg bg-sunk">
            <button
              type="button"
              className="grid size-11 place-items-center transition-transform active:scale-90 disabled:opacity-40"
              aria-label="Uno menos"
              disabled={quantity <= 1}
              onClick={() => setQuantity((q) => q - 1)}
            >
              <Minus className="size-4" aria-hidden />
            </button>
            <output className="min-w-6 text-center font-semibold" aria-label="Cantidad">
              {quantity}
            </output>
            <button
              type="button"
              className="grid size-11 place-items-center transition-transform active:scale-90 disabled:opacity-40"
              aria-label="Uno más"
              disabled={quantity >= MAX_LINE_QUANTITY}
              onClick={() => setQuantity((q) => q + 1)}
            >
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
          <Button
            size="lg"
            className="grow justify-between"
            onClick={submit}
            disabled={!product.isAvailable}
            aria-disabled={issues.length > 0}
          >
            <span>{product.isAvailable ? 'Agregar' : 'No disponible'}</span>
            <span>{formatCents(unit * quantity)}</span>
          </Button>
        </div>
      }
    >
      {product.imageUrl && (
        <div className="mb-4 h-[150px] overflow-hidden rounded-2xl">
          <Thumb
            name={product.name}
            imageUrl={product.imageUrl}
            size={560}
            className="!h-full !w-full rounded-none"
          />
        </div>
      )}

      {product.variants.length > 0 && (
        <fieldset className="mt-1">
          <legend className="mb-1 flex w-full items-center justify-between font-semibold">
            Elegí una opción
            <span className="rounded-full bg-sunk px-2 py-0.5 text-xs font-semibold text-mute">
              Obligatorio
            </span>
          </legend>
          {product.variants.map((v) => (
            <label
              key={v.id}
              className="flex min-h-11 cursor-pointer items-center gap-2.5 border-b text-[14.5px]"
            >
              <input
                type="radio"
                name="variant"
                className="size-[18px] accent-[var(--acc)]"
                checked={variantId === v.id}
                onChange={() => setVariantId(v.id)}
              />
              {v.name}
              <em className="ml-auto text-mute not-italic">{formatMoney(v.price)}</em>
            </label>
          ))}
        </fieldset>
      )}

      {product.modifierGroups.map((g) => {
        const chosen = selected[g.id] ?? [];
        const full = g.maxSelect > 1 && chosen.length >= g.maxSelect;
        const miss = tried && missing.has(g.id);
        return (
          <fieldset key={g.id} className="mt-5">
            <legend className="mb-1 flex w-full items-center justify-between gap-2 font-semibold">
              {g.name}
              <span
                className={cn(
                  'rounded-full bg-sunk px-2 py-0.5 text-xs font-semibold text-mute',
                  miss && 'bg-acc-soft text-acc',
                )}
              >
                {modifierRuleLabel(g.minSelect, g.maxSelect)}
              </span>
            </legend>
            {g.options.map((o) => {
              const checked = chosen.includes(o.id);
              const disabled = !o.isAvailable || (full && !checked);
              return (
                <label
                  key={o.id}
                  className={cn(
                    'flex min-h-11 cursor-pointer items-center gap-2.5 border-b text-[14.5px]',
                    disabled && 'cursor-not-allowed opacity-50',
                  )}
                >
                  <input
                    type={g.maxSelect === 1 ? 'radio' : 'checkbox'}
                    name={`group-${g.id}`}
                    className="size-[18px] accent-[var(--acc)]"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggle(g, o.id)}
                  />
                  {o.name}
                  <em className="ml-auto text-mute not-italic">
                    {!o.isAvailable
                      ? 'Agotado'
                      : Number(o.priceDelta) > 0
                        ? `+${formatMoney(o.priceDelta)}`
                        : ''}
                  </em>
                </label>
              );
            })}
            {miss && (
              <p role="alert" className="mt-1.5 text-[12.5px] text-acc">
                Elegí {g.minSelect === 1 ? 'una opción' : `al menos ${g.minSelect}`} para seguir.
              </p>
            )}
          </fieldset>
        );
      })}

      <label className="mt-5 block">
        <span className="mb-1.5 block font-semibold">
          Nota para la cocina <span className="font-normal text-mute">(opcional)</span>
        </span>
        <Textarea
          rows={2}
          maxLength={NOTES_MAX}
          placeholder="Ej. sin sal"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
    </SheetContent>
  );
}
