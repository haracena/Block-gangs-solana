import {
  Controller,
  Post,
  Body,
  Request,
  BadRequestException,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CombatService } from './combat.service';

@Controller('combat')
@UseGuards(AuthGuard('jwt'))
export class CombatController {
  constructor(private readonly combatService: CombatService) {}

  @Post('simulate')
  async simulate(@Request() req: any, @Body('targetId') targetId: any) {
    if (!targetId) {
      throw new BadRequestException('Valid Target ID is required');
    }
    return this.combatService.simulateCombat(req.user.id, targetId);
  }

  @Post('equip')
  async equipWeapon(@Request() req: any, @Body('weaponId') weaponId: string) {
    if (!weaponId) {
      throw new BadRequestException('Weapon ID is required');
    }
    return this.combatService.equipWeapon(req.user.id, weaponId);
  }

  @Post('mission')
  async simulateMission(
    @Request() req: any,
    @Body('missionId') missionId: string,
  ) {
    if (!missionId) {
      throw new BadRequestException('Mission ID is required');
    }
    return this.combatService.simulateMissionCombat(req.user.id, missionId);
  }

  @Get('history')
  async getHistory(
    @Request() req: any,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    return this.combatService.getHistory(
      req.user.id,
      Number(page),
      Number(limit),
    );
  }
}
