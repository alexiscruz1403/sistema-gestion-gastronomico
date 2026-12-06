import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Module,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type DiningArea,
  type DiningTable,
  Role,
  qrFormatSchema,
  tableInputSchema,
  tableUpdateSchema,
} from '@gastro/shared';
import { type Response } from 'express';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { BranchAccessService } from '../../common/branch-access.service';
import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { FloorService } from './floor.service';

class TableDto extends createZodDto(tableInputSchema) {}
class TableUpdateDto extends createZodDto(tableUpdateSchema) {}
class QrFormatDto extends createZodDto(qrFormatSchema) {}
class AreaDto extends createZodDto(
  z.object({ name: z.string().trim().min(1, 'Escribí un nombre.').max(80) }),
) {}

@ApiTags('floor')
@ApiBearerAuth()
@Controller()
export class FloorController {
  constructor(private readonly floor: FloorService) {}

  @Get('branches/:branchId/areas')
  @Roles(Role.ADMIN, Role.WAITER, Role.CASHIER)
  areas(
    @CurrentUser() user: RequestUser,
    @Param('branchId', ParseUUIDPipe) branchId: string,
  ): Promise<DiningArea[]> {
    return this.floor.areas(user, branchId);
  }

  @Post('branches/:branchId/areas')
  @Roles(Role.ADMIN)
  createArea(
    @CurrentUser() user: RequestUser,
    @Param('branchId', ParseUUIDPipe) branchId: string,
    @Body() dto: AreaDto,
  ): Promise<DiningArea> {
    return this.floor.createArea(user, branchId, dto.name);
  }

  @Post('areas/:areaId/tables')
  @Roles(Role.ADMIN)
  createTable(
    @CurrentUser() user: RequestUser,
    @Param('areaId', ParseUUIDPipe) areaId: string,
    @Body() dto: TableDto,
  ): Promise<DiningTable> {
    return this.floor.createTable(user, areaId, dto);
  }

  @Patch('tables/:tableId')
  @Roles(Role.ADMIN)
  updateTable(
    @CurrentUser() user: RequestUser,
    @Param('tableId', ParseUUIDPipe) tableId: string,
    @Body() dto: TableUpdateDto,
  ): Promise<DiningTable> {
    return this.floor.updateTable(user, tableId, dto);
  }

  @Delete('tables/:tableId')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  removeTable(
    @CurrentUser() user: RequestUser,
    @Param('tableId', ParseUUIDPipe) tableId: string,
  ): Promise<void> {
    return this.floor.removeTable(user, tableId);
  }

  @Post('tables/:tableId/qr/regenerate')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  regenerateQr(
    @CurrentUser() user: RequestUser,
    @Param('tableId', ParseUUIDPipe) tableId: string,
  ): Promise<DiningTable> {
    return this.floor.regenerateQr(user, tableId);
  }

  @Get('tables/:tableId/qr')
  @Roles(Role.ADMIN)
  async qr(
    @CurrentUser() user: RequestUser,
    @Param('tableId', ParseUUIDPipe) tableId: string,
    @Query() query: QrFormatDto,
    @Res() res: Response,
  ): Promise<void> {
    const { label, body } = await this.floor.qr(user, tableId, query.format);
    const filename = `mesa-${label.replace(/[^\w-]+/g, '_')}.${query.format}`;
    res
      .type(query.format === 'svg' ? 'image/svg+xml' : 'image/png')
      .setHeader('Content-Disposition', `inline; filename="${filename}"`)
      .setHeader('Cache-Control', 'private, no-store')
      .send(body);
  }
}

@Module({ controllers: [FloorController], providers: [FloorService, BranchAccessService] })
export class FloorModule {}
