import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type AccessTokenPayload, type Role } from '@gastro/shared';
import { type Request } from 'express';
import { ROLES_KEY } from '../decorators/roles.decorator';

/** Guard global: si el endpoint declara @Roles(), el usuario debe tener uno de esos roles. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;

    const req = context.switchToHttp().getRequest<Request & { user?: AccessTokenPayload }>();
    if (!req.user || !roles.includes(req.user.role)) {
      throw new ForbiddenException('No tenés permiso para esta acción.');
    }
    return true;
  }
}
