import { randomBytes } from 'node:crypto';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  type DiningArea,
  type DiningTable,
  Role,
  type TableInput,
  type TableUpdate,
  tableMenuPath,
} from '@gastro/shared';
import * as QRCode from 'qrcode';
import { type RequestUser } from '../../common/decorators/current-user.decorator';
import { isUniqueViolation } from '../../common/prisma/errors';
import { type Env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';

/** 16 caracteres base64url: imposible de adivinar y corto para el QR. */
export function newQrToken(): string {
  return randomBytes(12).toString('base64url');
}

const byLabel = (a: { label: string }, b: { label: string }) =>
  a.label.localeCompare(b.label, 'es', { numeric: true });

const tableSelect = {
  id: true,
  areaId: true,
  label: true,
  capacity: true,
  shape: true,
  status: true,
  qrToken: true,
} as const;

const LABEL_TAKEN = 'Ya hay una mesa con ese número en la sucursal.';

/** Salones y mesas. Etapa 1: lista simple con QR por mesa (el plano llega en la etapa 4). */
@Injectable()
export class FloorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async areas(user: RequestUser, branchId: string): Promise<DiningArea[]> {
    await this.assertBranchAccess(user, branchId);
    const areas = await this.prisma.diningArea.findMany({
      where: { branchId, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { tables: { where: { isActive: true }, select: tableSelect } },
    });
    return areas.map((a) => ({
      id: a.id,
      name: a.name,
      sortOrder: a.sortOrder,
      tables: a.tables.sort(byLabel),
    }));
  }

  async createArea(user: RequestUser, branchId: string, name: string): Promise<DiningArea> {
    await this.assertBranchAccess(user, branchId);
    const last = await this.prisma.diningArea.aggregate({
      where: { branchId },
      _max: { sortOrder: true },
    });
    const area = await this.prisma.diningArea.create({
      data: { branchId, name, sortOrder: (last._max.sortOrder ?? -1) + 1 },
    });
    return { id: area.id, name: area.name, sortOrder: area.sortOrder, tables: [] };
  }

  /** Si existía una mesa dada de baja con el mismo número, se reactiva (conserva su QR). */
  async createTable(user: RequestUser, areaId: string, dto: TableInput): Promise<DiningTable> {
    const area = await this.prisma.diningArea.findFirst({
      where: { id: areaId, isActive: true, branch: { restaurantId: user.restaurantId } },
    });
    if (!area) throw new NotFoundException('Salón inexistente.');

    const existing = await this.prisma.table.findUnique({
      where: { branchId_label: { branchId: area.branchId, label: dto.label } },
    });
    if (existing?.isActive) throw new ConflictException(LABEL_TAKEN);
    if (existing) {
      return this.prisma.table.update({
        where: { id: existing.id },
        data: { ...dto, areaId, isActive: true, status: 'AVAILABLE' },
        select: tableSelect,
      });
    }
    try {
      return await this.prisma.table.create({
        data: { ...dto, areaId, branchId: area.branchId, qrToken: newQrToken() },
        select: tableSelect,
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(LABEL_TAKEN);
      throw error;
    }
  }

  async updateTable(user: RequestUser, tableId: string, dto: TableUpdate): Promise<DiningTable> {
    await this.findTable(user, tableId);
    try {
      return await this.prisma.table.update({
        where: { id: tableId },
        data: dto,
        select: tableSelect,
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(LABEL_TAKEN);
      throw error;
    }
  }

  /** Baja lógica: los pedidos viejos siguen apuntando a la mesa. */
  async removeTable(user: RequestUser, tableId: string): Promise<void> {
    const table = await this.findTable(user, tableId);
    if (table.status === 'OCCUPIED') {
      throw new ConflictException('La mesa está ocupada. Cerrala antes de darla de baja.');
    }
    await this.prisma.table.update({ where: { id: tableId }, data: { isActive: false } });
  }

  /** Invalida el QR impreso (por ejemplo, si se lo llevaron). */
  async regenerateQr(user: RequestUser, tableId: string): Promise<DiningTable> {
    await this.findTable(user, tableId);
    return this.prisma.table.update({
      where: { id: tableId },
      data: { qrToken: newQrToken() },
      select: tableSelect,
    });
  }

  async qr(
    user: RequestUser,
    tableId: string,
    format: 'svg' | 'png',
  ): Promise<{ label: string; body: string | Buffer }> {
    const table = await this.findTable(user, tableId);
    const url = new URL(
      tableMenuPath(table.qrToken),
      this.config.get('PUBLIC_WEB_URL', { infer: true }),
    ).toString();
    const options = { errorCorrectionLevel: 'M' as const, margin: 2 };
    const body =
      format === 'svg'
        ? await QRCode.toString(url, { ...options, type: 'svg' })
        : await QRCode.toBuffer(url, { ...options, type: 'png', width: 1024 });
    return { label: table.label, body };
  }

  private async findTable(user: RequestUser, tableId: string) {
    const table = await this.prisma.table.findFirst({
      where: { id: tableId, isActive: true, branch: { restaurantId: user.restaurantId } },
    });
    if (!table) throw new NotFoundException('Mesa inexistente.');
    return table;
  }

  /**
   * La sucursal tiene que ser del restaurante del usuario y, salvo ADMIN, estar asignada a él.
   * El BranchAccessGuard general llega con la multi-sucursal (etapa 5).
   */
  private async assertBranchAccess(user: RequestUser, branchId: string): Promise<void> {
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
