import type { Metadata } from 'next';
import { TablesList } from './tables-list';

export const metadata: Metadata = { title: 'Mesas' };

export default function Page() {
  return <TablesList />;
}
