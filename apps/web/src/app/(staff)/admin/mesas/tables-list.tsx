'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  type DiningArea,
  type DiningTable,
  type TableInput,
  tableInputSchema,
  tableMenuPath,
} from '@gastro/shared';
import {
  Download,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState, ErrorBanner, Loading, errorMessage } from '@/components/ui/states';
import { apiBlob } from '@/lib/api-client';
import {
  useAreas,
  useCreateArea,
  useDeleteTable,
  useRegenerateQr,
  useSaveTable,
} from '@/lib/floor';
import { plural } from '@/lib/format';
import { useSession } from '@/lib/session';

type Editing = { areaId: string; table?: DiningTable };

export function TablesList() {
  const { data: user } = useSession();
  const branch = user?.branches[0];
  const areas = useAreas(branch?.id);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [qrFor, setQrFor] = useState<DiningTable | null>(null);
  const [deleting, setDeleting] = useState<DiningTable | null>(null);
  const remove = useDeleteTable();

  if (!branch) {
    return <ErrorBanner error={new Error('No tenés una sucursal asignada.')} />;
  }
  if (areas.isPending) return <Loading />;
  if (areas.error) return <ErrorBanner error={areas.error} />;

  const total = areas.data.reduce((n, a) => n + a.tables.length, 0);

  return (
    <section className="max-w-[760px]">
      <header className="mb-5">
        <h1 className="text-3xl tracking-tight">Mesas</h1>
        <p className="text-sm text-mute">
          Sucursal {branch.name} · {plural(total, 'mesa')}. Cada mesa tiene un QR que abre la carta
          asociada a ella.
        </p>
      </header>

      {areas.data.length === 0 ? (
        <NoAreas branchId={branch.id} />
      ) : (
        areas.data.map((area) => (
          <AreaBlock
            key={area.id}
            area={area}
            onAdd={() => setEditing({ areaId: area.id })}
            onEdit={(t) => setEditing({ areaId: area.id, table: t })}
            onQr={setQrFor}
            onDelete={setDeleting}
          />
        ))
      )}

      <TableDialog editing={editing} onClose={() => setEditing(null)} />
      <QrDialog table={qrFor} onClose={() => setQrFor(null)} onRegenerated={setQrFor} />

      <Dialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        {deleting && (
          <DialogContent
            role="alertdialog"
            title={`¿Dar de baja la mesa ${deleting.label}?`}
            description="Su QR deja de funcionar. Si después creás otra mesa con el mismo número, vuelve con el mismo QR."
          >
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Cancelar</Button>
              </DialogClose>
              <Button
                className="bg-bad hover:bg-[color-mix(in_srgb,var(--bad)_88%,#000)]"
                disabled={remove.isPending}
                onClick={() =>
                  remove.mutate(deleting.id, {
                    onSuccess: () => {
                      toast.success(`Mesa ${deleting.label} dada de baja`);
                      setDeleting(null);
                    },
                    onError: (e) => toast.error(errorMessage(e)),
                  })
                }
              >
                Dar de baja
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}

function AreaBlock({
  area,
  onAdd,
  onEdit,
  onQr,
  onDelete,
}: {
  area: DiningArea;
  onAdd: () => void;
  onEdit: (t: DiningTable) => void;
  onQr: (t: DiningTable) => void;
  onDelete: (t: DiningTable) => void;
}) {
  return (
    <div className="mb-6">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-semibold tracking-wide text-mute uppercase">{area.name}</h2>
        <Button size="sm" variant="secondary" onClick={onAdd}>
          <Plus aria-hidden />
          Agregar mesa
        </Button>
      </div>
      {area.tables.length === 0 ? (
        <p className="rounded-lg bg-sunk px-3 py-4 text-sm text-mute">Este salón no tiene mesas.</p>
      ) : (
        <ul className="overflow-hidden rounded-xl bg-panel shadow-mise">
          {area.tables.map((t) => (
            <li
              key={t.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b px-3 py-2 last:border-b-0"
            >
              <span className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-lg bg-sunk font-semibold">
                  {t.label}
                </span>
                <span>
                  <b className="block font-semibold">Mesa {t.label}</b>
                  <span className="flex items-center gap-1 text-xs text-mute">
                    <Users className="size-3.5" aria-hidden />
                    {plural(t.capacity, 'lugar', 'lugares')}
                  </span>
                </span>
              </span>
              <span className="flex">
                <Button variant="ghost" size="sm" onClick={() => onQr(t)}>
                  <QrCode aria-hidden />
                  QR
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9"
                  aria-label={`Editar mesa ${t.label}`}
                  onClick={() => onEdit(t)}
                >
                  <Pencil aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9"
                  aria-label={`Dar de baja la mesa ${t.label}`}
                  onClick={() => onDelete(t)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NoAreas({ branchId }: { branchId: string }) {
  const create = useCreateArea(branchId);
  return (
    <EmptyState
      icon={QrCode}
      title="Todavía no hay salones"
      action={
        <Button
          disabled={create.isPending}
          onClick={() =>
            create.mutate('Salón principal', { onError: (e) => toast.error(errorMessage(e)) })
          }
        >
          <Plus aria-hidden />
          Crear &quot;Salón principal&quot;
        </Button>
      }
    >
      Las mesas se agrupan por salón. El plano visual llega más adelante.
    </EmptyState>
  );
}

function TableDialog({ editing, onClose }: { editing: Editing | null; onClose: () => void }) {
  const save = useSaveTable();
  const table = editing?.table;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TableInput>({
    resolver: zodResolver(tableInputSchema),
    values: { label: table?.label ?? '', capacity: table?.capacity ?? 4 },
  });

  const onSubmit = handleSubmit((body) => {
    if (!editing) return;
    save.mutate(
      { ...body, id: table?.id, areaId: editing.areaId },
      {
        onSuccess: (t) => {
          toast.success(table ? `Mesa ${t.label} guardada` : `Mesa ${t.label} creada`);
          onClose();
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  });

  return (
    <Dialog open={editing !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={table ? `Editar mesa ${table.label}` : 'Nueva mesa'}>
        <form onSubmit={onSubmit} noValidate className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="t-label">Número o nombre</Label>
            <Input
              id="t-label"
              autoFocus
              placeholder="Ej. 12"
              aria-invalid={Boolean(errors.label)}
              {...register('label')}
            />
            <FieldError message={errors.label?.message} />
          </div>
          <div>
            <Label htmlFor="t-cap">Lugares</Label>
            <Input
              id="t-cap"
              type="number"
              inputMode="numeric"
              min={1}
              aria-invalid={Boolean(errors.capacity)}
              {...register('capacity', { valueAsNumber: true })}
            />
            <FieldError message={errors.capacity?.message} />
          </div>
          <DialogFooter className="col-span-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" aria-hidden />}
              {table ? 'Guardar' : 'Crear mesa'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function QrDialog({
  table,
  onClose,
  onRegenerated,
}: {
  table: DiningTable | null;
  onClose: () => void;
  onRegenerated: (t: DiningTable) => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const regenerate = useRegenerateQr();

  useEffect(() => {
    if (!table) return;
    let url: string | null = null;
    let cancelled = false;
    apiBlob(`/tables/${table.id}/qr?format=svg`)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch((e: unknown) => toast.error(errorMessage(e)));
    return () => {
      cancelled = true;
      setSrc(null);
      if (url) URL.revokeObjectURL(url);
    };
  }, [table]);

  async function save(format: 'svg' | 'png') {
    if (!table) return;
    try {
      download(
        await apiBlob(`/tables/${table.id}/qr?format=${format}`),
        `mesa-${table.label}.${format}`,
      );
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Dialog
      open={Boolean(table)}
      onOpenChange={(o) => {
        if (!o) {
          setConfirmRegen(false);
          onClose();
        }
      }}
    >
      {table && (
        <DialogContent
          title={`QR de la mesa ${table.label}`}
          description="Imprimilo y pegalo en la mesa."
        >
          <div className="mt-4 grid aspect-square place-items-center rounded-xl bg-white p-3">
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element -- blob local del QR
              <img src={src} alt={`QR de la mesa ${table.label}`} className="size-full" />
            ) : (
              <Loader2 className="size-5 animate-spin text-mute" aria-label="Generando QR" />
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => void save('png')}>
              <Download aria-hidden />
              PNG
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void save('svg')}>
              <Download aria-hidden />
              SVG
            </Button>
            <Button asChild size="sm" variant="ghost">
              <a href={tableMenuPath(table.qrToken)} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden />
                Abrir carta
              </a>
            </Button>
          </div>
          <div className="mt-4 border-t pt-3">
            {confirmRegen ? (
              <div className="grid gap-2 text-sm">
                <p className="text-mute">
                  El QR impreso deja de funcionar y vas a tener que imprimir el nuevo.
                </p>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setConfirmRegen(false)}>
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    disabled={regenerate.isPending}
                    onClick={() =>
                      regenerate.mutate(table.id, {
                        onSuccess: (t) => {
                          toast.success('QR nuevo generado');
                          setConfirmRegen(false);
                          onRegenerated(t);
                        },
                        onError: (e) => toast.error(errorMessage(e)),
                      })
                    }
                  >
                    Generar QR nuevo
                  </Button>
                </div>
              </div>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setConfirmRegen(true)}>
                <RefreshCw aria-hidden />
                Regenerar QR
              </Button>
            )}
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
