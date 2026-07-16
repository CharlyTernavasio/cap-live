import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PartiesService } from './parties.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('parties')
@Controller('parties')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PartiesController {
  constructor(private readonly partiesService: PartiesService) {}

  @Get()
  findAll(@Query('partyType') partyType?: string) {
    return this.partiesService.findAll(partyType);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.partiesService.findOne(id);
  }

  @Get(':id/detail')
  @ApiOperation({ summary: 'Get full party detail with orders and assets' })
  getDetail(@Param('id') id: string) {
    return this.partiesService.getDetail(id);
  }

  @Post()
  create(@Body() dto: any) {
    return this.partiesService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.partiesService.update(id, dto);
  }
}
