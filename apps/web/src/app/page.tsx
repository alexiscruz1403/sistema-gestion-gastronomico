import { redirect } from 'next/navigation';

/** La carta pública llega en la etapa 1; por ahora la raíz lleva al panel. */
export default function Home() {
  redirect('/login');
}
