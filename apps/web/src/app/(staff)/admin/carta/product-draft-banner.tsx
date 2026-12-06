'use client';

import { PencilLine } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { productDraft, productDraftPath, useProductDraft } from '@/lib/product-draft';

/** Recuerda, en las pantallas de la carta, que hay un producto con cambios sin guardar. */
export function ProductDraftBanner() {
  const draft = useProductDraft();
  const pathname = usePathname();
  if (!draft) return null;
  const href = productDraftPath(draft);
  if (pathname === href) return null;
  const name = draft.values.name?.trim();

  return (
    <div
      role="status"
      className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-acc/10 px-3.5 py-2.5 text-sm"
    >
      <PencilLine className="size-4 shrink-0 text-acc" aria-hidden />
      <span className="grow">
        {draft.productId ? 'Tenés cambios sin guardar en ' : 'Tenés un producto nuevo sin guardar'}
        {draft.productId && !name && 'un producto'}
        {name && (
          <>
            {draft.productId ? '' : ': '}
            <b className="font-semibold">{name}</b>
          </>
        )}
        .
      </span>
      <Button variant="ghost" size="sm" onClick={() => productDraft.clear()}>
        Descartar
      </Button>
      <Button asChild size="sm">
        <Link href={href}>Volver al producto</Link>
      </Button>
    </div>
  );
}
