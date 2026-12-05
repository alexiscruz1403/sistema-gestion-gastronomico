import { describe, expect, it } from 'vitest';
import { generateRefreshToken, hashToken } from './tokens';

describe('tokens de refresh', () => {
  it('genera tokens únicos de 256 bits', () => {
    const a = generateRefreshToken();
    expect(a).toMatch(/^[\w-]{43}$/);
    expect(generateRefreshToken()).not.toBe(a);
  });

  it('el hash es determinista y no revela el token', () => {
    const t = generateRefreshToken();
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).not.toContain(t);
    expect(hashToken(t)).toHaveLength(64);
  });
});
