import { type CreatedPublicOrder, type OrderDetail, type PublicOrder } from '@gastro/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type Seeded,
  type TestContext,
  createTestApp,
  seedRestaurant,
  wipeRestaurant,
} from './fixtures';

const SLUG = 'e2e-orders';

describe('pedidos (e2e)', () => {
  let ctx: TestContext;
  let s: Seeded;
  let qrToken: string;
  let tableId: string;
  let pizzaId: string;
  let grandeId: string;
  let burgerId: string;
  let cheddarId: string;
  let agotadoId: string;
  let otherBranchQr: string;

  const takeaway = (items: unknown[]) => ({
    branchId: s.branchId,
    type: 'TAKEAWAY',
    customerName: 'Ana',
    customerPhone: '11 5555-0000',
    items,
  });

  beforeAll(async () => {
    ctx = await createTestApp();
    s = await seedRestaurant(ctx, SLUG);
    const { prisma } = ctx;
    const table = await prisma.table.create({
      data: { branchId: s.branchId, areaId: s.areaId, label: '7', qrToken: 'e2e-orders-qr-7' },
    });
    qrToken = table.qrToken;
    tableId = table.id;

    const other = await prisma.branch.create({
      data: { restaurantId: s.restaurantId, name: 'Otra', slug: 'otra' },
    });
    const otherArea = await prisma.diningArea.create({ data: { branchId: other.id, name: 'S' } });
    otherBranchQr = (
      await prisma.table.create({
        data: { branchId: other.id, areaId: otherArea.id, label: '1', qrToken: 'e2e-orders-qr-x' },
      })
    ).qrToken;

    const cat = await prisma.category.create({
      data: { restaurantId: s.restaurantId, name: 'Comidas' },
    });
    const extras = await prisma.modifierGroup.create({
      data: {
        restaurantId: s.restaurantId,
        name: 'Extras',
        minSelect: 0,
        maxSelect: 1,
        options: {
          create: [
            { name: 'Cheddar', priceDelta: 1500, sortOrder: 0 },
            { name: 'Panceta', priceDelta: 2000, sortOrder: 1 },
          ],
        },
      },
      include: { options: true },
    });
    cheddarId = extras.options[0]!.id;

    const pizza = await prisma.product.create({
      data: {
        restaurantId: s.restaurantId,
        categoryId: cat.id,
        name: 'Muzzarella',
        basePrice: 9000,
        prepTimeMinutes: 20,
        variants: {
          create: [
            { name: 'Chica', price: 9000, sortOrder: 0 },
            { name: 'Grande', price: 14200, isDefault: true, sortOrder: 1 },
          ],
        },
      },
      include: { variants: true },
    });
    pizzaId = pizza.id;
    grandeId = pizza.variants.find((v) => v.name === 'Grande')!.id;

    burgerId = (
      await prisma.product.create({
        data: {
          restaurantId: s.restaurantId,
          categoryId: cat.id,
          name: 'Hamburguesa',
          basePrice: 10000,
          prepTimeMinutes: 15,
          modifierGroups: { create: { groupId: extras.id } },
        },
      })
    ).id;
    agotadoId = (
      await prisma.product.create({
        data: {
          restaurantId: s.restaurantId,
          categoryId: cat.id,
          name: 'Tortilla',
          basePrice: 8000,
          isAvailable: false,
        },
      })
    ).id;
  });

  afterAll(async () => {
    await wipeRestaurant(ctx.prisma, SLUG);
    await ctx.app.close();
  });

  describe('alta del cliente', () => {
    it('crea un pedido de mesa por QR con el precio calculado en el servidor', async () => {
      const res = await ctx.http
        .post('/api/v1/public/orders')
        .send({
          branchId: s.branchId,
          type: 'DINE_IN',
          qrToken,
          // Campos que el cliente no controla: se ignoran.
          total: 1,
          items: [
            { productId: pizzaId, variantId: grandeId, quantity: 2, unitPrice: 1 },
            { productId: burgerId, modifierOptionIds: [cheddarId], quantity: 1, notes: 'sin sal' },
          ],
        })
        .expect(201);
      const body = res.body as CreatedPublicOrder;
      expect(body.status).toBe('PENDING');
      expect(body.total).toBe('39900.00');
      expect(body.pickupCode).toMatch(/^[A-HJKMNP-Z2-9]{4}$/);

      const order = await ctx.prisma.order.findUniqueOrThrow({
        where: { trackingToken: body.trackingToken },
        include: { items: { include: { modifiers: true } }, statusHistory: true },
      });
      expect(order).toMatchObject({ type: 'DINE_IN', source: 'QR', tableId });
      expect(
        order.items.map((i) => [i.productName, i.variantName, i.unitPrice.toFixed(2)]),
      ).toEqual([
        ['Muzzarella', 'Grande', '14200.00'],
        ['Hamburguesa', null, '11500.00'],
      ]);
      expect(order.items[1]!.modifiers[0]).toMatchObject({ name: 'Cheddar' });
      expect(order.statusHistory).toHaveLength(1);
      expect(order.statusHistory[0]).toMatchObject({ fromStatus: null, toStatus: 'PENDING' });
    });

    it('auto-confirma los pedidos QR si el restaurante lo configuró', async () => {
      await ctx.prisma.restaurant.update({
        where: { id: s.restaurantId },
        data: { autoConfirmQrOrders: true },
      });
      const res = await ctx.http
        .post('/api/v1/public/orders')
        .send({
          branchId: s.branchId,
          type: 'DINE_IN',
          qrToken,
          items: [{ productId: burgerId, quantity: 1 }],
        })
        .expect(201);
      expect(res.body.status).toBe('CONFIRMED');
      await ctx.prisma.restaurant.update({
        where: { id: s.restaurantId },
        data: { autoConfirmQrOrders: false },
      });
    });

    it('crea un pedido online para retirar', async () => {
      const res = await ctx.http
        .post('/api/v1/public/orders')
        .send(takeaway([{ productId: burgerId, quantity: 1 }]))
        .expect(201);
      const order = await ctx.prisma.order.findUniqueOrThrow({
        where: { trackingToken: res.body.trackingToken },
      });
      expect(order).toMatchObject({
        type: 'TAKEAWAY',
        source: 'ONLINE',
        tableId: null,
        customerName: 'Ana',
        customerPhone: '11 5555-0000',
      });
    });

    it('rechaza productos no disponibles y selecciones inválidas con el detalle por línea', async () => {
      const res = await ctx.http
        .post('/api/v1/public/orders')
        .send(
          takeaway([
            { productId: burgerId, quantity: 1 },
            { productId: agotadoId, quantity: 1 },
            { productId: pizzaId, quantity: 1 },
          ]),
        )
        .expect(409);
      expect(res.body.details).toEqual([
        { index: 1, productId: agotadoId, code: 'PRODUCT_UNAVAILABLE' },
        { index: 2, productId: pizzaId, code: 'VARIANT_REQUIRED' },
      ]);

      const max = await ctx.http
        .post('/api/v1/public/orders')
        .send(
          takeaway([
            {
              productId: burgerId,
              quantity: 1,
              modifierOptionIds: [
                cheddarId,
                (
                  await ctx.prisma.modifierOption.findFirstOrThrow({
                    where: { name: 'Panceta', group: { restaurantId: s.restaurantId } },
                  })
                ).id,
              ],
            },
          ]),
        )
        .expect(409);
      expect(max.body.details[0].code).toBe('GROUP_MAX');
    });

    it('valida mesa, datos de retiro y sucursal', async () => {
      await ctx.http
        .post('/api/v1/public/orders')
        .send({
          branchId: s.branchId,
          type: 'DINE_IN',
          qrToken: otherBranchQr,
          items: [{ productId: burgerId, quantity: 1 }],
        })
        .expect(404);
      await ctx.http
        .post('/api/v1/public/orders')
        .send({
          branchId: s.branchId,
          type: 'TAKEAWAY',
          items: [{ productId: burgerId, quantity: 1 }],
        })
        .expect(400);
      await ctx.prisma.branch.update({
        where: { id: s.branchId },
        data: { acceptsTakeaway: false },
      });
      await ctx.http
        .post('/api/v1/public/orders')
        .send(takeaway([{ productId: burgerId, quantity: 1 }]))
        .expect(409);
      await ctx.prisma.branch.update({
        where: { id: s.branchId },
        data: { acceptsTakeaway: true },
      });
    });

    it('numera correlativo por día sin duplicados bajo concurrencia', async () => {
      const before = await ctx.prisma.orderCounter.findFirst({ where: { branchId: s.branchId } });
      const results = await Promise.all(
        Array.from({ length: 6 }, () =>
          ctx.http
            .post('/api/v1/public/orders')
            .send(takeaway([{ productId: burgerId, quantity: 1 }])),
        ),
      );
      const numbers = results.map((r) => r.body.orderNumber as number).sort((a, b) => a - b);
      const start = (before?.lastNumber ?? 0) + 1;
      expect(numbers).toEqual(Array.from({ length: 6 }, (_, i) => start + i));
    });
  });

  describe('seguimiento público', () => {
    it('muestra el pedido sin datos sensibles y permite cancelarlo solo si está pendiente', async () => {
      const created = await ctx.http
        .post('/api/v1/public/orders')
        .send(takeaway([{ productId: pizzaId, variantId: grandeId, quantity: 1 }]))
        .expect(201);
      const token = created.body.trackingToken as string;

      const res = await ctx.http.get(`/api/v1/public/orders/${token}`).expect(200);
      const order = res.body as PublicOrder;
      expect(order).toMatchObject({ status: 'PENDING', total: '14200.00', estimatedMinutes: 20 });
      expect(order).not.toHaveProperty('customerPhone');
      expect(order).not.toHaveProperty('id');

      const cancelled = await ctx.http.post(`/api/v1/public/orders/${token}/cancel`).expect(200);
      expect(cancelled.body).toMatchObject({
        status: 'CANCELLED',
        cancelReason: 'Cancelado por el cliente.',
      });
      await ctx.http.post(`/api/v1/public/orders/${token}/cancel`).expect(409);
    });

    it('responde 404 a tokens inexistentes o mal formados', async () => {
      await ctx.http.get('/api/v1/public/orders/no-es-un-token').expect(404);
      await ctx.http.get('/api/v1/public/orders/7c1e4f1a-4c36-4c1f-9e8f-1a2b3c4d5e6f').expect(404);
    });
  });

  describe('personal', () => {
    let orderId: string;

    it('crea un pedido de mostrador que nace confirmado', async () => {
      const res = await ctx.http
        .post(`/api/v1/branches/${s.branchId}/orders`)
        .set(s.as.CASHIER)
        .send({ type: 'DINE_IN', tableId, items: [{ productId: burgerId, quantity: 2 }] })
        .expect(201);
      const order = res.body as OrderDetail;
      orderId = order.id;
      expect(order).toMatchObject({ status: 'CONFIRMED', source: 'STAFF', total: '20000.00' });
      expect(order.confirmedAt).not.toBeNull();
      expect(order.table).toMatchObject({ label: '7' });
      expect(order.history).toHaveLength(1);

      await ctx.http
        .post(`/api/v1/branches/${s.branchId}/orders`)
        .set(s.as.COOK)
        .send({ type: 'TAKEAWAY', items: [{ productId: burgerId, quantity: 1 }] })
        .expect(403);
    });

    it('modifica ítems y recalcula el total', async () => {
      const res = await ctx.http
        .patch(`/api/v1/orders/${orderId}/items`)
        .set(s.as.CASHIER)
        .send({
          items: [
            { productId: burgerId, quantity: 1, modifierOptionIds: [cheddarId] },
            { productId: pizzaId, variantId: grandeId, quantity: 1 },
          ],
        })
        .expect(200);
      expect(res.body.total).toBe('25700.00');
      expect(res.body.items).toHaveLength(2);
    });

    it('aplica la máquina de estados y los permisos por rol', async () => {
      const url = `/api/v1/orders/${orderId}/status`;
      await ctx.http.patch(url).set(s.as.CASHIER).send({ status: 'PREPARING' }).expect(403);
      await ctx.http.patch(url).set(s.as.COOK).send({ status: 'READY' }).expect(409);
      const prep = await ctx.http
        .patch(url)
        .set(s.as.COOK)
        .send({ status: 'PREPARING' })
        .expect(200);
      expect(prep.body.preparingAt).not.toBeNull();

      await ctx.http
        .patch(`/api/v1/orders/${orderId}/items`)
        .set(s.as.CASHIER)
        .send({ items: [{ productId: burgerId, quantity: 1 }] })
        .expect(409);
      await ctx.http
        .post(`/api/v1/orders/${orderId}/cancel`)
        .set(s.as.CASHIER)
        .send({ reason: 'El cliente se fue' })
        .expect(403);

      await ctx.http.patch(url).set(s.as.COOK).send({ status: 'READY' }).expect(200);
      const done = await ctx.http
        .patch(url)
        .set(s.as.WAITER)
        .send({ status: 'DELIVERED' })
        .expect(200);
      expect(done.body.history.map((h: { toStatus: string }) => h.toStatus)).toEqual([
        'CONFIRMED',
        'PREPARING',
        'READY',
        'DELIVERED',
      ]);
    });

    it('cancela con motivo y registra el historial', async () => {
      const created = await ctx.http
        .post(`/api/v1/branches/${s.branchId}/orders`)
        .set(s.as.CASHIER)
        .send({
          type: 'TAKEAWAY',
          customerName: 'Beto',
          items: [{ productId: burgerId, quantity: 1 }],
        })
        .expect(201);
      await ctx.http
        .post(`/api/v1/orders/${created.body.id}/cancel`)
        .set(s.as.CASHIER)
        .send({ reason: '' })
        .expect(400);
      const res = await ctx.http
        .post(`/api/v1/orders/${created.body.id}/cancel`)
        .set(s.as.CASHIER)
        .send({ reason: 'Pedido duplicado' })
        .expect(200);
      expect(res.body).toMatchObject({ status: 'CANCELLED', cancelReason: 'Pedido duplicado' });
      expect(res.body.history.at(-1)).toMatchObject({
        toStatus: 'CANCELLED',
        note: 'Pedido duplicado',
      });
      await ctx.http
        .patch(`/api/v1/orders/${created.body.id}/status`)
        .set(s.as.ADMIN)
        .send({ status: 'CONFIRMED' })
        .expect(409);
    });

    it('lista paginada con filtros y alcance por rol', async () => {
      const page = await ctx.http
        .get(`/api/v1/branches/${s.branchId}/orders?limit=3&page=1`)
        .set(s.as.ADMIN)
        .expect(200);
      expect(page.body.data).toHaveLength(3);
      expect(page.body.meta).toMatchObject({ page: 1, limit: 3 });
      expect(page.body.meta.total).toBeGreaterThan(10);
      const dates = page.body.data.map((o: { createdAt: string }) => o.createdAt);
      expect([...dates].sort().reverse()).toEqual(dates);

      const pending = await ctx.http
        .get(`/api/v1/branches/${s.branchId}/orders?status=PENDING,CONFIRMED&type=TAKEAWAY`)
        .set(s.as.CASHIER)
        .expect(200);
      expect(
        pending.body.data.every(
          (o: { status: string; type: string }) =>
            ['PENDING', 'CONFIRMED'].includes(o.status) && o.type === 'TAKEAWAY',
        ),
      ).toBe(true);

      const waiter = await ctx.http
        .get(`/api/v1/branches/${s.branchId}/orders`)
        .set(s.as.WAITER)
        .expect(200);
      expect(waiter.body.meta.total).toBe(0);

      await ctx.http
        .get(`/api/v1/branches/${s.branchId}/orders?status=NOPE`)
        .set(s.as.ADMIN)
        .expect(400);
    });

    it('no expone pedidos de otro restaurante', async () => {
      const other = await seedRestaurant(ctx, 'e2e-orders-other');
      try {
        await ctx.http.get(`/api/v1/orders/${orderId}`).set(other.as.ADMIN).expect(404);
        await ctx.http.get(`/api/v1/branches/${s.branchId}/orders`).set(other.as.ADMIN).expect(404);
      } finally {
        await wipeRestaurant(ctx.prisma, 'e2e-orders-other');
      }
    });
  });
});
