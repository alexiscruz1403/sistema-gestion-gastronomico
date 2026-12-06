import { QrCode } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <span className="mx-auto mb-3 grid size-12 place-items-center rounded-xl bg-sunk text-mute">
          <QrCode className="size-5" aria-hidden />
        </span>
        <h1 className="mb-1.5 text-xl">No encontramos esta carta</h1>
        <p className="max-w-[36ch] text-sm text-mute">
          Puede que el QR ya no esté en uso. Pedile al personal que te ayude.
        </p>
      </div>
    </main>
  );
}
