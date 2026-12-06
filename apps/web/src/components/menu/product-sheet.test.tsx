import { type MenuProduct } from '@gastro/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProductSheet } from './product-sheet';

const milanesa: MenuProduct = {
  id: 'mila',
  name: 'Milanesa napolitana',
  description: 'Con jamón y muzzarella',
  basePrice: '14200.00',
  imageUrl: null,
  prepTimeMinutes: 20,
  isAvailable: true,
  variants: [],
  modifierGroups: [
    {
      id: 'g1',
      name: 'Guarnición',
      minSelect: 1,
      maxSelect: 1,
      options: [
        { id: 'papas', name: 'Papas fritas', priceDelta: '0.00', isAvailable: true },
        { id: 'pure', name: 'Puré', priceDelta: '0.00', isAvailable: false },
      ],
    },
    {
      id: 'g2',
      name: 'Extras',
      minSelect: 0,
      maxSelect: 2,
      options: [
        { id: 'huevo', name: 'Huevo frito', priceDelta: '1200.00', isAvailable: true },
        { id: 'muzza', name: 'Extra muzzarella', priceDelta: '1500.00', isAvailable: true },
        { id: 'prov', name: 'Papas provenzal', priceDelta: '900.00', isAvailable: true },
      ],
    },
  ],
};

function setup() {
  const onAdd = vi.fn();
  const onClose = vi.fn();
  render(<ProductSheet product={milanesa} onAdd={onAdd} onClose={onClose} />);
  return { onAdd, onClose, user: userEvent.setup() };
}

describe('ProductSheet', () => {
  it('no agrega sin la guarnición obligatoria y lo avisa', async () => {
    const { onAdd, user } = setup();
    await user.click(screen.getByRole('button', { name: /agregar/i }));
    expect(onAdd).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Elegí una opción para seguir.');
  });

  it('respeta el máximo de extras, las opciones agotadas y calcula el precio', async () => {
    const { onAdd, onClose, user } = setup();
    expect(screen.getByRole('radio', { name: /puré/i })).toBeDisabled();

    await user.click(screen.getByRole('radio', { name: /papas fritas/i }));
    await user.click(screen.getByRole('checkbox', { name: /huevo frito/i }));
    await user.click(screen.getByRole('checkbox', { name: /extra muzzarella/i }));
    expect(screen.getByRole('checkbox', { name: /papas provenzal/i })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Uno más' }));
    await user.type(screen.getByRole('textbox'), 'bien cocida');

    const addButton = screen.getByRole('button', { name: /agregar/i });
    // (14.200 + 1.200 + 1.500) × 2
    expect(addButton).toHaveTextContent(/33\.800/);
    await user.click(addButton);

    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 'mila',
        variantId: null,
        modifierOptionIds: ['papas', 'huevo', 'muzza'],
        quantity: 2,
        notes: 'bien cocida',
        unitPriceCents: 1_690_000,
        modifierNames: ['Papas fritas', 'Huevo frito', 'Extra muzzarella'],
      }),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it('elige la variante por defecto y cambia el precio con la elección', async () => {
    const onAdd = vi.fn();
    const pizza: MenuProduct = {
      ...milanesa,
      id: 'pizza',
      name: 'Muzzarella',
      modifierGroups: [],
      variants: [
        { id: 'chica', name: 'Chica', price: '7200.00', isDefault: false },
        { id: 'grande', name: 'Grande', price: '9800.00', isDefault: true },
      ],
    };
    const user = userEvent.setup();
    render(<ProductSheet product={pizza} onAdd={onAdd} onClose={() => undefined} />);
    expect(screen.getByRole('radio', { name: /grande/i })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: /chica/i }));
    await user.click(screen.getByRole('button', { name: /agregar/i }));
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        variantId: 'chica',
        variantName: 'Chica',
        unitPriceCents: 720_000,
      }),
    );
  });
});
