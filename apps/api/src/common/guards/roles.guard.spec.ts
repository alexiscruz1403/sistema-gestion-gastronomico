import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { RolesGuard } from './roles.guard';

function context(user: unknown): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

function guardWith(roles: string[] | undefined): RolesGuard {
  const reflector = { getAllAndOverride: () => roles } as unknown as Reflector;
  return new RolesGuard(reflector);
}

describe('RolesGuard', () => {
  it('deja pasar si el endpoint no declara roles', () => {
    expect(guardWith(undefined).canActivate(context(undefined))).toBe(true);
  });

  it('deja pasar si el usuario tiene uno de los roles', () => {
    const user = { sub: '1', role: 'CASHIER', restaurantId: 'r' };
    expect(guardWith(['ADMIN', 'CASHIER']).canActivate(context(user))).toBe(true);
  });

  it('rechaza con 403 si el rol no coincide', () => {
    const user = { sub: '1', role: 'COOK', restaurantId: 'r' };
    expect(() => guardWith(['ADMIN']).canActivate(context(user))).toThrow(ForbiddenException);
  });
});
