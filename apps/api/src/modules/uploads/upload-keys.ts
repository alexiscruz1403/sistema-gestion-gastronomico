import { randomUUID } from 'node:crypto';
import { type PresignInput } from '@gastro/shared';

const EXT: Record<PresignInput['contentType'], string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/**
 * Claves de objeto en R2 (SPEC §8.1.2):
 *   {prefix}products/{productId}/{uuid}.{ext}
 *   {prefix}restaurants/{restaurantId}/logo/{uuid}.{ext}
 */
export function buildKey(
  prefix: string,
  input: Pick<PresignInput, 'kind' | 'entityId' | 'contentType'>,
): string {
  const file = `${randomUUID()}.${EXT[input.contentType]}`;
  return input.kind === 'product'
    ? `${prefix}products/${input.entityId}/${file}`
    : `${prefix}restaurants/${input.entityId}/logo/${file}`;
}

export type ParsedKey = { kind: 'product' | 'logo'; entityId: string };

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const FILE = `${UUID}\\.(?:jpg|png|webp)`;

/** Interpreta una clave propia; null si no sigue el formato o está fuera del prefijo. */
export function parseKey(prefix: string, key: string): ParsedKey | null {
  if (!key.startsWith(prefix)) return null;
  const rest = key.slice(prefix.length);
  const product = new RegExp(`^products/(${UUID})/${FILE}$`).exec(rest);
  if (product) return { kind: 'product', entityId: product[1]! };
  const logo = new RegExp(`^restaurants/(${UUID})/logo/${FILE}$`).exec(rest);
  if (logo) return { kind: 'logo', entityId: logo[1]! };
  return null;
}
