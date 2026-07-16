import { IsString, IsEnum, IsOptional, IsNumber, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ReadTechnology {
  RFID = 'RFID', NFC = 'NFC', QR = 'QR', BARCODE = 'BARCODE', MANUAL = 'MANUAL',
}

export enum IdentifierType {
  RFID_EPC = 'RFID_EPC', NFC_UID = 'NFC_UID', QR_CODE = 'QR_CODE',
  BARCODE = 'BARCODE', SERIAL_NUMBER = 'SERIAL_NUMBER', BLE_BEACON = 'BLE_BEACON',
}

export class ProcessReadDto {
  @ApiProperty({ enum: ReadTechnology })
  @IsEnum(ReadTechnology)
  technology: ReadTechnology;

  @ApiProperty({ enum: IdentifierType })
  @IsEnum(IdentifierType)
  identifierType: IdentifierType;

  @ApiProperty({ example: 'E28011700000020818900001' })
  @IsString()
  identifierValue: string;

  @ApiProperty({ example: 'MOCK_READER_01' })
  @IsString()
  sourceId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locationId?: string;

  @ApiPropertyOptional({ example: -42 })
  @IsOptional()
  @IsNumber()
  signalStrength?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  readAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  rawPayload?: Record<string, unknown>;
}
