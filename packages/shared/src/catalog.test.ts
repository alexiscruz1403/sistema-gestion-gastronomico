import { describe, expect, it } from 'vitest';
import {
  categoryUpdateSchema,
  modifierGroupInputSchema,
  modifierOptionUpdateSchema,
  productUpdateSchema,
  modifierRuleLabel,
  presignSchema,
  priceSchema,
  productInputSchema,
} from './catalog';

const CATEGORY = '0f8fad5b-d9cb-469f-a165-70867728950e';

describe('esquemas del catálogo', () => {
  it('precio: hasta 2 decimales y no negativo', () => {
    expect(priceSchema.safeParse(1234.5).success).toBe(true);
    expect(priceSchema.safeParse(0.1 + 0.2).success).toBe(true);
    expect(priceSchema.safeParse(10.123).success).toBe(false);
    expect(priceSchema.safeParse(-1).success).toBe(false);
  });

  it('producto: completa defaults y normaliza la descripción vacía', () => {
    const p = productInputSchema.parse({
      categoryId: CATEGORY,
      name: '  Flan  ',
      description: '',
      basePrice: 4800,
      prepTimeMinutes: 3,
    });
    expect(p).toMatchObject({
      name: 'Flan',
      description: null,
      isAvailable: true,
      variants: [],
      modifierGroupIds: [],
    });
  });

  it('producto con variantes: exactamente una por defecto y sin repetidas', () => {
    const base = { categoryId: CATEGORY, name: 'Pizza', basePrice: 0, prepTimeMinutes: 18 };
    const ok = productInputSchema.safeParse({
      ...base,
      variants: [
        { name: 'Chica', price: 7200 },
        { name: 'Grande', price: 9800, isDefault: true },
      ],
    });
    expect(ok.success).toBe(true);

    const none = productInputSchema.safeParse({ ...base, variants: [{ name: 'Chica', price: 1 }] });
    expect(none.success).toBe(false);

    const dup = productInputSchema.safeParse({
      ...base,
      variants: [
        { name: 'Chica', price: 1, isDefault: true },
        { name: 'chica', price: 2 },
      ],
    });
    expect(dup.success).toBe(false);
  });

  it('grupo: máximo no menor que el mínimo y suficientes opciones', () => {
    const opts = [{ name: 'A' }, { name: 'B' }];
    expect(
      modifierGroupInputSchema.safeParse({ name: 'X', minSelect: 0, maxSelect: 2, options: opts })
        .success,
    ).toBe(true);
    expect(
      modifierGroupInputSchema.safeParse({ name: 'X', minSelect: 2, maxSelect: 1, options: opts })
        .success,
    ).toBe(false);
    expect(
      modifierGroupInputSchema.safeParse({ name: 'X', minSelect: 3, maxSelect: 3, options: opts })
        .success,
    ).toBe(false);
  });

  it('los esquemas de edición no completan defaults', () => {
    expect(productUpdateSchema.parse({ name: 'X' })).toEqual({ name: 'X' });
    expect(categoryUpdateSchema.parse({ description: '' })).toEqual({ description: null });
    expect(modifierOptionUpdateSchema.parse({ isAvailable: false })).toEqual({
      isAvailable: false,
    });
  });

  it('regla del grupo en palabras', () => {
    expect(modifierRuleLabel(1, 1)).toBe('Obligatorio · elegí 1');
    expect(modifierRuleLabel(0, 3)).toBe('Opcional · hasta 3');
    expect(modifierRuleLabel(2, 2)).toBe('Obligatorio · elegí 2');
  });

  it('subida: solo imágenes de hasta 5 MB', () => {
    const base = { kind: 'product', entityId: CATEGORY } as const;
    expect(
      presignSchema.safeParse({ ...base, contentType: 'image/webp', size: 1000 }).success,
    ).toBe(true);
    expect(presignSchema.safeParse({ ...base, contentType: 'image/gif', size: 1000 }).success).toBe(
      false,
    );
    expect(
      presignSchema.safeParse({ ...base, contentType: 'image/png', size: 6 * 1024 * 1024 }).success,
    ).toBe(false);
  });
});
