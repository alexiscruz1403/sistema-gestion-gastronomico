import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Marca un endpoint como público (sin access token). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
