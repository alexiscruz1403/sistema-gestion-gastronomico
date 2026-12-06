import { ArrowRight, BookOpen, LogIn, UtensilsCrossed } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const DEMO_MENU = '/r/almacen-tano/palermo';

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-[420px] text-center">
        <span className="mx-auto mb-4 grid size-12 place-items-center rounded-xl bg-acc text-on-acc">
          <UtensilsCrossed className="size-6" aria-hidden />
        </span>
        <h1 className="mb-2 text-3xl tracking-tight">Sistema Gastronómico</h1>
        <p className="mb-6 text-mute">
          Carta por QR, pedidos en el local y para retirar, con la cocina en tiempo real.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button asChild size="lg">
            <Link href={DEMO_MENU}>
              <BookOpen aria-hidden />
              Ver la carta demo
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href="/login">
              <LogIn aria-hidden />
              Panel del personal
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
