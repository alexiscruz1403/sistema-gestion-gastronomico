import { describe, expect, it } from 'vitest';
import { planVariantSync } from './variant-sync';

describe('planVariantSync', () => {
  it('actualiza las existentes, crea las nuevas y desactiva las que faltan', () => {
    const plan = planVariantSync(
      ['a', 'b'],
      [
        { id: 'b', name: 'Grande', price: 9800, isDefault: true },
        { name: 'Familiar', price: 12000, isDefault: false },
      ],
    );
    expect(plan.update).toEqual([
      { id: 'b', name: 'Grande', price: 9800, isDefault: true, sortOrder: 0 },
    ]);
    expect(plan.create).toEqual([
      { name: 'Familiar', price: 12000, isDefault: false, sortOrder: 1 },
    ]);
    expect(plan.deactivate).toEqual(['a']);
  });

  it('un id ajeno o repetido se trata como variante nueva', () => {
    const plan = planVariantSync(
      ['a'],
      [
        { id: 'a', name: 'Chica', price: 1, isDefault: true },
        { id: 'a', name: 'Copia', price: 2, isDefault: false },
        { id: 'zzz', name: 'Ajena', price: 3, isDefault: false },
      ],
    );
    expect(plan.update.map((v) => v.id)).toEqual(['a']);
    expect(plan.create.map((v) => v.name)).toEqual(['Copia', 'Ajena']);
    expect(plan.deactivate).toEqual([]);
  });

  it('una lista vacía desactiva todas', () => {
    expect(planVariantSync(['a', 'b'], []).deactivate).toEqual(['a', 'b']);
  });
});
