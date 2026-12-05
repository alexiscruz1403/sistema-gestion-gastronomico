import type { Metadata } from 'next';
import { Placeholder } from '../placeholder';

export const metadata: Metadata = { title: 'Salón' };

export default function Page() {
  return (
    <Placeholder title="Salón" stage={2}>
      Mesas, pedidos desde el salón y entrega en la mesa.
    </Placeholder>
  );
}
