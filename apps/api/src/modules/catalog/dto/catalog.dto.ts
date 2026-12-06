import {
  availabilitySchema,
  categoryInputSchema,
  categoryUpdateSchema,
  idsSchema,
  modifierGroupInputSchema,
  modifierGroupUpdateSchema,
  modifierOptionInputSchema,
  modifierOptionUpdateSchema,
  productInputSchema,
  productQuerySchema,
  productUpdateSchema,
  variantInputSchema,
  variantUpdateSchema,
} from '@gastro/shared';
import { createZodDto } from 'nestjs-zod';

export class IdsDto extends createZodDto(idsSchema) {}
export class AvailabilityDto extends createZodDto(availabilitySchema) {}
export class CategoryDto extends createZodDto(categoryInputSchema) {}
export class CategoryUpdateDto extends createZodDto(categoryUpdateSchema) {}
export class ProductDto extends createZodDto(productInputSchema) {}
export class ProductUpdateDto extends createZodDto(productUpdateSchema) {}
export class ProductQueryDto extends createZodDto(productQuerySchema) {}
export class VariantDto extends createZodDto(variantInputSchema) {}
export class VariantUpdateDto extends createZodDto(variantUpdateSchema) {}
export class ModifierGroupDto extends createZodDto(modifierGroupInputSchema) {}
export class ModifierGroupUpdateDto extends createZodDto(modifierGroupUpdateSchema) {}
export class ModifierOptionDto extends createZodDto(modifierOptionInputSchema) {}
export class ModifierOptionUpdateDto extends createZodDto(modifierOptionUpdateSchema) {}
