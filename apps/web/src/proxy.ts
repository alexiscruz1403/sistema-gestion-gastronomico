import { REFRESH_COOKIE_NAME, isStaffPath } from '@gastro/shared';
import { type NextRequest, NextResponse } from 'next/server';

/**
 * Protege el panel del personal: sin cookie de refresh no hay sesión posible, así que se
 * redirige al login antes de renderizar. El rol se valida en el layout del panel (y en la API).
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (isStaffPath(pathname) && !req.cookies.has(REFRESH_COOKIE_NAME)) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
