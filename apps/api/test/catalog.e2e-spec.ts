import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type Seeded,
  type TestContext,
  createTestApp,
  seedRestaurant,
  wipeRestaurant,
} from './fixtures';

const SLUG = 'e2e-catalog';
const OTHER = 'e2e-catalog-other';

describe('catálogo (e2e)', () => {
  let ctx: TestContext;
  let s: Seeded;
  let other: Seeded;

  beforeAll(async () => {
    ctx = await createTestApp();
    s = await seedRestaurant(ctx, SLUG);
    other = await seedRestaurant(ctx, OTHER);
  });

  afterAll(async () => {
    await wipeRestaurant(ctx.prisma, SLUG);
    await wipeRestaurant(ctx.prisma, OTHER);
    await ctx.app.close();
  });

  it('ABM de categorías con orden y protección de las que tienen productos', async () => {
    const { http } = ctx;
    const a = await http
      .post('/api/v1/categories')
      .set(s.as.ADMIN)
      .send({ name: ' Pizzas ' })
      .expect(201);
    expect(a.body).toMatchObject({ name: 'Pizzas', sortOrder: 0, isActive: true, productCount: 0 });
    const b = await http.post('/api/v1/categories').set(s.as.ADMIN).send({ name: 'Postres' });
    expect(b.body.sortOrder).toBe(1);

    await http.post('/api/v1/categories').set(s.as.CASHIER).send({ name: 'X' }).expect(403);
    await http.post('/api/v1/categories').set(s.as.ADMIN).send({ name: '' }).expect(400);

    const reordered = await http
      .put('/api/v1/categories/order')
      .set(s.as.ADMIN)
      .send({ ids: [b.body.id, a.body.id] })
      .expect(200);
    expect(reordered.body.map((c: { name: string }) => c.name)).toEqual(['Postres', 'Pizzas']);

    // Otro restaurante no ve ni toca estas categorías
    await http
      .patch(`/api/v1/categories/${a.body.id}`)
      .set(other.as.ADMIN)
      .send({ name: 'Hack' })
      .expect(404);

    await http
      .post('/api/v1/products')
      .set(s.as.ADMIN)
      .send({ categoryId: a.body.id, name: 'Muzza', basePrice: 7200, prepTimeMinutes: 15 })
      .expect(201);
    const blocked = await http
      .delete(`/api/v1/categories/${a.body.id}`)
      .set(s.as.ADMIN)
      .expect(409);
    expect(blocked.body.message).toMatch(/Tiene 1 producto/);

    await http.delete(`/api/v1/categories/${b.body.id}`).set(s.as.ADMIN).expect(204);
  });

  it('producto con variantes y adicionales; edición parcial y disponibilidad', async () => {
    const { http } = ctx;
    const cat = await http.post('/api/v1/categories').set(s.as.ADMIN).send({ name: 'Minutas' });
    const group = await http
      .post('/api/v1/modifier-groups')
      .set(s.as.ADMIN)
      .send({
        name: 'Guarnición',
        minSelect: 1,
        maxSelect: 1,
        options: [{ name: 'Papas' }, { name: 'Puré', priceDelta: 500 }],
      })
      .expect(201);
    expect(group.body.options).toHaveLength(2);
    expect(group.body.options[1]).toMatchObject({ priceDelta: '500.00', isAvailable: true });

    const created = await http
      .post('/api/v1/products')
      .set(s.as.ADMIN)
      .send({
        categoryId: cat.body.id,
        name: 'Milanesa',
        description: 'Con guarnición',
        basePrice: 10000,
        prepTimeMinutes: 20,
        variants: [
          { name: 'Simple', price: 10000, isDefault: true },
          { name: 'Napolitana', price: 12500.5 },
        ],
        modifierGroupIds: [group.body.id],
      })
      .expect(201);
    const product = created.body;
    expect(product.variants.map((v: { price: string }) => v.price)).toEqual([
      '10000.00',
      '12500.50',
    ]);
    expect(product.modifierGroupIds).toEqual([group.body.id]);

    // Sin variante por defecto: 400
    await http
      .patch(`/api/v1/products/${product.id}`)
      .set(s.as.ADMIN)
      .send({ variants: [{ name: 'Sola', price: 1 }] })
      .expect(400);

    // PATCH parcial: no toca variantes ni grupos
    const renamed = await http
      .patch(`/api/v1/products/${product.id}`)
      .set(s.as.ADMIN)
      .send({ name: 'Milanesa de ternera' })
      .expect(200);
    expect(renamed.body.variants).toHaveLength(2);
    expect(renamed.body.modifierGroupIds).toEqual([group.body.id]);
    expect(renamed.body.description).toBe('Con guarnición');

    // Reemplazo de variantes: conserva la existente por id, desactiva la otra
    const keep = product.variants[1];
    const replaced = await http
      .patch(`/api/v1/products/${product.id}`)
      .set(s.as.ADMIN)
      .send({
        variants: [
          { id: keep.id, name: 'Napo', price: 13000, isDefault: true },
          { name: 'Suiza', price: 14000 },
        ],
        modifierGroupIds: [],
      })
      .expect(200);
    expect(replaced.body.variants.map((v: { name: string }) => v.name)).toEqual(['Napo', 'Suiza']);
    expect(replaced.body.variants[0].id).toBe(keep.id);
    expect(replaced.body.modifierGroupIds).toEqual([]);

    // Variante suelta: borrar la de por defecto promueve otra
    const afterDelete = await http
      .delete(`/api/v1/variants/${keep.id}`)
      .set(s.as.ADMIN)
      .expect(200);
    expect(afterDelete.body.variants).toEqual([
      expect.objectContaining({ name: 'Suiza', isDefault: true }),
    ]);

    // Disponibilidad: caja y cocina sí, mozo no
    await http
      .patch(`/api/v1/products/${product.id}/availability`)
      .set(s.as.WAITER)
      .send({ isAvailable: false })
      .expect(403);
    const off = await http
      .patch(`/api/v1/products/${product.id}/availability`)
      .set(s.as.COOK)
      .send({ isAvailable: false })
      .expect(200);
    expect(off.body.isAvailable).toBe(false);

    const unavailable = await http
      .get('/api/v1/products?available=false')
      .set(s.as.CASHIER)
      .expect(200);
    expect(unavailable.body.map((p: { name: string }) => p.name)).toContain('Milanesa de ternera');
    const search = await http.get('/api/v1/products?q=TERNERA').set(s.as.WAITER).expect(200);
    expect(search.body).toHaveLength(1);
    expect(search.body[0]).toMatchObject({ variantCount: 1, fromPrice: '14000.00' });

    await http.delete(`/api/v1/products/${product.id}`).set(s.as.ADMIN).expect(204);
    await http.get(`/api/v1/products/${product.id}`).set(s.as.ADMIN).expect(404);
  });

  it('grupos: reglas, opciones y permisos de caja', async () => {
    const { http } = ctx;
    await http
      .post('/api/v1/modifier-groups')
      .set(s.as.ADMIN)
      .send({ name: 'Mal', minSelect: 2, maxSelect: 1, options: [{ name: 'A' }, { name: 'B' }] })
      .expect(400);

    const g = await http
      .post('/api/v1/modifier-groups')
      .set(s.as.ADMIN)
      .send({
        name: 'Extras',
        minSelect: 0,
        maxSelect: 2,
        options: [{ name: 'Huevo', priceDelta: 1200 }],
      })
      .expect(201);
    const huevo = g.body.options[0];

    const withMore = await http
      .post(`/api/v1/modifier-groups/${g.body.id}/options`)
      .set(s.as.ADMIN)
      .send({ name: 'Cheddar', priceDelta: 1500 })
      .expect(201);
    expect(withMore.body.options.map((o: { name: string }) => o.name)).toEqual([
      'Huevo',
      'Cheddar',
    ]);

    // Caja: solo disponibilidad
    await http
      .patch(`/api/v1/modifier-options/${huevo.id}`)
      .set(s.as.CASHIER)
      .send({ priceDelta: 1 })
      .expect(403);
    const toggled = await http
      .patch(`/api/v1/modifier-options/${huevo.id}`)
      .set(s.as.CASHIER)
      .send({ isAvailable: false })
      .expect(200);
    expect(toggled.body.options[0]).toMatchObject({ isAvailable: false, priceDelta: '1200.00' });

    // Reemplazo de opciones manteniendo una por id
    const edited = await http
      .patch(`/api/v1/modifier-groups/${g.body.id}`)
      .set(s.as.ADMIN)
      .send({
        maxSelect: 3,
        options: [{ id: huevo.id, name: 'Huevo frito', priceDelta: 1300 }, { name: 'Panceta' }],
      })
      .expect(200);
    expect(edited.body).toMatchObject({ maxSelect: 3 });
    expect(edited.body.options.map((o: { name: string }) => o.name)).toEqual([
      'Huevo frito',
      'Panceta',
    ]);
    expect(edited.body.options[0].id).toBe(huevo.id);

    const list = await http.get('/api/v1/modifier-groups').set(s.as.COOK).expect(200);
    expect(list.body.some((x: { id: string }) => x.id === g.body.id)).toBe(true);
    await http.get('/api/v1/modifier-groups').set(s.as.WAITER).expect(403);

    await http.delete(`/api/v1/modifier-groups/${g.body.id}`).set(s.as.ADMIN).expect(204);
  });

  it('ajustes de la carta del restaurante', async () => {
    const { http } = ctx;
    await http.get('/api/v1/restaurant').set(s.as.CASHIER).expect(403);
    const res = await http
      .patch('/api/v1/restaurant')
      .set(s.as.ADMIN)
      .send({ hideUnavailableProducts: true })
      .expect(200);
    expect(res.body).toMatchObject({ slug: SLUG, hideUnavailableProducts: true });
  });
});
