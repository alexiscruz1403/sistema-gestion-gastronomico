import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type Seeded,
  type TestContext,
  createTestApp,
  seedRestaurant,
  wipeRestaurant,
} from './fixtures';

const SLUG = 'e2e-menu';

describe('carta pública (e2e)', () => {
  let ctx: TestContext;
  let s: Seeded;
  let qrToken: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    s = await seedRestaurant(ctx, SLUG);
    const { prisma } = ctx;
    const visible = await prisma.category.create({
      data: { restaurantId: s.restaurantId, name: 'Pizzas', sortOrder: 0 },
    });
    await prisma.category.create({
      data: { restaurantId: s.restaurantId, name: 'Oculta', isActive: false, sortOrder: 1 },
    });
    await prisma.category.create({
      data: { restaurantId: s.restaurantId, name: 'Vacía', sortOrder: 2 },
    });
    const group = await prisma.modifierGroup.create({
      data: {
        restaurantId: s.restaurantId,
        name: 'Extras',
        minSelect: 0,
        maxSelect: 2,
        options: {
          create: [
            { name: 'Aceitunas', priceDelta: 300, sortOrder: 0 },
            { name: 'Anchoas', priceDelta: 900, sortOrder: 1, isAvailable: false },
          ],
        },
      },
    });
    await prisma.product.create({
      data: {
        restaurantId: s.restaurantId,
        categoryId: visible.id,
        name: 'Muzzarella',
        basePrice: 7200,
        sortOrder: 0,
        variants: {
          create: [
            { name: 'Chica', price: 7200, sortOrder: 0 },
            { name: 'Grande', price: 9800, isDefault: true, sortOrder: 1 },
            { name: 'Vieja', price: 1, isActive: false, sortOrder: 2 },
          ],
        },
        modifierGroups: { create: { groupId: group.id } },
      },
    });
    await prisma.product.create({
      data: {
        restaurantId: s.restaurantId,
        categoryId: visible.id,
        name: 'Fugazzeta',
        basePrice: 13500,
        sortOrder: 1,
        isAvailable: false,
      },
    });
    await prisma.product.create({
      data: {
        restaurantId: s.restaurantId,
        categoryId: visible.id,
        name: 'Borrada',
        basePrice: 1,
        isActive: false,
      },
    });
    const table = await prisma.table.create({
      data: {
        branchId: s.branchId,
        areaId: s.areaId,
        label: '12',
        qrToken: `qr-${SLUG}`,
      },
    });
    qrToken = table.qrToken;
  });

  afterAll(async () => {
    await wipeRestaurant(ctx.prisma, SLUG);
    await ctx.app.close();
  });

  const url = `/api/v1/public/restaurants/${SLUG}/branches/centro/menu`;

  it('devuelve solo lo visible, con no disponibles deshabilitados', async () => {
    const res = await ctx.http.get(url).expect(200);
    expect(res.headers['cache-control']).toBe('public, max-age=10');
    expect(res.body.restaurant).toMatchObject({ slug: SLUG, currency: 'ARS' });
    expect(res.body.branch).toMatchObject({ slug: 'centro', isOpen: true });
    expect(res.body.categories.map((c: { name: string }) => c.name)).toEqual(['Pizzas']);
    const [muzza, fuga] = res.body.categories[0].products;
    expect(fuga).toMatchObject({ name: 'Fugazzeta', isAvailable: false });
    expect(muzza.variants.map((v: { name: string }) => v.name)).toEqual(['Chica', 'Grande']);
    expect(muzza.modifierGroups[0].options).toEqual([
      expect.objectContaining({ name: 'Aceitunas', priceDelta: '300.00', isAvailable: true }),
      expect.objectContaining({ name: 'Anchoas', isAvailable: false }),
    ]);
  });

  it('oculta los no disponibles si el restaurante lo configura', async () => {
    await ctx.prisma.restaurant.update({
      where: { slug: SLUG },
      data: { hideUnavailableProducts: true },
    });
    const res = await ctx.http.get(url).expect(200);
    const products = res.body.categories[0].products;
    expect(products.map((p: { name: string }) => p.name)).toEqual(['Muzzarella']);
    expect(products[0].modifierGroups[0].options).toHaveLength(1);
  });

  it('el personal ve la carta completa de su sucursal aunque se oculten los no disponibles', async () => {
    const res = await ctx.http
      .get(`/api/v1/branches/${s.branchId}/menu`)
      .set(s.as.CASHIER)
      .expect(200);
    expect(res.body.categories[0].products[0].modifierGroups[0].options).toHaveLength(2);
    await ctx.http.get(`/api/v1/branches/${s.branchId}/menu`).set(s.as.COOK).expect(403);
    await ctx.http.get(`/api/v1/branches/${s.branchId}/menu`).expect(401);
  });

  it('404 para sucursales que no existen', async () => {
    await ctx.http.get(`/api/v1/public/restaurants/${SLUG}/branches/nada/menu`).expect(404);
  });

  it('resuelve el QR de una mesa', async () => {
    const res = await ctx.http.get(`/api/v1/public/qr/${qrToken}`).expect(200);
    expect(res.body).toEqual({
      restaurantSlug: SLUG,
      branchSlug: 'centro',
      table: { id: expect.any(String), label: '12' },
    });
    await ctx.http.get('/api/v1/public/qr/inexistente').expect(404);
  });
});
