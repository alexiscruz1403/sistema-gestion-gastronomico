import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type Seeded,
  type TestContext,
  createTestApp,
  seedRestaurant,
  wipeRestaurant,
} from './fixtures';

const SLUG = 'e2e-floor';

describe('mesas, QR y subidas (e2e)', () => {
  let ctx: TestContext;
  let s: Seeded;

  beforeAll(async () => {
    ctx = await createTestApp();
    s = await seedRestaurant(ctx, SLUG);
  });

  afterAll(async () => {
    await wipeRestaurant(ctx.prisma, SLUG);
    await ctx.app.close();
  });

  it('alta, edición, baja y reactivación de mesas', async () => {
    const { http } = ctx;
    const t10 = await http
      .post(`/api/v1/areas/${s.areaId}/tables`)
      .set(s.as.ADMIN)
      .send({ label: '10', capacity: 4 })
      .expect(201);
    expect(t10.body.qrToken).toMatch(/^[\w-]{16}$/);
    await http
      .post(`/api/v1/areas/${s.areaId}/tables`)
      .set(s.as.ADMIN)
      .send({ label: '2', capacity: 2 })
      .expect(201);
    await http
      .post(`/api/v1/areas/${s.areaId}/tables`)
      .set(s.as.ADMIN)
      .send({ label: '10', capacity: 6 })
      .expect(409);
    await http
      .post(`/api/v1/areas/${s.areaId}/tables`)
      .set(s.as.WAITER)
      .send({ label: '11', capacity: 2 })
      .expect(403);

    const areas = await http
      .get(`/api/v1/branches/${s.branchId}/areas`)
      .set(s.as.WAITER)
      .expect(200);
    expect(areas.body[0].tables.map((t: { label: string }) => t.label)).toEqual(['2', '10']);
    await http.get(`/api/v1/branches/${s.branchId}/areas`).set(s.as.COOK).expect(403);

    await http
      .patch(`/api/v1/tables/${t10.body.id}`)
      .set(s.as.ADMIN)
      .send({ label: '2' })
      .expect(409);

    await http.delete(`/api/v1/tables/${t10.body.id}`).set(s.as.ADMIN).expect(204);
    const back = await http
      .post(`/api/v1/areas/${s.areaId}/tables`)
      .set(s.as.ADMIN)
      .send({ label: '10', capacity: 8 })
      .expect(201);
    expect(back.body).toMatchObject({ id: t10.body.id, capacity: 8, qrToken: t10.body.qrToken });
  });

  it('QR en SVG y PNG, y regeneración', async () => {
    const { http, prisma } = ctx;
    const table = await prisma.table.findFirstOrThrow({
      where: { branchId: s.branchId, label: '2' },
    });

    const svg = await http.get(`/api/v1/tables/${table.id}/qr`).set(s.as.ADMIN).expect(200);
    expect(svg.headers['content-type']).toMatch(/image\/svg\+xml/);
    expect(svg.text ?? svg.body.toString()).toContain('<svg');

    const png = await http
      .get(`/api/v1/tables/${table.id}/qr?format=png`)
      .set(s.as.ADMIN)
      .expect(200);
    expect(png.headers['content-type']).toBe('image/png');
    expect(png.headers['content-disposition']).toContain('mesa-2.png');

    const regenerated = await http
      .post(`/api/v1/tables/${table.id}/qr/regenerate`)
      .set(s.as.ADMIN)
      .expect(200);
    expect(regenerated.body.qrToken).not.toBe(table.qrToken);
    await http.get(`/api/v1/public/qr/${table.qrToken}`).expect(404);
    await http.get(`/api/v1/public/qr/${regenerated.body.qrToken}`).expect(200);
  });

  it('URL prefirmada para la imagen de un producto propio', async () => {
    const { http, prisma } = ctx;
    const category = await prisma.category.create({
      data: { restaurantId: s.restaurantId, name: 'Fotos' },
    });
    const product = await prisma.product.create({
      data: { restaurantId: s.restaurantId, categoryId: category.id, name: 'Flan', basePrice: 1 },
    });
    const body = {
      contentType: 'image/webp',
      size: 200_000,
      kind: 'product',
      entityId: product.id,
    };

    const res = await http.post('/api/v1/uploads/presign').set(s.as.ADMIN).send(body).expect(201);
    expect(res.body.key).toMatch(new RegExp(`^gastronomico/products/${product.id}/.+[.]webp$`));
    expect(res.body.publicUrl).toBe(`https://assets.example.test/${res.body.key}`);
    expect(res.body.uploadUrl).toContain('X-Amz-Signature=');

    await http.post('/api/v1/uploads/presign').set(s.as.CASHIER).send(body).expect(403);
    await http
      .post('/api/v1/uploads/presign')
      .set(s.as.ADMIN)
      .send({ ...body, size: 6 * 1024 * 1024 })
      .expect(400);
    await http
      .post('/api/v1/uploads/presign')
      .set(s.as.ADMIN)
      .send({ ...body, entityId: '0f8fad5b-d9cb-469f-a165-70867728950e' })
      .expect(404);
    await http
      .delete('/api/v1/uploads')
      .set(s.as.ADMIN)
      .send({ key: 'boleteria/products/x.png' })
      .expect(400);
  });
});
