import type { Metadata } from 'next';
import { OrderPage } from './order-page';

type Params = Promise<{ id: string }>;

export const metadata: Metadata = { title: 'Pedido' };

export default async function Page({ params }: { params: Params }) {
  return <OrderPage id={(await params).id} />;
}
