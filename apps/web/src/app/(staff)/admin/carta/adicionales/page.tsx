'use client';

import { modifierRuleLabel } from '@gastro/shared';
import { ListPlus, Pencil, Plus } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorBanner, Loading } from '@/components/ui/states';
import { useModifierGroups } from '@/lib/catalog';
import { formatMoney } from '@/lib/format';

export default function ModifierGroupsPage() {
  const { data: groups, isPending, error } = useModifierGroups();
  if (isPending) return <Loading />;
  if (error) return <ErrorBanner error={error} />;

  const newButton = (
    <Button asChild>
      <Link href="/admin/carta/adicionales/nuevo">
        <Plus aria-hidden />
        Nuevo grupo
      </Link>
    </Button>
  );

  if (groups.length === 0) {
    return (
      <EmptyState icon={ListPlus} title="Todavía no hay adicionales" action={newButton}>
        Un grupo junta opciones que el cliente elige, como &quot;Guarnición&quot; o
        &quot;Extras&quot;, con su regla y su recargo.
      </EmptyState>
    );
  }

  return (
    <section className="max-w-[860px]">
      <div className="mb-4 flex justify-end">{newButton}</div>
      <div className="overflow-x-auto rounded-xl bg-panel shadow-mise">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-mute">
            <tr className="border-b">
              <th className="px-3 py-2.5 font-semibold">Grupo</th>
              <th className="px-3 py-2.5 font-semibold">Regla</th>
              <th className="px-3 py-2.5 font-semibold">Opciones</th>
              <th className="px-3 py-2.5 text-right font-semibold">Usado en</th>
              <th className="w-12" />
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.id} className="border-b last:border-b-0">
                <td className="px-3 py-2.5 font-semibold">{g.name}</td>
                <td className="px-3 py-2.5 whitespace-nowrap text-mute">
                  {modifierRuleLabel(g.minSelect, g.maxSelect)}
                </td>
                <td className="max-w-[280px] px-3 py-2.5 text-mute">
                  {g.options.map((o, i) => (
                    <span key={o.id}>
                      {i > 0 && ', '}
                      {o.name}
                      {Number(o.priceDelta) > 0 && ` +${formatMoney(o.priceDelta)}`}
                      {!o.isAvailable && (
                        <Badge className="ml-1 text-[11px]" tone="plain">
                          no disp.
                        </Badge>
                      )}
                    </span>
                  ))}
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap">
                  {g.products.length} prod.
                </td>
                <td className="px-2 py-1.5 text-right">
                  <Button asChild variant="ghost" size="icon" className="size-9">
                    <Link href={`/admin/carta/adicionales/${g.id}`} aria-label={`Editar ${g.name}`}>
                      <Pencil aria-hidden />
                    </Link>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
