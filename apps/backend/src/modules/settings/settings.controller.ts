import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('settings')
@Controller('settings')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  getOrg() { return this.settingsService.getOrg(); }

  @Patch()
  updateOrg(@Body() dto: any) { return this.settingsService.updateOrg(dto); }

  @Get('verticals')
  getVerticals(@Query('includeInactive') inc?: string) {
    return this.settingsService.getVerticals(inc === 'true');
  }

  @Post('verticals')
  createVertical(@Body() dto: any) { return this.settingsService.createVertical(dto); }

  @Patch('verticals/:id')
  updateVertical(@Param('id') id: string, @Body() dto: any) {
    return this.settingsService.updateVertical(id, dto);
  }

  @Delete('verticals/:id')
  deleteVertical(@Param('id') id: string) { return this.settingsService.deleteVertical(id); }

  @Get('categories')
  getCategories(@Query('vertical') vertical?: string) {
    return this.settingsService.getCategories(vertical);
  }

  @Post('categories')
  createCategory(@Body() dto: any) { return this.settingsService.createCategory(dto); }

  @Patch('categories/:id')
  updateCategory(@Param('id') id: string, @Body() dto: any) {
    return this.settingsService.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  deleteCategory(@Param('id') id: string) { return this.settingsService.deleteCategory(id); }

  @Get('suppliers')
  getSuppliers() { return this.settingsService.getSuppliers(); }

  @Post('suppliers')
  createSupplier(@Body() dto: any) { return this.settingsService.createSupplier(dto); }

  @Patch('suppliers/:id')
  updateSupplier(@Param('id') id: string, @Body() dto: any) {
    return this.settingsService.updateSupplier(id, dto);
  }

  @Delete('suppliers/:id')
  deleteSupplier(@Param('id') id: string) { return this.settingsService.deleteSupplier(id); }

  @Get('users')
  getUsers() { return this.settingsService.getUsers(); }

  @Post('users')
  createUser(@Body() dto: any) { return this.settingsService.createUser(dto); }

  @Patch('users/:id')
  updateUser(@Param('id') id: string, @Body() dto: any) {
    return this.settingsService.updateUser(id, dto);
  }
}
