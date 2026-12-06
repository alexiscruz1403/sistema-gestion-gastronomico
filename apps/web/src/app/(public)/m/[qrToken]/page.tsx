import { type PublicMenu, type QrResolution } from '@gastro/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MenuView } from '@/components/menu/menu-view';
import { fetchPublic } from '@/lib/server-api';

type Params = Promise<{ qrToken: string }>;

async function load(qrToken: string) {
  const qr = await fetchPublic<QrResolution>(`/qr/${encodeURIComponent(qrToken)}`, 60);
  if (!qr) return null;
  const menu = await fetchPublic<PublicMenu>(
    `/restaurants/${encodeURIComponent(qr.restaurantSlug)}/branches/${encodeURIComponent(qr.branchSlug)}/menu`,
  );
  return menu ? { qr, menu } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const data = await load((await params).qrToken);
  if (!data) return { title: 'QR no válido' };
  return {
    title: { absolute: `Mesa ${data.qr.table.label} | ${data.menu.restaurant.name}` },
    robots: { index: false },
  };
}

/** QR de una mesa: la misma carta, con el pedido asociado a esa mesa (RF-MNU-05). */
export default async function Page({ params }: { params: Params }) {
  const { qrToken } = await params;
  const data = await load(qrToken);
  if (!data) notFound();
  return <MenuView menu={data.menu} table={{ ...data.qr.table, qrToken }} />;
}
