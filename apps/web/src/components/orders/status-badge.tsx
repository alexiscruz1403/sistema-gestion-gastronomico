import { ORDER_STATUS_LABEL, type OrderStatus } from '@gastro/shared';
import { cn } from '@/lib/utils';

/** Colores de estado (DESIGN §4.3). Siempre con texto: el color solo no alcanza. */
const TONE: Record<OrderStatus, string> = {
  PENDING: 'bg-warn/15 text-warn',
  CONFIRMED: 'bg-info/14 text-info',
  PREPARING: 'bg-acc-soft text-acc',
  READY: 'bg-ok/15 text-ok',
  DELIVERED: 'bg-sunk text-mute',
  CANCELLED: 'bg-bad/12 text-bad',
};

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap before:size-1.5 before:rounded-full before:bg-current',
        TONE[status],
        className,
      )}
    >
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}
