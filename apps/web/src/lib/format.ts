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

const amount = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

/** Monto para un campo editable, sin "$": 14200 -> "14.200", 1500.5 -> "1.500,5". */
export function formatAmountInput(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? '' : amount.format(value);
}

/**
 * Normaliza lo que se escribe en un campo de monto: punto de miles y coma decimal (es-AR),
 * hasta 2 decimales. El punto se toma como separador de miles y se descarta.
 */
export function parseAmountInput(raw: string): { text: string; value: number | undefined } {
  const clean = raw.replace(/[^\d,]/g, '');
  const comma = clean.indexOf(',');
  const intDigits = (comma === -1 ? clean : clean.slice(0, comma)).replace(/^0+(?=\d)/, '');
  const decimals =
    comma === -1
      ? null
      : clean
          .slice(comma + 1)
          .replace(/,/g, '')
          .slice(0, 2);
  if (!intDigits && decimals === null) return { text: '', value: undefined };
  const int = intDigits || '0';
  const text =
    int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (decimals === null ? '' : `,${decimals}`);
  return { text, value: Number(`${int}.${decimals || 0}`) };
}
