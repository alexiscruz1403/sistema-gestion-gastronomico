import { Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@gastro/shared';
import { PrismaService } from '../prisma/prisma.service';
import { type RequestUser } from './decorators/current-user.decorator';

/**
 * Verifica que la sucursal sea del restaurante del usuario y que el usuario trabaje en ella
 * (ADMIN pasa siempre dentro de su restaurante). En la etapa 5 se convierte en `BranchAccessGuard`.
 */
@Injectable()
export class BranchAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async assert(user: RequestUser, branchId: string): Promise<void> {
    const branch = await this.prisma.branch.findFirst({
      where: {
        id: branchId,
        restaurantId: user.restaurantId,
        ...(user.role === Role.ADMIN ? {} : { users: { some: { userId: user.sub } } }),
      },
      select: { id: true },
    });
    if (!branch) throw new NotFoundException('Sucursal inexistente.');
  }
}
