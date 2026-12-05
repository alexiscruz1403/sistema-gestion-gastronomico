import 'dotenv/config';
import { execSync } from 'node:child_process';

/** Aplica las migraciones a la base de test antes de correr los e2e. */
export default function setup(): void {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) throw new Error('Definí DATABASE_URL_TEST para correr los tests e2e.');
  if (!/_test\b/.test(url)) throw new Error('DATABASE_URL_TEST debe apuntar a una base *_test.');
  execSync('pnpm exec prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: url },
  });
}
