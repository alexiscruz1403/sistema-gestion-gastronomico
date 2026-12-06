import {
  type OrderItemInputParsed,
  type OrderItemIssue,
  type PricedProduct,
  toCents,
  unitPriceCents,
  validateSelection,
} from '@gastro/shared';

/**
 * Cotización de ítems en el servidor (SPEC §6.3, RF-ORD-08). Función pura: recibe los productos ya
 * cargados de la base y devuelve las líneas con su snapshot de nombre y precio, o los problemas.
 */

export interface CatalogProduct extends PricedProduct {
  id: string;
  name: string;
  prepTimeMinutes: number;
}

export interface PricedLine {
  productId: string;
  variantId: string | null;
  productName: string;
  variantName: string | null;
  unitPriceCents: number;
  quantity: number;
  subtotalCents: number;
  notes: string | null;
  modifiers: { modifierOptionId: string; name: string; priceDeltaCents: number }[];
}

export type PricingResult =
  | { ok: true; lines: PricedLine[]; subtotalCents: number; estimatedMinutes: number }
  | { ok: false; issues: OrderItemIssue[] };

export function priceOrderItems(
  products: readonly CatalogProduct[],
  items: readonly OrderItemInputParsed[],
): PricingResult {
  const byId = new Map(products.map((p) => [p.id, p]));
  const issues: OrderItemIssue[] = [];
  const lines: PricedLine[] = [];

  items.forEach((item, index) => {
    const product = byId.get(item.productId);
    if (!product) {
      issues.push({ index, productId: item.productId, code: 'PRODUCT_NOT_FOUND' });
      return;
    }
    const selection = {
      variantId: item.variantId ?? null,
      modifierOptionIds: item.modifierOptionIds,
    };
    const problems = validateSelection(product, selection);
    if (problems.length > 0) {
      for (const p of problems) issues.push({ index, productId: item.productId, code: p.code });
      return;
    }
    const unit = unitPriceCents(product, selection);
    const options = product.modifierGroups.flatMap((g) => g.options);
    lines.push({
      productId: product.id,
      variantId: selection.variantId,
      productName: product.name,
      variantName: product.variants.find((v) => v.id === selection.variantId)?.name ?? null,
      unitPriceCents: unit,
      quantity: item.quantity,
      subtotalCents: unit * item.quantity,
      notes: item.notes ?? null,
      modifiers: item.modifierOptionIds.map((id) => {
        const o = options.find((opt) => opt.id === id)!;
        return { modifierOptionId: o.id, name: o.name, priceDeltaCents: toCents(o.priceDelta) };
      }),
    });
  });

  if (issues.length > 0) return { ok: false, issues };
  return {
    ok: true,
    lines,
    subtotalCents: lines.reduce((sum, l) => sum + l.subtotalCents, 0),
    estimatedMinutes: Math.max(0, ...items.map((i) => byId.get(i.productId)?.prepTimeMinutes ?? 0)),
  };
}
