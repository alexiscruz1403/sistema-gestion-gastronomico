'use client';

import {
  ACTIVE_ORDER_STATUSES,
  ORDER_SOURCE_LABEL,
  type OrderStatus,
  type OrderSummary,
} from '@gastro/shared';
import { Plus, Receipt } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { OrderPanel, orderWho } from '@/components/orders/order-panel';
import { StatusBadge } from '@/components/orders/status-badge';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorBanner, Loading } from '@/components/ui/states';
import { formatAgo, formatMoney } from '@/lib/format';
import { OPS_REFRESH_MS, useBranchOrders, useOrder } from '@/lib/orders';
import { useSession } from '@/lib/session';
import { cn } from '@/lib/utils';

const FILTERS: { id: string; label: string; statuses: readonly OrderStatus[] }[] = [
  { id: 'all', label: 'Todos', statuses: ACTIVE_ORDER_STATUSES },
  { id: 'pending', label: 'Por confirmar', statuses: ['PENDING'] },
  { id: 'progress', label: 'En curso', statuses: ['CONFIRMED', 'PREPARING'] },
  { id: 'ready', label: 'Listos', statuses: ['READY'] },
];

const ACTIVE_QUERY = { status: ACTIVE_ORDER_STATUSES.join(','), limit: 100 };

/** Caja: pedidos abiertos de la sucursal, con detalle y acciones (RF-ORD-02/06/07). */
export function Cashier() {
  const { data: user } = useSession();
  const branch = user?.branches[0];
  const router = useRouter();
  const params = useSearchParams();
  const selectedId = params.get('pedido');
  const [filter, setFilter] = useState(FILTERS[0]!.id);
  const [, tick] = useState(0);

  const list = useBranchOrders(branch?.id, ACTIVE_QUERY, { live: true });
  const orders = useMemo(() => list.data?.data ?? [], [list.data]);
  const visible = orders.filter((o) =>
    FILTERS.find((f) => f.id === filter)!.statuses.includes(o.status),
  );
  const selected = useOrder(selectedId, { live: true });

  const select = (id: string | null) =>
    router.replace(id ? `/caja?pedido=${id}` : '/caja', { scroll: false });

  // Aviso de pedidos nuevos (hasta la etapa 3 llegan por el refresco periódico).
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!list.data) return;
    const ids = new Set(orders.map((o) => o.id));
    if (known.current) {
      const fresh = orders.filter((o) => !known.current!.has(o.id) && o.status === 'PENDING');
      for (const o of fresh) toast(`Nuevo pedido #${o.orderNumber}`, { description: orderWho(o) });
    }
    known.current = ids;
  }, [list.data, orders]);

  // "hace N min" se mantiene al día sin esperar al próximo refresco.
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  // J / K para moverse entre pedidos.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select, [role="dialog"]')) return;
      if (e.key !== 'j' && e.key !== 'k') return;
      const i = visible.findIndex((o) => o.id === selectedId);
      const next = e.key === 'j' ? i + 1 : i - 1;
      const o = visible[Math.max(0, Math.min(visible.length - 1, i === -1 ? 0 : next))];
      if (o) select(o.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!user) return <Loading />;

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl tracking-tight">Caja</h1>
        <span className="text-[12.5px] font-medium text-mute">
          Se actualiza cada {OPS_REFRESH_MS / 1000} s
        </span>
        <Button className="ml-auto" asChild>
          <Link href="/caja/nuevo">
            <Plus aria-hidden />
            Nuevo pedido
          </Link>
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)]">
        <div className="min-w-0">
          <div
            className="mb-3 flex flex-wrap rounded-md bg-sunk p-0.5 text-sm"
            role="group"
            aria-label="Filtro"
          >
            {FILTERS.map((f) => {
              const count = orders.filter((o) => f.statuses.includes(o.status)).length;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    'rounded-[7px] px-3 py-1.5 font-medium text-mute transition-colors',
                    filter === f.id && 'bg-panel text-ink shadow-mise',
                  )}
                >
                  {f.label} · {count}
                </button>
              );
            })}
          </div>

          {list.isPending ? (
            <Loading />
          ) : list.isError ? (
            <ErrorBanner error={list.error} />
          ) : visible.length === 0 ? (
            <div className="rounded-xl bg-panel shadow-mise">
              <EmptyState icon={Receipt} title="No hay pedidos acá">
                Los pedidos nuevos aparecen solos.
              </EmptyState>
            </div>
          ) : (
            <ul className="overflow-hidden rounded-xl bg-panel shadow-mise">
              {visible.map((o) => (
                <OrderRow
                  key={o.id}
                  order={o}
                  active={o.id === selectedId}
                  onSelect={() => select(o.id)}
                />
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-faint">Atajos: J y K para moverse entre pedidos.</p>
        </div>

        <aside className="rounded-xl bg-panel p-5 shadow-mise lg:sticky lg:top-4 lg:self-start">
          {!selectedId ? (
            <p className="py-10 text-center text-sm text-mute">
              Elegí un pedido para ver el detalle.
            </p>
          ) : selected.data ? (
            <OrderPanel order={selected.data} role={user.role} />
          ) : selected.isError ? (
            <ErrorBanner error={selected.error} />
          ) : (
            <Loading />
          )}
        </aside>
      </div>
    </section>
  );
}

function OrderRow({
  order: o,
  active,
  onSelect,
}: {
  order: OrderSummary;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <li className="border-b last:border-b-0">
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? 'true' : undefined}
        className={cn(
          'grid w-full grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-sunk',
          active && 'bg-sunk shadow-[inset_3px_0_0_var(--acc)]',
        )}
      >
        <b className="text-lg">#{o.orderNumber}</b>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{orderWho(o)}</span>
          <span className="block truncate text-[13px] text-mute">
            {ORDER_SOURCE_LABEL[o.source]} · {formatAgo(o.createdAt)} · {formatMoney(o.total)}
          </span>
        </span>
        <StatusBadge status={o.status} />
      </button>
    </li>
  );
}
