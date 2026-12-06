const ars = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

/** "$ 14.200" o "$ 1.500,50". Acepta el string decimal de la API, un número o centavos. */
export function formatMoney(amount: string | number): string {
  return ars.format(Number(amount));
}

export function formatCents(cents: number): string {
  return ars.format(cents / 100);
}

/** "1 producto" / "3 productos". */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
