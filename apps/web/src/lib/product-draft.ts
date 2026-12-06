import { type ProductInput } from '@gastro/shared';
import { useSyncExternalStore } from 'react';

/**
 * Borrador del editor de producto. Vive en sessionStorage (la pestaña del navegador) para que
 * salir a crear un grupo de adicionales, o a cualquier otra pantalla, no pierda lo cargado.
 * Hay uno solo a la vez: el del último producto con cambios sin guardar.
 */
export interface ProductDraft {
  /** null = producto nuevo. */
  productId: string | null;
  values: Partial<ProductInput>;
}

const KEY = 'gastro-product-draft';
const listeners = new Set<() => void>();
let cache: { raw: string | null; draft: ProductDraft | null } = { raw: null, draft: null };

function read(): ProductDraft | null {
  if (typeof window === 'undefined') return null;
  const raw = sessionStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let draft: ProductDraft | null = null;
    try {
      draft = raw ? (JSON.parse(raw) as ProductDraft) : null;
    } catch {
      draft = null;
    }
    cache = { raw, draft };
  }
  return cache.draft;
}

function write(draft: ProductDraft | null) {
  if (draft) sessionStorage.setItem(KEY, JSON.stringify(draft));
  else sessionStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export const productDraft = {
  get: read,
  /** El borrador de ese producto (o del nuevo, con null), si existe. */
  for(productId: string | null): ProductDraft | null {
    const d = read();
    return d && d.productId === productId ? d : null;
  },
  save(productId: string | null, values: Partial<ProductInput>) {
    write({ productId, values });
  },
  clear() {
    if (read()) write(null);
  },
  /** Suma un grupo recién creado al borrador, para que aparezca elegido al volver. */
  addGroup(groupId: string) {
    const d = read();
    if (!d) return;
    const ids = d.values.modifierGroupIds ?? [];
    if (!ids.includes(groupId)) {
      write({ ...d, values: { ...d.values, modifierGroupIds: [...ids, groupId] } });
    }
  },
};

export function productDraftPath(d: Pick<ProductDraft, 'productId'>): string {
  return `/admin/carta/productos/${d.productId ?? 'nuevo'}`;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useProductDraft(): ProductDraft | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
