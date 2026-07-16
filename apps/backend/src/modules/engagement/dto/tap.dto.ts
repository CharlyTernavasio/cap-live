import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum EngagementChannel {
  NFC = 'NFC', QR = 'QR', WEB = 'WEB', MOBILE = 'MOBILE', RFID = 'RFID', MANUAL = 'MANUAL',
}

export class TapDto {
  @ApiProperty({ example: '04AA01BB02CC03' })
  @IsString()
  identifierValue: string;

  @ApiPropertyOptional({ enum: EngagementChannel, default: EngagementChannel.NFC })
  @IsOptional()
  @IsEnum(EngagementChannel)
  channel?: EngagementChannel;

  @ApiPropertyOptional({ description: 'Party id if already known' })
  @IsOptional()
  @IsString()
  partyId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locationId?: string;
}
