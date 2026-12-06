import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { type CreatedPublicOrder, type PublicOrder } from '@gastro/shared';
import { Public } from '../../common/decorators/public.decorator';
import { PublicOrderDto } from './dto/orders.dto';
import { OrdersService } from './orders.service';

const ORDER_RATE_LIMIT = { default: { limit: 10, ttl: 60_000 } };

/** Pedidos del cliente (sin login): alta, seguimiento y cancelación (SPEC §9.7, §9.9). */
@ApiTags('public')
@Public()
@Controller('public/orders')
export class PublicOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @Throttle(ORDER_RATE_LIMIT)
  create(@Body() dto: PublicOrderDto): Promise<CreatedPublicOrder> {
    return this.orders.createPublic(dto);
  }

  @Get(':trackingToken')
  get(@Param('trackingToken') token: string): Promise<PublicOrder> {
    return this.orders.publicOrder(token);
  }

  @Post(':trackingToken/cancel')
  @Throttle(ORDER_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  cancel(@Param('trackingToken') token: string): Promise<PublicOrder> {
    return this.orders.cancelPublic(token);
  }
}
