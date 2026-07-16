import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { IdentifiersService } from './identifiers.service';
import { CreateIdentifierDto } from './dto/create-identifier.dto';

@ApiTags('identifiers')
@Controller('identifiers')
export class IdentifiersController {
  constructor(private readonly identifiersService: IdentifiersService) {}

  @Get('resolve')
  @ApiOperation({ summary: 'Resolve identifier value → asset (core lookup)' })
  @ApiQuery({ name: 'value', required: true })
  @ApiQuery({ name: 'type', required: false })
  resolve(@Query('value') value: string, @Query('type') type?: string) {
    return this.identifiersService.resolve(value, type);
  }

  @Get('asset/:assetId')
  @ApiOperation({ summary: 'Get all identifiers for an asset' })
  findByAsset(@Param('assetId') assetId: string) {
    return this.identifiersService.findByAsset(assetId);
  }

  @Post()
  @ApiOperation({ summary: 'Add identifier to asset' })
  create(@Body() dto: CreateIdentifierDto) {
    return this.identifiersService.create(dto);
  }

  @Patch(':id/deactivate')
  @ApiOperation({ summary: 'Deactivate identifier' })
  deactivate(@Param('id') id: string) {
    return this.identifiersService.deactivate(id);
  }
}
