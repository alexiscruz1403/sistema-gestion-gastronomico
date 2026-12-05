import type { Metadata } from 'next';
import { PasswordForm } from './password-form';

export const metadata: Metadata = { title: 'Tu cuenta' };

export default function AccountPage() {
  return (
    <section>
      <h1 className="mb-6 text-3xl tracking-tight">Tu cuenta</h1>
      <h2 className="mb-3 text-lg">Contraseña</h2>
      <PasswordForm />
    </section>
  );
}
