import { ProductEditor } from './product-editor';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductEditor id={id === 'nuevo' ? undefined : id} />;
}
