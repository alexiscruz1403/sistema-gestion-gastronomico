import { describe, expect, it } from 'vitest';
import { type CatalogProduct, priceOrderItems } from './order-pricing';

const burger: CatalogProduct = {
  id: 'p1',
  name: 'Hamburguesa',
  prepTimeMinutes: 15,
  basePrice: '10000.00',
  isAvailable: true,
  variants: [],
  modifierGroups: [
    {
      id: 'g1',
      name: 'Extras',
      minSelect: 0,
      maxSelect: 2,
      options: [
        { id: 'o1', name: 'Cheddar', priceDelta: '1500.00', isAvailable: true },
        { id: 'o2', name: 'Panceta', priceDelta: '2000.50', isAvailable: false },
      ],
    },
  ],
};

const pizza: CatalogProduct = {
  id: 'p2',
  name: 'Muzzarella',
  prepTimeMinutes: 20,
  basePrice: '0.00',
  isAvailable: true,
  variants: [
    { id: 'v1', name: 'Chica', price: '9000.00', isDefault: true },
    { id: 'v2', name: 'Grande', price: '14200.00', isDefault: false },
  ],
  modifierGroups: [],
};

describe('priceOrderItems', () => {
  it('cotiza variantes y adicionales con snapshot', () => {
    const r = priceOrderItems(
      [burger, pizza],
      [
        { productId: 'p1', modifierOptionIds: ['o1'], quantity: 2, notes: 'sin cebolla' },
        { productId: 'p2', variantId: 'v2', modifierOptionIds: [], quantity: 1, notes: null },
      ],
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lines[0]).toMatchObject({
      productName: 'Hamburguesa',
      unitPriceCents: 1_150_000,
      subtotalCents: 2_300_000,
      notes: 'sin cebolla',
      modifiers: [{ modifierOptionId: 'o1', name: 'Cheddar', priceDeltaCents: 150_000 }],
    });
    expect(r.lines[1]).toMatchObject({ variantName: 'Grande', unitPriceCents: 1_420_000 });
    expect(r.subtotalCents).toBe(3_720_000);
    expect(r.estimatedMinutes).toBe(20);
  });

  it('informa cada línea con problemas y su índice', () => {
    const r = priceOrderItems(
      [burger, pizza],
      [
        { productId: 'p1', modifierOptionIds: ['o2'], quantity: 1, notes: null },
        { productId: 'p2', modifierOptionIds: [], quantity: 1, notes: null },
        { productId: 'nope', modifierOptionIds: [], quantity: 1, notes: null },
      ],
    );
    expect(r).toEqual({
      ok: false,
      issues: [
        { index: 0, productId: 'p1', code: 'OPTION_UNAVAILABLE' },
        { index: 1, productId: 'p2', code: 'VARIANT_REQUIRED' },
        { index: 2, productId: 'nope', code: 'PRODUCT_NOT_FOUND' },
      ],
    });
  });

  it('rechaza un producto no disponible', () => {
    const r = priceOrderItems(
      [{ ...burger, isAvailable: false }],
      [{ productId: 'p1', modifierOptionIds: [], quantity: 1, notes: null }],
    );
    expect(r.ok).toBe(false);
  });
});
