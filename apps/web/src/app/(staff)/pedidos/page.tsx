import type { Metadata } from 'next';
import { Placeholder } from '../placeholder';

export const metadata: Metadata = { title: 'Pedidos' };

export default function Page() {
  return (
    <Placeholder title="Pedidos" stage={2}>
      Historial de pedidos con su línea de tiempo de estados.
    </Placeholder>
  );
}
