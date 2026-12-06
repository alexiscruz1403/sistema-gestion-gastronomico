/** Prisma devuelve NUMERIC como Decimal; la API los expone como string con 2 decimales. */
export function money(value: { toFixed(digits: number): string }): string {
  return value.toFixed(2);
}
