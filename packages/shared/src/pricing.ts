import { type MenuProduct } from './catalog';

/**
 * Cálculo de precios (SPEC §6.3). Se trabaja en centavos enteros para no acumular errores de
 * punto flotante. Lo usan el carrito (para mostrar) y la API (que es la que manda).
 */

export function toCents(amount: string | number): number {
  return Math.round(Number(amount) * 100);
}

export function fromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** Lo mínimo de un producto que hace falta para validar y calcular un ítem. */
export type PricedProduct = Pick<
  MenuProduct,
  'basePrice' | 'isAvailable' | 'variants' | 'modifierGroups'
>;

export interface Selection {
  variantId?: string | null;
  modifierOptionIds: readonly string[];
}

export type SelectionIssue =
  | { code: 'PRODUCT_UNAVAILABLE' }
  | { code: 'VARIANT_REQUIRED' }
  | { code: 'VARIANT_INVALID' }
  | { code: 'OPTION_INVALID'; optionId: string }
  | { code: 'OPTION_UNAVAILABLE'; optionId: string }
  | { code: 'OPTION_DUPLICATED'; optionId: string }
  | { code: 'GROUP_MIN'; groupId: string; min: number }
  | { code: 'GROUP_MAX'; groupId: string; max: number };

/** Devuelve los problemas de una selección; lista vacía = válida. */
export function validateSelection(product: PricedProduct, sel: Selection): SelectionIssue[] {
  const issues: SelectionIssue[] = [];
  if (!product.isAvailable) issues.push({ code: 'PRODUCT_UNAVAILABLE' });

  if (product.variants.length > 0) {
    if (!sel.variantId) issues.push({ code: 'VARIANT_REQUIRED' });
    else if (!product.variants.some((v) => v.id === sel.variantId)) {
      issues.push({ code: 'VARIANT_INVALID' });
    }
  } else if (sel.variantId) {
    issues.push({ code: 'VARIANT_INVALID' });
  }

  const seen = new Set<string>();
  const perGroup = new Map<string, number>();
  for (const optionId of sel.modifierOptionIds) {
    if (seen.has(optionId)) {
      issues.push({ code: 'OPTION_DUPLICATED', optionId });
      continue;
    }
    seen.add(optionId);
    const group = product.modifierGroups.find((g) => g.options.some((o) => o.id === optionId));
    const option = group?.options.find((o) => o.id === optionId);
    if (!group || !option) {
      issues.push({ code: 'OPTION_INVALID', optionId });
      continue;
    }
    if (!option.isAvailable) issues.push({ code: 'OPTION_UNAVAILABLE', optionId });
    perGroup.set(group.id, (perGroup.get(group.id) ?? 0) + 1);
  }

  for (const g of product.modifierGroups) {
    const count = perGroup.get(g.id) ?? 0;
    if (count < g.minSelect) issues.push({ code: 'GROUP_MIN', groupId: g.id, min: g.minSelect });
    if (count > g.maxSelect) issues.push({ code: 'GROUP_MAX', groupId: g.id, max: g.maxSelect });
  }
  return issues;
}

/** Precio unitario en centavos: (variante ?? base) + Σ recargos. Ignora ids desconocidos. */
export function unitPriceCents(product: PricedProduct, sel: Selection): number {
  const variant = sel.variantId ? product.variants.find((v) => v.id === sel.variantId) : undefined;
  let cents = toCents(variant ? variant.price : product.basePrice);
  const options = product.modifierGroups.flatMap((g) => g.options);
  for (const id of new Set(sel.modifierOptionIds)) {
    const option = options.find((o) => o.id === id);
    if (option) cents += toCents(option.priceDelta);
  }
  return cents;
}

/** Precio más bajo que puede tener el producto (para "desde $"). */
export function fromPriceCents(product: Pick<PricedProduct, 'basePrice' | 'variants'>): number {
  if (product.variants.length === 0) return toCents(product.basePrice);
  return Math.min(...product.variants.map((v) => toCents(v.price)));
}
