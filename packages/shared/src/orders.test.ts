import { describe, expect, it } from 'vitest';
import {
  businessDate,
  canCancelOrder,
  canChangeStatus,
  canCustomerCancel,
  canEditOrderItems,
  generatePickupCode,
  nextStatusesFor,
  orderListQuerySchema,
  PICKUP_CODE_ALPHABET,
  publicOrderInputSchema,
  staffOrderInputSchema,
  statusTimestampField,
} from './index';

const UUID = '7c1e4f1a-4c36-4c1f-9e8f-1a2b3c4d5e6f';
const item = { productId: UUID, quantity: 1 };

describe('businessDate', () => {
  it('usa la zona horaria del restaurante, no UTC', () => {
    // 02:30 UTC del 5/12 = 23:30 del 4/12 en Buenos Aires (UTC-3).
    const now = new Date('2026-12-05T02:30:00Z');
    expect(businessDate(now, 'America/Argentina/Buenos_Aires')).toBe('2026-12-04');
    expect(businessDate(now, 'UTC')).toBe('2026-12-05');
  });
});

describe('generatePickupCode', () => {
  it('genera 4 caracteres del alfabeto sin ambiguos', () => {
    let i = 0;
    const code = generatePickupCode((n) => i++ % n);
    expect(code).toBe('ABCD');
    const random = generatePickupCode((n) => Math.floor(Math.random() * n));
    expect(random).toMatch(new RegExp(`^[${PICKUP_CODE_ALPHABET}]{4}$`));
    expect(PICKUP_CODE_ALPHABET).not.toMatch(/[IO01L]/);
  });
});

describe('statusTimestampField', () => {
  it('mapea cada estado a su columna', () => {
    expect(statusTimestampField('PENDING')).toBeNull();
    expect(statusTimestampField('PREPARING')).toBe('preparingAt');
    expect(statusTimestampField('CANCELLED')).toBe('cancelledAt');
  });
});

describe('publicOrderInputSchema', () => {
  it('un pedido de mesa exige el QR', () => {
    const r = publicOrderInputSchema.safeParse({ branchId: UUID, type: 'DINE_IN', items: [item] });
    expect(r.success).toBe(false);
  });

  it('un pedido para retirar exige nombre y teléfono', () => {
    const base = { branchId: UUID, type: 'TAKEAWAY', items: [item] };
    expect(publicOrderInputSchema.safeParse(base).success).toBe(false);
    const ok = publicOrderInputSchema.parse({
      ...base,
      customerName: ' Ana ',
      customerPhone: '+54 11 5555-0000',
    });
    expect(ok.customerName).toBe('Ana');
    expect(ok.items[0]?.modifierOptionIds).toEqual([]);
  });

  it('rechaza pedidos vacíos y cantidades inválidas', () => {
    const base = { branchId: UUID, type: 'DINE_IN', qrToken: 'abc' };
    expect(publicOrderInputSchema.safeParse({ ...base, items: [] }).success).toBe(false);
    expect(
      publicOrderInputSchema.safeParse({ ...base, items: [{ ...item, quantity: 0 }] }).success,
    ).toBe(false);
  });
});

describe('staffOrderInputSchema', () => {
  it('en el salón exige mesa; para llevar no la admite', () => {
    expect(staffOrderInputSchema.safeParse({ type: 'DINE_IN', items: [item] }).success).toBe(false);
    expect(
      staffOrderInputSchema.safeParse({ type: 'TAKEAWAY', tableId: UUID, items: [item] }).success,
    ).toBe(false);
    expect(staffOrderInputSchema.safeParse({ type: 'TAKEAWAY', items: [item] }).success).toBe(true);
  });
});

describe('orderListQuerySchema', () => {
  it('acepta una lista de estados y aplica defaults', () => {
    const q = orderListQuerySchema.parse({ status: 'PENDING,READY', page: '2' });
    expect(q).toMatchObject({ status: ['PENDING', 'READY'], page: 2, limit: 20 });
    expect(orderListQuerySchema.safeParse({ status: 'NOPE' }).success).toBe(false);
  });
});

describe('policies de pedidos', () => {
  it('cocina prepara; caja y mozo confirman y entregan', () => {
    expect(canChangeStatus('COOK', 'CONFIRMED', 'PREPARING')).toBe(true);
    expect(canChangeStatus('COOK', 'PENDING', 'CONFIRMED')).toBe(false);
    expect(canChangeStatus('CASHIER', 'PENDING', 'CONFIRMED')).toBe(true);
    expect(canChangeStatus('CASHIER', 'CONFIRMED', 'PREPARING')).toBe(false);
    expect(canChangeStatus('WAITER', 'READY', 'DELIVERED')).toBe(true);
    expect(canChangeStatus('ADMIN', 'PENDING', 'READY')).toBe(false);
  });

  it('cancelar por status no se permite: va por su propio endpoint', () => {
    expect(canChangeStatus('ADMIN', 'PENDING', 'CANCELLED')).toBe(false);
  });

  it('caja y mozo cancelan hasta confirmado; después solo admin', () => {
    expect(canCancelOrder('CASHIER', 'CONFIRMED')).toBe(true);
    expect(canCancelOrder('CASHIER', 'PREPARING')).toBe(false);
    expect(canCancelOrder('ADMIN', 'PREPARING')).toBe(true);
    expect(canCancelOrder('ADMIN', 'READY')).toBe(false);
    expect(canCancelOrder('COOK', 'PENDING')).toBe(false);
  });

  it('modificar ítems solo antes de la cocina', () => {
    expect(canEditOrderItems('WAITER', 'PENDING')).toBe(true);
    expect(canEditOrderItems('CASHIER', 'PREPARING')).toBe(false);
    expect(canEditOrderItems('COOK', 'CONFIRMED')).toBe(false);
  });

  it('el cliente cancela solo pendientes', () => {
    expect(canCustomerCancel('PENDING')).toBe(true);
    expect(canCustomerCancel('CONFIRMED')).toBe(false);
  });

  it('nextStatusesFor lista solo las transiciones del rol', () => {
    expect(nextStatusesFor('CASHIER', 'PENDING')).toEqual(['CONFIRMED']);
    expect(nextStatusesFor('ADMIN', 'CONFIRMED')).toEqual(['PREPARING']);
    expect(nextStatusesFor('COOK', 'READY')).toEqual([]);
  });
});
