/** Formato estándar de error de la API (SPEC §9). */
export interface ApiError {
  statusCode: number;
  error: string;
  message: string;
  details?: unknown;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number };
}
