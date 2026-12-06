'use client';

import {
  ORDER_SOURCE_LABEL,
  ORDER_STATUS_LABEL,
  ORDER_TYPE_LABEL,
  type OrderStatus,
  type OrderType,
} from '@gastro/shared';
import { ClipboardList, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useState } from 'react';
import { orderWho } from '@/components/orders/order-panel';
import { StatusBadge } from '@/components/orders/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorBanner, Loading } from '@/components/ui/states';
import { formatDateTime, formatMoney } from '@/lib/format';
import { useBranchOrders } from '@/lib/orders';
import { useSession } from '@/lib/session';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 20;
const selectClass =
  'min-h-10 min-w-0 rounded-md bg-panel px-3 py-2 text-base sm:text-[14.5px] shadow-[inset_0_0_0_1px_var(--line2)] focus:shadow-[inset_0_0_0_1px_var(--acc)] focus:outline-none';

/** Historial básico con paginación (RF-ORD-09). Los filtros avanzados llegan en la etapa 5. */
export function OrdersHistory() {
  const { data: user } = useSession();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [type, setType] = useState<OrderType | ''>('');
  const [q, setQ] = useState('');
  const query = useDeferredValue(q.trim());

  const list = useBranchOrders(user?.branches[0]?.id, {
    page,
    limit: PAGE_SIZE,
    status: status || undefined,
    type: type || undefined,
    q: query || undefined,
  });
  const total = list.data?.meta.total ?? 0;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  return (
    <section>
      <h1 className="mb-1 text-3xl tracking-tight">Pedidos</h1>
      <p className="mb-5 text-mute">
        {user?.role === 'WAITER'
          ? 'Los pedidos que cargaste o atendiste.'
          : user?.role === 'COOK'
            ? 'Los pedidos de hoy.'
            : 'Historial de la sucursal, del más reciente al más antiguo.'}
      </p>

      <div className="mb-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <label className="relative col-span-2 sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mute"
            aria-hidden
          />
          <Input
            type="search"
            value={q}
            onChange={(e) => reset(setQ)(e.target.value)}
            placeholder="N° de pedido o nombre"
            aria-label="Buscar por número o nombre"
            className="pl-9"
          />
        </label>
        <select
          aria-label="Estado"
          value={status}
          onChange={(e) => reset(setStatus)(e.target.value as OrderStatus | '')}
          className={selectClass}
        >
          <option value="">Todos los estados</option>
          {Object.entries(ORDER_STATUS_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Tipo"
          value={type}
          onChange={(e) => reset(setType)(e.target.value as OrderType | '')}
          className={selectClass}
        >
          <option value="">Salón y retiro</option>
          {Object.entries(ORDER_TYPE_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorBanner error={list.error} />
      ) : list.data.data.length === 0 ? (
        <div className="rounded-xl bg-panel shadow-mise">
          <EmptyState icon={ClipboardList} title="No hay pedidos">
            {q || status || type
              ? 'Probá con otros filtros.'
              : 'Todavía no se cargó ningún pedido.'}
          </EmptyState>
        </div>
      ) : (
        <>
          {/* Mobile: tarjetas; la tabla queda para pantallas anchas. */}
          <ul
            className={cn(
              'overflow-hidden rounded-xl bg-panel shadow-mise sm:hidden',
              list.isPlaceholderData && 'opacity-70',
            )}
          >
            {list.data.data.map((o) => (
              <li key={o.id} className="border-b last:border-b-0">
                <Link
                  href={`/pedidos/${o.id}`}
                  className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-sunk"
                >
                  <b className="text-lg">#{o.orderNumber}</b>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{orderWho(o)}</span>
                    <span className="flex flex-wrap gap-x-2.5 text-[13px] text-mute">
                      <span className="tabular-nums">{formatDateTime(o.createdAt)}</span>
                      <span>{ORDER_SOURCE_LABEL[o.source]}</span>
                    </span>
                  </span>
                  <span className="grid justify-items-end gap-1">
                    <StatusBadge status={o.status} />
                    <span className="text-sm tabular-nums">{formatMoney(o.total)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div
            className={cn(
              'hidden overflow-x-auto rounded-xl bg-panel shadow-mise sm:block',
              list.isPlaceholderData && 'opacity-70',
            )}
          >
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b text-[12.5px] text-mute">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    N°
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Hora
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Origen
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Mesa o cliente
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Mozo
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Estado
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right font-semibold">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.data.data.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => router.push(`/pedidos/${o.id}`)}
                    className="cursor-pointer border-b last:border-b-0 hover:bg-sunk"
                  >
                    <td className="px-4 py-2.5 font-bold">
                      <a
                        href={`/pedidos/${o.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          router.push(`/pedidos/${o.id}`);
                        }}
                        className="focus-visible:underline"
                      >
                        #{o.orderNumber}
                      </a>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">
                      {formatDateTime(o.createdAt)}
                    </td>
                    <td className="px-4 py-2.5">{ORDER_SOURCE_LABEL[o.source]}</td>
                    <td className="px-4 py-2.5">{orderWho(o)}</td>
                    <td className="px-4 py-2.5 text-mute">{o.waiter?.fullName ?? '-'}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatMoney(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {total > 0 && (
        <nav className="mt-3 flex items-center gap-2" aria-label="Paginación">
          <span className="mr-auto text-sm text-mute">
            {from}–{to} de {total} pedidos
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={to >= total}
            onClick={() => setPage((p) => p + 1)}
          >
            Siguiente
          </Button>
        </nav>
      )}
    </section>
  );
}
