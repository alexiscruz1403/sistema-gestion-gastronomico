import type { Metadata } from 'next';
import { Placeholder } from '../placeholder';

export const metadata: Metadata = { title: 'Resumen' };

export default function Page() {
  return (
    <Placeholder title="Resumen" stage={1}>
      Configuración del restaurante, carta, usuarios y mesas.
    </Placeholder>
  );
}
