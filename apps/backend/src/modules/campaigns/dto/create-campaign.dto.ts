import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum CampaignType {
  CONCERT = 'CONCERT', SPORT_EVENT = 'SPORT_EVENT', RACE = 'RACE',
  RETAIL_DROP = 'RETAIL_DROP', BRAND_ACTIVATION = 'BRAND_ACTIVATION',
  LOYALTY_PROGRAM = 'LOYALTY_PROGRAM', PRODUCT_LAUNCH = 'PRODUCT_LAUNCH',
}

export class CreateCampaignDto {
  @ApiProperty({ enum: CampaignType })
  @IsEnum(CampaignType)
  campaignType: CampaignType;

  @ApiProperty({ example: 'OLGA Tour Merch 2026' })
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locationId?: string;
}
