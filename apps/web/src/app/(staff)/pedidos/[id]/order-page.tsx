'use client';

import { ORDER_STATUS_LABEL } from '@gastro/shared';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { OrderPanel } from '@/components/orders/order-panel';
import { Button } from '@/components/ui/button';
import { ErrorBanner, Loading } from '@/components/ui/states';
import { formatDateTime } from '@/lib/format';
import { useOrder } from '@/lib/orders';
import { useSession } from '@/lib/session';

/** Detalle de un pedido con su línea de tiempo de estados. */
export function OrderPage({ id }: { id: string }) {
  const { data: user } = useSession();
  const order = useOrder(id, { live: true });

  return (
    <section>
      <Button variant="ghost" size="sm" className="mb-3 -ml-2" asChild>
        <Link href="/pedidos">
          <ArrowLeft aria-hidden />
          Pedidos
        </Link>
      </Button>
      {order.isError ? (
        <ErrorBanner error={order.error} />
      ) : !order.data || !user ? (
        <Loading />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="rounded-xl bg-panel p-5 shadow-mise">
            <OrderPanel order={order.data} role={user.role} />
          </div>
          <aside className="rounded-xl bg-panel p-5 shadow-mise lg:self-start">
            <h2 className="mb-3 text-[15px] font-semibold">Línea de tiempo</h2>
            <ol className="space-y-3 border-l-2 border-line pl-4">
              {order.data.history.map((h) => (
                <li key={h.id} className="relative">
                  <span
                    aria-hidden
                    className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-acc"
                  />
                  <b className="block text-sm">
                    {h.fromStatus
                      ? ORDER_STATUS_LABEL[h.toStatus]
                      : `Creado como ${ORDER_STATUS_LABEL[h.toStatus].toLowerCase()}`}
                  </b>
                  <span className="flex gap-2.5 text-[13px] text-mute">
                    <span className="tabular-nums">{formatDateTime(h.createdAt)}</span>
                    <span>{h.changedBy?.fullName ?? 'Cliente'}</span>
                  </span>
                  {h.note && <span className="block text-[13px] text-mute italic">{h.note}</span>}
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}
    </section>
  );
}
