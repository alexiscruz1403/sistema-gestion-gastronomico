import {
  authResponseSchema,
  authUserSchema,
  changePasswordSchema,
  loginSchema,
} from '@gastro/shared';
import { createZodDto } from 'nestjs-zod';

export class LoginDto extends createZodDto(loginSchema) {}
export class ChangePasswordDto extends createZodDto(changePasswordSchema) {}
export class AuthResponseDto extends createZodDto(authResponseSchema) {}
export class AuthUserDto extends createZodDto(authUserSchema) {}
