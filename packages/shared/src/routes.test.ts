import { describe, expect, it } from 'vitest';
import { ROLES } from './enums';
import { ROLE_HOME, activeRoute, canAccessRoute, isStaffPath, navForRole } from './routes';

describe('rutas del panel por rol', () => {
  it('cada rol puede entrar a su pantalla de inicio', () => {
    for (const role of ROLES) {
      expect(canAccessRoute(role, ROLE_HOME[role])).toBe(true);
    }
  });

  it('cocina no entra a caja ni a administración', () => {
    expect(canAccessRoute('COOK', '/caja')).toBe(false);
    expect(canAccessRoute('COOK', '/admin/usuarios')).toBe(false);
  });

  it('subrutas heredan el permiso de la sección', () => {
    expect(canAccessRoute('WAITER', '/salon/mesa/12')).toBe(true);
    expect(canAccessRoute('ADMIN', '/admin/carta')).toBe(true);
  });

  it('cualquier rol entra a su cuenta', () => {
    expect(canAccessRoute('COOK', '/cuenta')).toBe(true);
  });

  it('no confunde prefijos parecidos', () => {
    expect(isStaffPath('/administrar')).toBe(false);
    expect(isStaffPath('/login')).toBe(false);
  });

  it('el menú de cocina muestra cocina, pedidos y disponibilidad', () => {
    expect(navForRole('COOK').map((r) => r.href)).toEqual([
      '/cocina',
      '/pedidos',
      '/disponibilidad',
    ]);
  });

  it('la sección activa es la más específica', () => {
    expect(activeRoute('/admin/carta/productos')?.href).toBe('/admin/carta');
    expect(activeRoute('/admin')?.href).toBe('/admin');
    expect(canAccessRoute('CASHIER', '/admin/carta')).toBe(false);
    expect(canAccessRoute('CASHIER', '/disponibilidad')).toBe(true);
  });
});
