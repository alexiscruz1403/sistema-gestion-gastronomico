import { type PublicMenu } from '@gastro/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MenuView } from '@/components/menu/menu-view';
import { fetchPublic } from '@/lib/server-api';

type Params = Promise<{ restaurant: string; branch: string }>;

function getMenu(restaurant: string, branch: string) {
  return fetchPublic<PublicMenu>(
    `/restaurants/${encodeURIComponent(restaurant)}/branches/${encodeURIComponent(branch)}/menu`,
  );
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { restaurant, branch } = await params;
  const menu = await getMenu(restaurant, branch);
  if (!menu) return { title: 'Carta no encontrada' };
  return {
    title: { absolute: `Carta | ${menu.restaurant.name} ${menu.branch.name}` },
    description: `Mirá la carta de ${menu.restaurant.name} y armá tu pedido.`,
  };
}

/** Carta pública (SSR, se revalida cada 10 s). */
export default async function Page({ params }: { params: Params }) {
  const { restaurant, branch } = await params;
  const menu = await getMenu(restaurant, branch);
  if (!menu) notFound();
  return <MenuView menu={menu} />;
}
