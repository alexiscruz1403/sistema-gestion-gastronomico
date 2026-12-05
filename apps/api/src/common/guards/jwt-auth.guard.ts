import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { type AccessTokenPayload, roleSchema } from '@gastro/shared';
import { type Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/** Guard global: exige un access token válido salvo en endpoints @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<Request & { user?: AccessTokenPayload }>();
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Falta el token de acceso.');
    }

    try {
      const payload = await this.jwt.verifyAsync<AccessTokenPayload>(token);
      req.user = {
        sub: payload.sub,
        role: roleSchema.parse(payload.role),
        restaurantId: payload.restaurantId,
      };
      return true;
    } catch {
      throw new UnauthorizedException('Token de acceso inválido o vencido.');
    }
  }
}
