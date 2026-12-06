'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/admin/carta/productos', label: 'Productos' },
  { href: '/admin/carta/categorias', label: 'Categorías' },
  { href: '/admin/carta/adicionales', label: 'Adicionales' },
];

/** Pestañas de la carta. Los editores (una sola entidad) no las muestran. */
export function CatalogTabs() {
  const pathname = usePathname();
  if (!TABS.some((t) => t.href === pathname)) return null;
  return (
    <header className="mb-5">
      <h1 className="mb-3 text-3xl tracking-tight">Carta</h1>
      <nav aria-label="Secciones de la carta" className="flex gap-1 border-b">
        {TABS.map((t) => {
          const active = t.href === pathname;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                '-mb-px px-2.5 py-2.5 text-sm font-medium text-mute shadow-[inset_0_-2px_0_transparent] transition-colors hover:text-ink',
                active && 'text-ink shadow-[inset_0_-2px_0_var(--ink)]',
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
