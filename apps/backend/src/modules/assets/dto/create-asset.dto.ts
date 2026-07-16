import { IsString, IsOptional, IsEnum, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum AssetStatus {
  CREATED = 'CREATED', IN_STOCK = 'IN_STOCK', ASSIGNED = 'ASSIGNED',
  SOLD = 'SOLD', ACTIVE = 'ACTIVE', LOST = 'LOST', DAMAGED = 'DAMAGED', RETIRED = 'RETIRED',
}

export class CreateAssetDto {
  @ApiProperty()
  @IsString()
  productId: string;

  @ApiPropertyOptional({ example: 'OLGA-L-0099' })
  @IsOptional()
  @IsString()
  serialNumber?: string;

  @ApiPropertyOptional({ enum: AssetStatus, default: AssetStatus.CREATED })
  @IsOptional()
  @IsEnum(AssetStatus)
  status?: AssetStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  currentLocationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadataJson?: Record<string, unknown>;
}
