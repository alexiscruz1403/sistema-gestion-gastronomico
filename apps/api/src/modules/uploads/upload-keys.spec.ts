import { describe, expect, it } from 'vitest';
import { buildKey, parseKey } from './upload-keys';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const PREFIX = 'gastronomico/';

describe('claves de R2', () => {
  it('arma y vuelve a leer la clave de un producto', () => {
    const key = buildKey(PREFIX, { kind: 'product', entityId: ID, contentType: 'image/webp' });
    expect(key).toMatch(new RegExp(`^gastronomico/products/${ID}/[0-9a-f-]{36}\\.webp$`));
    expect(parseKey(PREFIX, key)).toEqual({ kind: 'product', entityId: ID });
  });

  it('arma la clave del logo', () => {
    const key = buildKey(PREFIX, { kind: 'logo', entityId: ID, contentType: 'image/jpeg' });
    expect(key).toMatch(new RegExp(`^gastronomico/restaurants/${ID}/logo/.+\\.jpg$`));
    expect(parseKey(PREFIX, key)).toEqual({ kind: 'logo', entityId: ID });
  });

  it('rechaza claves de otros proyectos o con rutas raras', () => {
    expect(parseKey(PREFIX, `boleteria/products/${ID}/${ID}.png`)).toBeNull();
    expect(parseKey(PREFIX, `gastronomico/products/${ID}/../../x.png`)).toBeNull();
    expect(parseKey(PREFIX, `gastronomico/backups/x.sql`)).toBeNull();
  });
});
