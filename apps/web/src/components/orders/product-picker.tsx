'use client';

import { type MenuProduct, type PublicMenu, fromPriceCents } from '@gastro/shared';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ProductForm } from '@/components/menu/product-sheet';
import { formatCents } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type NewLine } from '@/stores/cart-store';
import { isSimpleProduct, simpleLine } from './draft-lines';

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/**
 * Buscador de productos de la carta para el personal: un toque agrega los simples; los que tienen
 * variantes o adicionales abren el mismo detalle que ve el cliente.
 */
export function ProductPicker({
  menu,
  onAdd,
  compact,
}: {
  menu: PublicMenu;
  onAdd: (line: NewLine) => void;
  compact?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [open, setOpen] = useState<MenuProduct | null>(null);

  const products = useMemo(() => {
    const q = normalize(query.trim());
    return menu.categories
      .filter((c) => q || !categoryId || c.id === categoryId)
      .flatMap((c) => c.products)
      .filter((p) => !q || normalize(p.name).includes(q));
  }, [menu, query, categoryId]);

  const pick = (p: MenuProduct) => (isSimpleProduct(p) ? onAdd(simpleLine(p)) : setOpen(p));

  return (
    <div>
      <label className="relative block">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mute"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar producto"
          aria-label="Buscar producto"
          className="pl-9"
        />
      </label>
      {!compact && (
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Categoría">
          {[{ id: null, name: 'Todas' }, ...menu.categories].map((c) => (
            <button
              key={c.id ?? 'all'}
              type="button"
              aria-pressed={categoryId === c.id}
              onClick={() => setCategoryId(c.id)}
              className={cn(
                'rounded-full bg-sunk px-3 py-1.5 text-[13px] font-medium text-mute',
                categoryId === c.id && 'bg-ink text-panel',
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}
      <ul
        className={cn(
          'mt-3 grid gap-2',
          compact ? 'grid-cols-1' : 'grid-cols-[repeat(auto-fill,minmax(160px,1fr))]',
        )}
      >
        {products.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              disabled={!p.isAvailable}
              onClick={() => pick(p)}
              className={cn(
                'flex w-full flex-col items-start rounded-lg bg-panel p-3 text-left shadow-[inset_0_0_0_1px_var(--line)] transition-[transform,background-color] duration-150 active:scale-[0.98] disabled:opacity-50 [@media(hover:hover)]:hover:bg-sunk',
                compact && 'flex-row items-center justify-between gap-3',
              )}
            >
              <span className="leading-tight font-semibold">{p.name}</span>
              <span className={cn('text-[13px] text-mute', !compact && 'mt-1')}>
                {p.isAvailable ? (
                  <>
                    {p.variants.length > 1 && 'desde '}
                    {formatCents(fromPriceCents(p))}
                  </>
                ) : (
                  'No disponible'
                )}
              </span>
            </button>
          </li>
        ))}
        {products.length === 0 && (
          <li className="py-6 text-center text-sm text-mute">No hay productos con ese nombre.</li>
        )}
      </ul>

      <Dialog open={Boolean(open)} onOpenChange={(o) => !o && setOpen(null)}>
        {open && (
          <ProductForm
            key={open.id}
            product={open}
            onAdd={(line) => {
              onAdd(line);
              setOpen(null);
            }}
          />
        )}
      </Dialog>
    </div>
  );
}
