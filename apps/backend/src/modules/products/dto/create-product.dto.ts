import { IsString, IsOptional, IsObject, IsNumber, IsInt, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateProductDto {
  @ApiProperty({ example: 'OLGA-TEE-BLK-L' })
  @IsString()
  sku: string;

  @ApiProperty({ example: 'Remera Tour Negra Talle L' })
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  category?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  vertical?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  brand?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  supplierId?: string;

  @ApiPropertyOptional({ example: '7790001234567' })
  @IsOptional() @IsString()
  barcode?: string;

  @ApiPropertyOptional({ example: 1500.00 })
  @IsOptional() @IsNumber() @Type(() => Number)
  costPrice?: number;

  @ApiPropertyOptional({ example: 2500.00 })
  @IsOptional() @IsNumber() @Type(() => Number)
  salePrice?: number;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional() @IsInt() @Min(0) @Type(() => Number)
  minStock?: number;

  @ApiPropertyOptional({ example: 'unidad' })
  @IsOptional() @IsString()
  unit?: string;

  @ApiPropertyOptional({ example: 'Argentina' })
  @IsOptional() @IsString()
  countryOfOrigin?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  internalNotes?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsObject()
  attributesJson?: Record<string, unknown>;
}
