import { Controller, Get, Post, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ReceptionService } from './reception.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('reception')
@Controller('reception')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReceptionController {
  constructor(private readonly receptionService: ReceptionService) {}

  @Get()
  list() { return this.receptionService.list(); }

  @Get(':id')
  get(@Param('id') id: string) { return this.receptionService.get(id); }

  @Post()
  @ApiOperation({ summary: 'Create reception order' })
  create(@Body() dto: any) { return this.receptionService.create(dto); }

  @Patch(':id/start')
  @ApiOperation({ summary: 'Start reception' })
  start(@Param('id') id: string) { return this.receptionService.startReception(id); }

  @Post(':id/scan')
  @ApiOperation({ summary: 'Process scanned tag' })
  scan(@Param('id') id: string, @Body() dto: any) {
    return this.receptionService.processTag(id, dto);
  }

  @Patch(':id/complete')
  @ApiOperation({ summary: 'Complete reception' })
  complete(@Param('id') id: string) { return this.receptionService.completeReception(id); }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel reception' })
  cancel(@Param('id') id: string) { return this.receptionService.cancelReception(id); }
}
