import { Controller, Get, Header, Module, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { type PublicMenu, type QrResolution } from '@gastro/shared';
import { Public } from '../../common/decorators/public.decorator';
import { MenuService } from './menu.service';

@ApiTags('public')
@Public()
@Controller('public')
export class MenuController {
  constructor(private readonly menu: MenuService) {}

  @Get('restaurants/:restaurantSlug/branches/:branchSlug/menu')
  @Header('Cache-Control', 'public, max-age=10')
  get(
    @Param('restaurantSlug') restaurantSlug: string,
    @Param('branchSlug') branchSlug: string,
  ): Promise<PublicMenu> {
    return this.menu.menu(restaurantSlug, branchSlug);
  }

  @Get('qr/:qrToken')
  resolveQr(@Param('qrToken') qrToken: string): Promise<QrResolution> {
    return this.menu.resolveQr(qrToken);
  }
}

@Module({ controllers: [MenuController], providers: [MenuService] })
export class MenuModule {}
