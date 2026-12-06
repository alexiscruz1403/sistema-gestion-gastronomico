import { describe, expect, it } from 'vitest';
import { type PricedProduct, fromPriceCents, unitPriceCents, validateSelection } from './pricing';

const milanesa: PricedProduct = {
  basePrice: '14200.00',
  isAvailable: true,
  variants: [],
  modifierGroups: [
    {
      id: 'g-guarn',
      name: 'Guarnición',
      minSelect: 1,
      maxSelect: 1,
      options: [
        { id: 'papas', name: 'Papas', priceDelta: '0.00', isAvailable: true },
        { id: 'pure', name: 'Puré', priceDelta: '0.00', isAvailable: false },
      ],
    },
    {
      id: 'g-extras',
      name: 'Extras',
      minSelect: 0,
      maxSelect: 2,
      options: [
        { id: 'huevo', name: 'Huevo', priceDelta: '1200.00', isAvailable: true },
        { id: 'muzza', name: 'Muzza', priceDelta: '1500.50', isAvailable: true },
        { id: 'provenzal', name: 'Provenzal', priceDelta: '900.00', isAvailable: true },
      ],
    },
  ],
};

const pizza: PricedProduct = {
  basePrice: '7200.00',
  isAvailable: true,
  variants: [
    { id: 'chica', name: 'Chica', price: '7200.00', isDefault: false },
    { id: 'grande', name: 'Grande', price: '9800.00', isDefault: true },
  ],
  modifierGroups: [],
};

describe('precio unitario', () => {
  it('suma base y recargos en centavos', () => {
    expect(unitPriceCents(milanesa, { modifierOptionIds: ['papas', 'huevo', 'muzza'] })).toBe(
      1_690_050,
    );
  });

  it('la variante reemplaza al precio base', () => {
    expect(unitPriceCents(pizza, { variantId: 'grande', modifierOptionIds: [] })).toBe(980_000);
  });

  it('desde: el menor precio entre variantes', () => {
    expect(fromPriceCents(pizza)).toBe(720_000);
    expect(fromPriceCents(milanesa)).toBe(1_420_000);
  });
});

describe('validación de la selección', () => {
  it('acepta una selección correcta', () => {
    expect(validateSelection(milanesa, { modifierOptionIds: ['papas', 'huevo'] })).toEqual([]);
  });

  it('exige el mínimo de un grupo obligatorio', () => {
    expect(validateSelection(milanesa, { modifierOptionIds: [] })).toEqual([
      { code: 'GROUP_MIN', groupId: 'g-guarn', min: 1 },
    ]);
  });

  it('respeta el máximo y rechaza opciones ajenas, repetidas o no disponibles', () => {
    const codes = validateSelection(milanesa, {
      modifierOptionIds: ['pure', 'huevo', 'muzza', 'provenzal', 'huevo', 'otra'],
    }).map((i) => i.code);
    expect(codes).toEqual(
      expect.arrayContaining([
        'OPTION_UNAVAILABLE',
        'OPTION_DUPLICATED',
        'OPTION_INVALID',
        'GROUP_MAX',
      ]),
    );
  });

  it('pide variante si el producto tiene y la rechaza si no tiene', () => {
    expect(validateSelection(pizza, { modifierOptionIds: [] })).toEqual([
      { code: 'VARIANT_REQUIRED' },
    ]);
    expect(validateSelection(pizza, { variantId: 'x', modifierOptionIds: [] })).toEqual([
      { code: 'VARIANT_INVALID' },
    ]);
    expect(
      validateSelection(milanesa, { variantId: 'chica', modifierOptionIds: ['papas'] }),
    ).toEqual([{ code: 'VARIANT_INVALID' }]);
  });

  it('marca el producto no disponible', () => {
    expect(
      validateSelection(
        { ...pizza, isAvailable: false },
        { variantId: 'chica', modifierOptionIds: [] },
      ),
    ).toEqual([{ code: 'PRODUCT_UNAVAILABLE' }]);
  });
});
