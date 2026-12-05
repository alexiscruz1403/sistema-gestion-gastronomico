import type { Metadata } from 'next';
import { Placeholder } from '../placeholder';

export const metadata: Metadata = { title: 'Cocina' };

export default function Page() {
  return (
    <Placeholder title="Cocina" stage={3}>
      Pedidos confirmados y en preparación en tiempo real, con tiempos estimados.
    </Placeholder>
  );
}
