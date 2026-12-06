import {
  cancelOrderSchema,
  orderItemsUpdateSchema,
  orderListQuerySchema,
  orderStatusChangeSchema,
  publicOrderInputSchema,
  staffOrderInputSchema,
} from '@gastro/shared';
import { createZodDto } from 'nestjs-zod';

export class PublicOrderDto extends createZodDto(publicOrderInputSchema) {}
export class StaffOrderDto extends createZodDto(staffOrderInputSchema) {}
export class OrderItemsDto extends createZodDto(orderItemsUpdateSchema) {}
export class OrderStatusDto extends createZodDto(orderStatusChangeSchema) {}
export class CancelOrderDto extends createZodDto(cancelOrderSchema) {}
export class OrderListQueryDto extends createZodDto(orderListQuerySchema) {}
