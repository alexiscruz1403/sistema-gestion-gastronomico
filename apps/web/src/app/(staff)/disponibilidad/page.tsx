import type { Metadata } from 'next';
import { Availability } from './availability';

export const metadata: Metadata = { title: 'Disponibilidad' };

export default function Page() {
  return <Availability />;
}
