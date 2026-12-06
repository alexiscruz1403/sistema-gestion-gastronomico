import { beforeEach, describe, expect, it } from 'vitest';
import { productDraft, productDraftPath } from './product-draft';

describe('borrador de producto', () => {
  beforeEach(() => sessionStorage.clear());

  it('guarda y devuelve el borrador del mismo producto', () => {
    productDraft.save(null, { name: 'Milanesa', basePrice: 14200 });
    expect(productDraft.for(null)?.values.name).toBe('Milanesa');
    expect(productDraft.for('otro')).toBeNull();
    expect(productDraftPath({ productId: null })).toBe('/admin/carta/productos/nuevo');
  });

  it('suma un grupo nuevo sin duplicarlo', () => {
    productDraft.save('p1', { modifierGroupIds: ['g1'] });
    productDraft.addGroup('g2');
    productDraft.addGroup('g2');
    expect(productDraft.for('p1')?.values.modifierGroupIds).toEqual(['g1', 'g2']);
  });

  it('se descarta', () => {
    productDraft.save('p1', { name: 'X' });
    productDraft.clear();
    expect(productDraft.get()).toBeNull();
  });
});
