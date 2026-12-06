/**
 * fetch desde Server Components a la API. En Docker la web llega a la API por la red interna
 * (API_INTERNAL_URL=http://gastronomico-api:4000); en desarrollo, a localhost.
 */
const base = (
  process.env.API_INTERNAL_URL ??
  process.env.API_PROXY_TARGET ??
  'http://localhost:4000'
).replace(/\/+$/, '');

/** Devuelve null ante un 404; cualquier otro error se propaga al error boundary. */
export async function fetchPublic<T>(path: string, revalidate = 10): Promise<T | null> {
  const res = await fetch(`${base}/api/v1/public${path}`, { next: { revalidate } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`La API respondió ${res.status} en ${path}`);
  return (await res.json()) as T;
}
