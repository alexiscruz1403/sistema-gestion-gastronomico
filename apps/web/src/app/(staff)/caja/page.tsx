import type { Metadata } from 'next';
import { Placeholder } from '../placeholder';

export const metadata: Metadata = { title: 'Caja' };

export default function Page() {
  return (
    <Placeholder title="Caja" stage={2}>
      Pedidos pendientes para confirmar, pedidos de mostrador y entregas por número y código.
    </Placeholder>
  );
}
