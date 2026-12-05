import { SetMetadata } from '@nestjs/common';
import { type Role } from '@gastro/shared';

export const ROLES_KEY = 'roles';

/** Restringe un endpoint a los roles indicados. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
