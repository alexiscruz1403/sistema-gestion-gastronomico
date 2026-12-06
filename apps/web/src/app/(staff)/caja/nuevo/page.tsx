import type { Metadata } from 'next';
import { CounterOrder } from './counter-order';

export const metadata: Metadata = { title: 'Nuevo pedido' };

export default function Page() {
  return <CounterOrder />;
}
