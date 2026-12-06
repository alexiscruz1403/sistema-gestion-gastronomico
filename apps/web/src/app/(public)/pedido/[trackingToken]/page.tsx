import type { Metadata } from 'next';
import { TrackingView } from './tracking-view';

type Params = Promise<{ trackingToken: string }>;

export const metadata: Metadata = { title: 'Tu pedido', robots: { index: false } };

/** Seguimiento del pedido (RF-TRK-01). El estado se refresca solo. */
export default async function Page({ params }: { params: Params }) {
  const { trackingToken } = await params;
  return <TrackingView token={trackingToken} />;
}
