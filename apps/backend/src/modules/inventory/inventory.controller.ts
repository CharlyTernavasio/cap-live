import { Controller, Get, Post, Patch, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { CreateSessionDto } from './dto/create-session.dto';

@ApiTags('inventory')
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('sessions')
  @ApiOperation({ summary: 'List all inventory sessions' })
  findAllSessions() {
    return this.inventoryService.findAllSessions();
  }

  @Post('sessions')
  @ApiOperation({ summary: 'Create inventory session' })
  createSession(@Body() dto: CreateSessionDto) {
    return this.inventoryService.createSession(dto);
  }

  @Get('sessions/:id/result')
  @ApiOperation({ summary: 'Get session result: expected vs detected vs missing vs unknown' })
  getSessionResult(@Param('id') id: string) {
    return this.inventoryService.getSessionResult(id);
  }

  @Patch('sessions/:id/close')
  @ApiOperation({ summary: 'Close inventory session' })
  closeSession(@Param('id') id: string) {
    return this.inventoryService.closeSession(id);
  }
}
