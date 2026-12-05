import { z } from 'zod';
import { roleSchema } from './enums';

export const PASSWORD_MIN_LENGTH = 10;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Escribí un email válido.')),
  password: z.string().min(1, 'Escribí tu contraseña.'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Escribí tu contraseña actual.'),
    newPassword: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `Al menos ${PASSWORD_MIN_LENGTH} caracteres.`)
      .max(128, 'Como máximo 128 caracteres.'),
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'No puede ser igual a la anterior.',
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const authBranchSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
});

export const authUserSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  fullName: z.string(),
  role: roleSchema,
  restaurantId: z.uuid(),
  branches: z.array(authBranchSchema),
});
export type AuthUser = z.infer<typeof authUserSchema>;

export const authResponseSchema = z.object({
  accessToken: z.string(),
  user: authUserSchema,
});
export type AuthResponse = z.infer<typeof authResponseSchema>;

/** Payload del access token JWT. */
export interface AccessTokenPayload {
  sub: string;
  role: z.infer<typeof roleSchema>;
  restaurantId: string;
}

/** Nombre de la cookie httpOnly con el refresh token. */
export const REFRESH_COOKIE_NAME = 'gastro_rt';
