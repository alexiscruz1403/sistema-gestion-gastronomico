'use client';

import { ROLE_HOME, ROLE_LABEL, activeRoute, canAccessRoute, navForRole } from '@gastro/shared';
import {
  BookOpen,
  ChefHat,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  LogOut,
  type LucideIcon,
  QrCode,
  Receipt,
  ShieldX,
  ToggleRight,
  UserRound,
  UtensilsCrossed,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useLogout, useSession } from '@/lib/session';
import { cn } from '@/lib/utils';

const ICONS: Record<string, LucideIcon> = {
  '/admin': LayoutDashboard,
  '/caja': Receipt,
  '/salon': UtensilsCrossed,
  '/cocina': ChefHat,
  '/pedidos': ClipboardList,
  '/admin/carta': BookOpen,
  '/admin/mesas': QrCode,
  '/disponibilidad': ToggleRight,
};

export function StaffShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: user, isPending } = useSession();
  const logout = useLogout();

  useEffect(() => {
    if (!isPending && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [isPending, user, pathname, router]);

  if (!user) {
    return (
      <div className="grid min-h-dvh place-items-center text-mute" role="status">
        <Loader2 className="size-5 animate-spin" aria-label="Cargando" />
      </div>
    );
  }

  const allowed = canAccessRoute(user.role, pathname);
  const branch = user.branches[0];
  const current = activeRoute(pathname)?.href;

  return (
    <div className="grid min-h-dvh grid-cols-1 md:grid-cols-[232px_minmax(0,1fr)]">
      <nav
        aria-label="Secciones"
        className="flex flex-col gap-1 border-b bg-panel p-3 md:border-r md:border-b-0"
      >
        <div className="mb-3 px-2 pt-1">
          <p className="text-sm font-semibold">
            {branch ? `Sucursal ${branch.name}` : 'Sin sucursal'}
          </p>
          <p className="text-xs text-mute">{ROLE_LABEL[user.role]}</p>
        </div>
        <ul className="flex gap-1 overflow-x-auto md:flex-col">
          {navForRole(user.role).map((item) => {
            const Icon = ICONS[item.href] ?? LayoutDashboard;
            const active = item.href === current;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-mute transition-colors hover:bg-sunk hover:text-ink',
                    active && 'bg-sunk text-ink',
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-auto hidden border-t pt-3 md:block">
          <Link
            href="/cuenta"
            className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-sunk"
          >
            <UserRound className="size-[18px] text-mute" aria-hidden />
            <span className="grid">
              <span className="truncate font-medium">{user.fullName}</span>
              <span className="truncate text-xs text-mute">{user.email}</span>
            </span>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className="mt-1 w-full justify-start"
            disabled={logout.isPending}
            onClick={() => logout.mutate(undefined, { onSettled: () => router.replace('/login') })}
          >
            <LogOut aria-hidden />
            Salir
          </Button>
        </div>
      </nav>

      <main className="p-5 sm:p-8">
        {allowed ? (
          children
        ) : (
          <div className="grid min-h-[60vh] place-items-center text-center">
            <div>
              <ShieldX className="mx-auto mb-3 size-8 text-faint" aria-hidden />
              <h1 className="mb-1.5 text-xl">No tenés acceso a esta sección</h1>
              <p className="mb-5 text-sm text-mute">
                Tu rol es {ROLE_LABEL[user.role]}. Si necesitás entrar, hablá con el administrador.
              </p>
              <Button asChild variant="secondary">
                <Link href={ROLE_HOME[user.role]}>Ir a mi pantalla</Link>
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
