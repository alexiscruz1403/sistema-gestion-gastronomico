import type { Metadata } from 'next';
import { OrdersHistory } from './orders-history';

export const metadata: Metadata = { title: 'Pedidos' };

export default function Page() {
  return <OrdersHistory />;
}
