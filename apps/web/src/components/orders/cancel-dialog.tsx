'use client';

import { type OrderDetail } from '@gastro/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { DialogContent } from '@/components/ui/dialog';
import { HoldButton } from '@/components/ui/hold-button';
import { Label } from '@/components/ui/label';
import { errorMessage } from '@/components/ui/states';
import { Textarea } from '@/components/ui/textarea';
import { useCancelOrder } from '@/lib/orders';

const REASONS = [
  'Sin stock de un producto',
  'El cliente pidió cancelar',
  'Pedido duplicado',
  'Otro',
] as const;

/** Cancelar con motivo (RF-ORD-07): elegir el motivo y mantener apretado para confirmar. */
export function CancelDialog({ order, onDone }: { order: OrderDetail; onDone: () => void }) {
  const [reason, setReason] = useState<(typeof REASONS)[number]>(REASONS[0]);
  const [detail, setDetail] = useState('');
  const cancel = useCancelOrder();
  const text =
    reason === 'Otro' ? detail.trim() : [reason, detail.trim()].filter(Boolean).join(': ');
  const valid = text.length >= 3;

  return (
    <DialogContent
      title={`Cancelar pedido #${order.orderNumber}`}
      description="El cliente ve el motivo en el seguimiento."
    >
      <fieldset className="mt-4">
        <legend className="mb-2 text-[13.5px] font-semibold">Motivo</legend>
        <div className="space-y-1.5">
          {REASONS.map((r) => (
            <label
              key={r}
              className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-sunk"
            >
              <input
                type="radio"
                name="reason"
                value={r}
                checked={reason === r}
                onChange={() => setReason(r)}
                className="size-4 accent-[var(--acc)]"
              />
              {r}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-3">
        <Label htmlFor="cancel-detail">
          Detalle {reason !== 'Otro' && <span className="font-normal text-mute">Opcional</span>}
        </Label>
        <Textarea
          id="cancel-detail"
          rows={2}
          maxLength={150}
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
        />
      </div>
      <div className="mt-5 flex justify-end">
        <HoldButton
          disabled={!valid || cancel.isPending}
          onComplete={() =>
            cancel.mutate(
              { id: order.id, reason: text.slice(0, 200) },
              {
                onSuccess: () => {
                  toast.success(`Pedido #${order.orderNumber} cancelado`);
                  onDone();
                },
                onError: (e) => toast.error(errorMessage(e)),
              },
            )
          }
        >
          Mantener para cancelar
        </HoldButton>
      </div>
    </DialogContent>
  );
}
