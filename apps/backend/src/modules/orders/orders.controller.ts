import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('orders')
@Controller('orders')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  list(@Query('channel') channel?: string, @Query('status') status?: string) {
    return this.ordersService.list(channel, status);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.ordersService.get(id);
  }

  @Post()
  create(@Body() dto: any) {
    return this.ordersService.create(dto);
  }

  @Post(':id/assets')
  @ApiOperation({ summary: 'Assign assets to order' })
  assignAssets(@Param('id') id: string, @Body() dto: { assetIds: string[] }) {
    return this.ordersService.assignAssets(id, dto.assetIds);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: { status: string }) {
    return this.ordersService.updateStatus(id, dto.status);
  }

  @Get('party/:partyId')
  getPartyOrders(@Param('partyId') partyId: string) {
    return this.ordersService.getPartyOrders(partyId);
  }
}
