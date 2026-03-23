import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { InventoryService } from './inventory.service';

@Controller('inventory')
@UseGuards(AuthGuard('jwt'))
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  async getInventory(@Request() req: any) {
    return this.inventoryService.getUserInventory(req.user.id);
  }

  @Post('equip')
  async equipWeapon(@Request() req: any, @Body('weaponId') weaponId: string) {
    if (!weaponId) {
      throw new BadRequestException('weaponId is required');
    }
    return this.inventoryService.equipWeapon(req.user.id, weaponId);
  }

  @Post('unequip')
  async unequipWeapon(@Request() req: any) {
    return this.inventoryService.unequipWeapon(req.user.id);
  }

  @Post('transfer')
  async transferItem(
    @Request() req: any,
    @Body('itemId') itemId: string,
    @Body('recipientId') recipientId: string,
  ) {
    if (!itemId || !recipientId) {
      throw new BadRequestException('itemId and recipientId are required');
    }
    return this.inventoryService.transferItem(req.user.id, itemId, recipientId);
  }
}
