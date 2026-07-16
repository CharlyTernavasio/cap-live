import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum LocationType {
  WAREHOUSE = 'WAREHOUSE', BOX = 'BOX', STORE = 'STORE',
  EVENT_VENUE = 'EVENT_VENUE', STAND = 'STAND', CHECKPOINT = 'CHECKPOINT',
  SPORT_ZONE = 'SPORT_ZONE', CUSTOMER = 'CUSTOMER',
}

export class CreateLocationDto {
  @ApiProperty({ enum: LocationType })
  @IsEnum(LocationType)
  locationType: LocationType;

  @ApiProperty({ example: 'Depósito Central' })
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentLocationId?: string;
}
