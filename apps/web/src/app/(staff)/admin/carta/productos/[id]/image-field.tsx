'use client';

import { CircleAlert, ImagePlus, Upload } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/components/ui/states';
import { checkImage, uploadImage } from '@/lib/upload';
import { cn } from '@/lib/utils';

type State =
  { kind: 'idle' } | { kind: 'uploading'; pct: number } | { kind: 'error'; message: string };

/** Foto del producto: sube directo a R2 sin bloquear el resto del formulario. */
export function ImageField({
  productId,
  value,
  onChange,
}: {
  productId: string | undefined;
  value: string | null | undefined;
  onChange: (url: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>({ kind: 'idle' });

  if (!productId) {
    return (
      <div className="grid aspect-[4/3] place-items-center rounded-xl bg-sunk p-4 text-center text-[13px] text-mute shadow-[inset_0_0_0_1px_var(--line2)]">
        <span>
          <ImagePlus className="mx-auto mb-1.5 size-5" aria-hidden />
          Guardá el producto para agregarle una foto.
        </span>
      </div>
    );
  }

  async function onFile(file: File | undefined) {
    if (!file || !productId) return;
    const problem = checkImage(file);
    if (problem) return setState({ kind: 'error', message: problem });
    setState({ kind: 'uploading', pct: 0 });
    try {
      const url = await uploadImage(file, { kind: 'product', entityId: productId }, (pct) =>
        setState({ kind: 'uploading', pct }),
      );
      onChange(url);
      setState({ kind: 'idle' });
    } catch (e) {
      setState({ kind: 'error', message: errorMessage(e, 'No pudimos subir la imagen.') });
    }
  }

  const uploading = state.kind === 'uploading';

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          void onFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {value ? (
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-sunk">
          <Image src={value} alt="Foto del producto" fill sizes="300px" className="object-cover" />
          {uploading && <Progress pct={state.pct} />}
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => input.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void onFile(e.dataTransfer.files[0]);
          }}
          className={cn(
            'relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-xl bg-sunk p-4 text-center text-[13px] text-mute shadow-[inset_0_0_0_1px_var(--line2)] transition-colors hover:bg-[color-mix(in_srgb,var(--sunk)_80%,var(--ink)_5%)]',
            state.kind === 'error' && 'shadow-[inset_0_0_0_1px_var(--bad)]',
          )}
        >
          <span>
            <Upload className="mx-auto mb-1.5 size-5" aria-hidden />
            <b className="block text-ink">
              {uploading ? `Subiendo · ${state.pct}%` : 'Subir foto'}
            </b>
            JPG, PNG o WebP · hasta 5 MB
          </span>
          {uploading && <Progress pct={state.pct} />}
        </button>
      )}
      {state.kind === 'error' && (
        <p role="alert" className="mt-2 flex items-start gap-1.5 text-[12.5px] text-bad">
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {state.message}
        </p>
      )}
      {value && (
        <div className="mt-2 flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={uploading}
            onClick={() => input.current?.click()}
          >
            <Upload aria-hidden />
            Cambiar
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={uploading}
            onClick={() => onChange(null)}
          >
            Quitar
          </Button>
        </div>
      )}
    </div>
  );
}

function Progress({ pct }: { pct: number }) {
  return (
    <span
      className="absolute inset-x-0 bottom-0 h-1 bg-line"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Progreso de la subida"
    >
      <span
        className="block h-full bg-acc transition-[width] duration-150"
        style={{ width: `${pct}%` }}
      />
    </span>
  );
}
