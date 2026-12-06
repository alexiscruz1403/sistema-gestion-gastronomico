import { z } from 'zod';
import { type TableShape, type TableStatus } from './enums';

/** Salones y mesas. En la etapa 1 las mesas se manejan en lista, sin plano (SPEC §12). */

export const tableInputSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, 'Escribí un número o nombre.')
    .max(20, 'Como máximo 20 caracteres.'),
  capacity: z
    .number({ error: 'Escribí la capacidad.' })
    .int('Tiene que ser un número entero.')
    .min(1, 'Al menos 1.')
    .max(40, 'Como máximo 40.'),
});
export type TableInput = z.infer<typeof tableInputSchema>;
export const tableUpdateSchema = tableInputSchema.partial();
export type TableUpdate = z.infer<typeof tableUpdateSchema>;

export const qrFormatSchema = z.object({ format: z.enum(['svg', 'png']).default('svg') });

export interface DiningTable {
  id: string;
  areaId: string;
  label: string;
  capacity: number;
  shape: TableShape;
  status: TableStatus;
  qrToken: string;
}

export interface DiningArea {
  id: string;
  name: string;
  sortOrder: number;
  tables: DiningTable[];
}

/** Ruta pública que abre la carta asociada a una mesa. */
export function tableMenuPath(qrToken: string): string {
  return `/m/${qrToken}`;
}
