import { IsString, IsEnum, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum IdentifierType {
  RFID_EPC = 'RFID_EPC', NFC_UID = 'NFC_UID', QR_CODE = 'QR_CODE',
  BARCODE = 'BARCODE', SERIAL_NUMBER = 'SERIAL_NUMBER', BLE_BEACON = 'BLE_BEACON',
}

export class CreateIdentifierDto {
  @ApiProperty()
  @IsString()
  assetId: string;

  @ApiProperty({ enum: IdentifierType })
  @IsEnum(IdentifierType)
  identifierType: IdentifierType;

  @ApiProperty({ example: 'E28011700000020818900099' })
  @IsString()
  identifierValue: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadataJson?: Record<string, unknown>;
}
