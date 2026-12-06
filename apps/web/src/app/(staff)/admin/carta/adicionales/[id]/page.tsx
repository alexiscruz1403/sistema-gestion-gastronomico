import { GroupEditor } from './group-editor';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paraProducto?: string }>;
}) {
  const [{ id }, { paraProducto }] = await Promise.all([params, searchParams]);
  return <GroupEditor id={id === 'nuevo' ? undefined : id} forProduct={paraProducto === '1'} />;
}
