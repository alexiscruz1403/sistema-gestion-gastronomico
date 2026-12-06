import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type PresignInput, type PresignResult } from '@gastro/shared';
import { type Env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { type ParsedKey, buildKey, parseKey } from './upload-keys';

const PRESIGN_TTL_SECONDS = 5 * 60;

interface R2 {
  client: S3Client;
  bucket: string;
  publicUrl: string;
}

/** URLs prefirmadas para que el navegador suba imágenes directo a Cloudflare R2. */
@Injectable()
export class UploadsService {
  private readonly r2: R2 | null;
  private readonly prefix: string;

  constructor(
    config: ConfigService<Env, true>,
    private readonly prisma: PrismaService,
  ) {
    this.prefix = config.get('R2_PREFIX', { infer: true });
    const accountId = config.get('R2_ACCOUNT_ID', { infer: true });
    const accessKeyId = config.get('R2_ACCESS_KEY_ID', { infer: true });
    const secretAccessKey = config.get('R2_SECRET_ACCESS_KEY', { infer: true });
    const bucket = config.get('R2_BUCKET', { infer: true });
    const publicUrl = config.get('R2_PUBLIC_URL', { infer: true });
    this.r2 =
      accountId && accessKeyId && secretAccessKey && bucket && publicUrl
        ? {
            client: new S3Client({
              region: 'auto',
              endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
              credentials: { accessKeyId, secretAccessKey },
            }),
            bucket,
            publicUrl: publicUrl.replace(/\/+$/, ''),
          }
        : null;
  }

  async presign(restaurantId: string, input: PresignInput): Promise<PresignResult> {
    const r2 = this.requireR2();
    await this.assertOwned(restaurantId, input);
    const key = buildKey(this.prefix, input);
    const uploadUrl = await getSignedUrl(
      r2.client,
      new PutObjectCommand({
        Bucket: r2.bucket,
        Key: key,
        ContentType: input.contentType,
        ContentLength: input.size,
      }),
      { expiresIn: PRESIGN_TTL_SECONDS },
    );
    return { uploadUrl, publicUrl: `${r2.publicUrl}/${key}`, key };
  }

  async remove(restaurantId: string, key: string): Promise<void> {
    const r2 = this.requireR2();
    const parsed = parseKey(this.prefix, key);
    if (!parsed) throw new BadRequestException('La clave no corresponde a una imagen de la carta.');
    await this.assertOwned(restaurantId, parsed);
    await r2.client.send(new DeleteObjectCommand({ Bucket: r2.bucket, Key: key }));
  }

  private requireR2(): R2 {
    if (!this.r2) {
      throw new ServiceUnavailableException('La subida de imágenes no está configurada.');
    }
    return this.r2;
  }

  private async assertOwned(restaurantId: string, target: ParsedKey): Promise<void> {
    const owned =
      target.kind === 'logo'
        ? target.entityId === restaurantId
        : (await this.prisma.product.count({ where: { id: target.entityId, restaurantId } })) > 0;
    if (!owned) throw new NotFoundException('No encontramos a quién pertenece la imagen.');
  }
}
