import { Body, Controller, Delete, HttpCode, HttpStatus, Module, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { type PresignResult, Role, deleteUploadSchema, presignSchema } from '@gastro/shared';
import { createZodDto } from 'nestjs-zod';
import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UploadsService } from './uploads.service';

class PresignDto extends createZodDto(presignSchema) {}
class DeleteUploadDto extends createZodDto(deleteUploadSchema) {}

@ApiTags('uploads')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Post('presign')
  presign(@CurrentUser() user: RequestUser, @Body() dto: PresignDto): Promise<PresignResult> {
    return this.uploads.presign(user.restaurantId, dto);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: RequestUser, @Body() dto: DeleteUploadDto): Promise<void> {
    return this.uploads.remove(user.restaurantId, dto.key);
  }
}

@Module({ controllers: [UploadsController], providers: [UploadsService] })
export class UploadsModule {}
