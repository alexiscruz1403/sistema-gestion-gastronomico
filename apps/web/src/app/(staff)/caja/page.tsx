import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Loading } from '@/components/ui/states';
import { Cashier } from './cashier';

export const metadata: Metadata = { title: 'Caja' };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Cashier />
    </Suspense>
  );
}
