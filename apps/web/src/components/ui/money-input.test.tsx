import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { MoneyInput } from './money-input';

function Harness({ initial, onValue }: { initial?: number; onValue: (v?: number) => void }) {
  const [value, setValue] = useState<number | undefined>(initial);
  return (
    <>
      <MoneyInput
        aria-label="Precio"
        value={value}
        onChange={(v) => {
          setValue(v);
          onValue(v);
        }}
      />
      <button type="button" onClick={() => setValue(9800)}>
        reset
      </button>
    </>
  );
}

describe('MoneyInput', () => {
  it('muestra miles mientras se escribe y entrega el número', async () => {
    const onValue = vi.fn();
    const user = userEvent.setup();
    render(<Harness onValue={onValue} />);
    const input = screen.getByRole('textbox', { name: 'Precio' });
    await user.type(input, '14200');
    expect(input).toHaveValue('14.200');
    expect(onValue).toHaveBeenLastCalledWith(14200);
  });

  it('formatea el valor inicial y uno que llega de afuera', async () => {
    const user = userEvent.setup();
    render(<Harness initial={1500} onValue={() => undefined} />);
    const input = screen.getByRole('textbox', { name: 'Precio' });
    expect(input).toHaveValue('1.500');
    await user.click(screen.getByRole('button', { name: 'reset' }));
    expect(input).toHaveValue('9.800');
  });

  it('borrar todo deja el campo vacío', async () => {
    const onValue = vi.fn();
    const user = userEvent.setup();
    render(<Harness initial={1500} onValue={onValue} />);
    await user.clear(screen.getByRole('textbox', { name: 'Precio' }));
    expect(onValue).toHaveBeenLastCalledWith(undefined);
  });
});
