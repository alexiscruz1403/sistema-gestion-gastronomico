import { beforeEach, describe, expect, it } from 'vitest';
import { type NewLine, cartTotals, selectCart, useCart } from './cart-store';

const line = (over: Partial<NewLine> = {}): NewLine => ({
  productId: 'milanesa',
  variantId: null,
  modifierOptionIds: ['papas', 'huevo'],
  quantity: 1,
  notes: '',
  name: 'Milanesa',
  variantName: null,
  modifierNames: ['Papas', 'Huevo'],
  unitPriceCents: 1_540_000,
  ...over,
});

const cart = (branch = 'palermo') => selectCart(branch)(useCart.getState());

describe('carrito', () => {
  beforeEach(() => {
    localStorage.clear();
    useCart.setState({ carts: {} });
  });

  it('suma en la misma línea la misma elección, sin importar el orden de los adicionales', () => {
    const { add } = useCart.getState();
    add('palermo', line());
    add('palermo', line({ modifierOptionIds: ['huevo', 'papas'], quantity: 2 }));
    expect(cart().lines).toHaveLength(1);
    expect(cart().lines[0]!.quantity).toBe(3);
  });

  it('una nota distinta es otra línea', () => {
    const { add } = useCart.getState();
    add('palermo', line());
    add('palermo', line({ notes: ' sin sal ' }));
    expect(cart().lines.map((l) => l.notes)).toEqual(['', 'sin sal']);
  });

  it('calcula cantidad y subtotal', () => {
    const { add } = useCart.getState();
    add('palermo', line({ quantity: 2 }));
    add('palermo', line({ productId: 'flan', modifierOptionIds: [], unitPriceCents: 480_000 }));
    expect(cartTotals(cart().lines)).toEqual({ count: 3, subtotalCents: 3_560_000 });
  });

  it('cantidad 0 quita la línea y hay un tope por línea', () => {
    const { add, setQuantity } = useCart.getState();
    add('palermo', line());
    const key = cart().lines[0]!.key;
    setQuantity('palermo', key, 999);
    expect(cart().lines[0]!.quantity).toBe(50);
    setQuantity('palermo', key, 0);
    expect(cart().lines).toEqual([]);
  });

  it('separa los carritos por sucursal y recuerda la mesa', () => {
    const { add, setTable } = useCart.getState();
    add('palermo', line());
    setTable('palermo', { id: 't12', label: '12', qrToken: 'abc' });
    expect(cart('belgrano').lines).toEqual([]);
    expect(cart().table?.label).toBe('12');
  });

  it('persiste en localStorage', () => {
    useCart.getState().add('palermo', line());
    const stored = JSON.parse(localStorage.getItem('gastro-cart') ?? '{}') as {
      state: { carts: Record<string, { lines: unknown[] }> };
    };
    expect(stored.state.carts.palermo!.lines).toHaveLength(1);
  });
});
