import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { REFRESH_COOKIE_NAME } from '@gastro/shared';
import * as argon2 from 'argon2';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { setupApp } from '../src/setup-app';

const PASSWORD = 'clave-de-test-123';
const SLUG = 'e2e-auth';

function refreshCookie(res: request.Response): string {
  const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
  const cookie = raw?.find((c) => c.startsWith(`${REFRESH_COOKIE_NAME}=`));
  if (!cookie) throw new Error('La respuesta no trae cookie de refresh');
  return cookie.split(';')[0]!;
}

describe('auth (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    http = request(app.getHttpServer());

    await prisma.restaurant.deleteMany({ where: { slug: SLUG } }).catch(() => undefined);
    await prisma.user.deleteMany({ where: { email: { endsWith: '@e2e.test' } } });
    await prisma.branch.deleteMany({ where: { restaurant: { slug: SLUG } } });
    await prisma.restaurant.deleteMany({ where: { slug: SLUG } });

    const passwordHash = await argon2.hash(PASSWORD);
    const restaurant = await prisma.restaurant.create({ data: { name: 'E2E', slug: SLUG } });
    const branch = await prisma.branch.create({
      data: { restaurantId: restaurant.id, name: 'Centro', slug: 'centro' },
    });
    await prisma.user.createMany({
      data: [
        {
          restaurantId: restaurant.id,
          email: 'cocina@e2e.test',
          fullName: 'Cocina',
          role: 'COOK',
          passwordHash,
        },
        {
          restaurantId: restaurant.id,
          email: 'baja@e2e.test',
          fullName: 'Baja',
          role: 'CASHIER',
          passwordHash,
          isActive: false,
        },
      ],
    });
    const cook = await prisma.user.findUniqueOrThrow({ where: { email: 'cocina@e2e.test' } });
    await prisma.userBranch.create({ data: { userId: cook.id, branchId: branch.id } });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { endsWith: '@e2e.test' } } });
    await prisma.branch.deleteMany({ where: { restaurant: { slug: SLUG } } });
    await prisma.restaurant.deleteMany({ where: { slug: SLUG } });
    await app.close();
  });

  it('GET /health responde ok', async () => {
    const res = await http.get('/api/v1/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'ok' });
  });

  it('rechaza credenciales inválidas con el formato de error estándar', async () => {
    const res = await http
      .post('/api/v1/auth/login')
      .send({ email: 'cocina@e2e.test', password: 'incorrecta' })
      .expect(401);
    expect(res.body).toEqual({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'El email o la contraseña no coinciden.',
    });
  });

  it('valida el body con Zod', async () => {
    const res = await http.post('/api/v1/auth/login').send({ email: 'no-es-email' }).expect(400);
    expect(res.body.statusCode).toBe(400);
    expect(Array.isArray(res.body.details)).toBe(true);
  });

  it('bloquea usuarios desactivados', async () => {
    await http
      .post('/api/v1/auth/login')
      .send({ email: 'baja@e2e.test', password: PASSWORD })
      .expect(403);
  });

  it('exige token en endpoints privados', async () => {
    await http.get('/api/v1/auth/me').expect(401);
  });

  it('login → me → refresh rotativo → logout', async () => {
    const login = await http
      .post('/api/v1/auth/login')
      .send({ email: '  COCINA@e2e.test ', password: PASSWORD })
      .expect(200);
    expect(login.body.user).toMatchObject({ email: 'cocina@e2e.test', role: 'COOK' });
    expect(login.body.user.branches).toHaveLength(1);
    const cookie1 = refreshCookie(login);
    expect(login.headers['set-cookie']?.[0]).toMatch(/HttpOnly/);

    const me = await http
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);
    expect(me.body.fullName).toBe('Cocina');

    const refreshed = await http.post('/api/v1/auth/refresh').set('Cookie', cookie1).expect(200);
    const cookie2 = refreshCookie(refreshed);
    expect(cookie2).not.toBe(cookie1);
    expect(typeof refreshed.body.accessToken).toBe('string');

    // Reuso inmediato (dos pestañas a la vez): se rechaza pero no cierra las otras sesiones.
    await http.post('/api/v1/auth/refresh').set('Cookie', cookie1).expect(401);
    const stillValid = await http.post('/api/v1/auth/refresh').set('Cookie', cookie2).expect(200);
    const cookie2b = refreshCookie(stillValid);

    // Reuso tardío de un token rotado: se asume robo y se revocan todas las sesiones.
    await prisma.refreshToken.updateMany({
      where: { revokedAt: { not: null }, user: { email: 'cocina@e2e.test' } },
      data: { revokedAt: new Date(Date.now() - 60_000) },
    });
    await http.post('/api/v1/auth/refresh').set('Cookie', cookie1).expect(401);
    await http.post('/api/v1/auth/refresh').set('Cookie', cookie2b).expect(401);

    const again = await http
      .post('/api/v1/auth/login')
      .send({ email: 'cocina@e2e.test', password: PASSWORD })
      .expect(200);
    const cookie3 = refreshCookie(again);
    await http.post('/api/v1/auth/logout').set('Cookie', cookie3).expect(204);
    await http.post('/api/v1/auth/refresh').set('Cookie', cookie3).expect(401);
  });

  it('cambia la contraseña y valida la actual', async () => {
    const login = await http
      .post('/api/v1/auth/login')
      .send({ email: 'cocina@e2e.test', password: PASSWORD })
      .expect(200);
    const auth = { Authorization: `Bearer ${login.body.accessToken}` };

    await http
      .patch('/api/v1/auth/me/password')
      .set(auth)
      .send({ currentPassword: 'mal', newPassword: 'otra-clave-larga' })
      .expect(401);
    await http
      .patch('/api/v1/auth/me/password')
      .set(auth)
      .set('Cookie', refreshCookie(login))
      .send({ currentPassword: PASSWORD, newPassword: 'otra-clave-larga' })
      .expect(204);
    await http
      .post('/api/v1/auth/login')
      .send({ email: 'cocina@e2e.test', password: 'otra-clave-larga' })
      .expect(200);
  });
});
