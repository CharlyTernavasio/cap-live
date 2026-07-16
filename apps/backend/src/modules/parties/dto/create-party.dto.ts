import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum PartyType {
  CUSTOMER = 'CUSTOMER', FAN = 'FAN', ATHLETE = 'ATHLETE',
  STAFF = 'STAFF', ORGANIZATION = 'ORGANIZATION', SPONSOR = 'SPONSOR', OPERATOR = 'OPERATOR',
}

export class CreatePartyDto {
  @ApiProperty({ enum: PartyType })
  @IsEnum(PartyType)
  partyType: PartyType;

  @ApiProperty({ example: 'Carlos Mendoza' })
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  externalReference?: string;
}
