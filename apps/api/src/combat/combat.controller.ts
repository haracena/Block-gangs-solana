import {
  Controller,
  Post,
  Body,
  Request,
  BadRequestException,
  Get,
  Query,
} from '@nestjs/common';
import { CombatService } from './combat.service';

@Controller('combat')
export class CombatController {
  constructor(private readonly combatService: CombatService) {}

  @Post('simulate')
  async simulate(@Body('userId') userId: string, @Body('targetId') targetId: any) {
    if (!targetId) {
      throw new BadRequestException('Valid Target ID is required');
    }
    const safeUserId = userId || 'demo-user-1';
    return this.combatService.simulateCombat(safeUserId, targetId);
  }

  @Post('equip')
  async equipWeapon(@Body('userId') userId: string, @Body('weaponId') weaponId: string) {
    if (!weaponId) {
      throw new BadRequestException('Weapon ID is required');
    }
    const safeUserId = userId || 'demo-user-1';
    return this.combatService.equipWeapon(safeUserId, weaponId);
  }

  @Post('mission')
  async simulateMission(@Body('userId') userId: string, @Body('missionId') missionId: string) {
    if (!missionId) {
      throw new BadRequestException('Mission ID is required');
    }
    const safeUserId = userId || 'demo-user-1';
    return this.combatService.simulateMissionCombat(safeUserId, missionId);
  }

  @Get('history')
  async getHistory(
    @Body('userId') userId: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    const safeUserId = userId || 'demo-user-1';
    return this.combatService.getHistory(safeUserId, Number(page), Number(limit));
  }
}
