import { createHash, randomBytes } from 'node:crypto';

/** Refresh token opaco: 256 bits aleatorios en base64url. */
export function generateRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

/** En la base solo se guarda el SHA-256 del refresh token. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
