import { GroupEditor } from './group-editor';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GroupEditor id={id === 'nuevo' ? undefined : id} />;
}
