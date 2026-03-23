import { Controller, Get, Post, Body, Query, BadRequestException } from '@nestjs/common';
import { InventoryService } from './inventory.service';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  async getInventory(@Query('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    return this.inventoryService.getUserInventory(userId);
  }

  @Post('equip')
  async equipWeapon(
    @Body('userId') userId: string,
    @Body('weaponId') weaponId: string,
  ) {
    if (!userId || !weaponId) {
      throw new BadRequestException('userId and weaponId are required');
    }
    return this.inventoryService.equipWeapon(userId, weaponId);
  }

  @Post('unequip')
  async unequipWeapon(@Body('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }
    return this.inventoryService.unequipWeapon(userId);
  }
}
