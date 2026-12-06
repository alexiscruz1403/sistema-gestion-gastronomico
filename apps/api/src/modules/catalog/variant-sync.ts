/**
 * Plan para reemplazar las variantes de un producto sin perder las que ya existen: las que
 * vienen con id se actualizan, las nuevas se crean y las que faltan se desactivan (los pedidos
 * viejos las siguen referenciando). El orden de la lista define sort_order.
 */
export interface VariantPayload {
  id?: string;
  name: string;
  price: number;
  isDefault: boolean;
}

export interface VariantSyncPlan {
  update: (VariantPayload & { id: string; sortOrder: number })[];
  create: (Omit<VariantPayload, 'id'> & { sortOrder: number })[];
  deactivate: string[];
}

export function planVariantSync(
  existingIds: readonly string[],
  input: readonly VariantPayload[],
): VariantSyncPlan {
  const existing = new Set(existingIds);
  const plan: VariantSyncPlan = { update: [], create: [], deactivate: [] };
  const kept = new Set<string>();

  input.forEach((v, sortOrder) => {
    if (v.id && existing.has(v.id) && !kept.has(v.id)) {
      kept.add(v.id);
      plan.update.push({ ...v, id: v.id, sortOrder });
    } else {
      const { id: _ignored, ...rest } = v;
      plan.create.push({ ...rest, sortOrder });
    }
  });
  plan.deactivate = existingIds.filter((id) => !kept.has(id));
  return plan;
}
