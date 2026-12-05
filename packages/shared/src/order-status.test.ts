import { describe, expect, it } from 'vitest';
import { OrderStatus } from './enums';
import { ALLOWED_TRANSITIONS, canTransition, isFinalStatus } from './order-status';

describe('máquina de estados del pedido', () => {
  it('permite el camino feliz completo', () => {
    expect(canTransition('PENDING', 'CONFIRMED')).toBe(true);
    expect(canTransition('CONFIRMED', 'PREPARING')).toBe(true);
    expect(canTransition('PREPARING', 'READY')).toBe(true);
    expect(canTransition('READY', 'DELIVERED')).toBe(true);
  });

  it('rechaza saltos y retrocesos', () => {
    expect(canTransition('PENDING', 'READY')).toBe(false);
    expect(canTransition('READY', 'PREPARING')).toBe(false);
    expect(canTransition('READY', 'CANCELLED')).toBe(false);
  });

  it('los estados finales no tienen salida', () => {
    expect(isFinalStatus('DELIVERED')).toBe(true);
    expect(isFinalStatus('CANCELLED')).toBe(true);
    expect(isFinalStatus('PREPARING')).toBe(false);
  });

  it('define transiciones para todos los estados', () => {
    expect(Object.keys(ALLOWED_TRANSITIONS).sort()).toEqual(Object.values(OrderStatus).sort());
  });
});
