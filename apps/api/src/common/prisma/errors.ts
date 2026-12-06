/** Errores conocidos de Prisma que se traducen a respuestas HTTP. */
function hasCode(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}

/** Violación de una restricción UNIQUE. */
export function isUniqueViolation(error: unknown): boolean {
  return hasCode(error, 'P2002');
}

/** Violación de una clave foránea (el registro está referenciado). */
export function isForeignKeyViolation(error: unknown): boolean {
  return hasCode(error, 'P2003');
}
