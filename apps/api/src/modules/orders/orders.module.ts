import { Module } from '@nestjs/common';
import { BranchAccessService } from '../../common/branch-access.service';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { PublicOrdersController } from './public-orders.controller';

@Module({
  controllers: [PublicOrdersController, OrdersController],
  providers: [OrdersService, BranchAccessService],
})
export class OrdersModule {}
