import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { type AccessTokenPayload } from '@gastro/shared';
import { type Request } from 'express';

export type RequestUser = AccessTokenPayload;

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest<Request & { user?: RequestUser }>();
  return req.user;
});
