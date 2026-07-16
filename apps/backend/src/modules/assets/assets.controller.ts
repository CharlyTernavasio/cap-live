import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AssetsService } from './assets.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('assets')
@Controller('assets')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Get()
  findAll(
    @Query('productId') productId?: string,
    @Query('status')    status?:    string,
    @Query('locationId')locationId?: string,
  ) {
    const cleanProductId  = productId  && productId  !== 'undefined' && productId  !== 'null' ? productId  : undefined;
    const cleanStatus     = status     && status     !== 'undefined' && status     !== 'null' ? status     : undefined;
    const cleanLocationId = locationId && locationId !== 'undefined' && locationId !== 'null' ? locationId : undefined;
    return this.assetsService.findAll({ productId: cleanProductId, status: cleanStatus, locationId: cleanLocationId });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.assetsService.findOne(id);
  }

  @Get(':id/timeline')
  getTimeline(@Param('id') id: string) {
    return this.assetsService.getTimeline(id);
  }

  @Post()
  create(@Body() dto: any) {
    return this.assetsService.create(dto);
  }

  @Post('bulk')
  bulkCreate(@Body() dto: any) {
    return this.assetsService.bulkCreate(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.assetsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.assetsService.remove(id);
  }
}
