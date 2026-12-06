import type { Metadata } from 'next';
import { type ReactNode } from 'react';
import { CatalogTabs } from './catalog-tabs';

export const metadata: Metadata = { title: 'Carta' };

export default function CatalogLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <CatalogTabs />
      {children}
    </>
  );
}
