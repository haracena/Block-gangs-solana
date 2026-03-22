import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  BadRequestException,
  Get,
  Query,
} from '@nestjs/common';
import { CombatService } from './combat.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiBody } from '@nestjs/swagger';

@ApiTags('combat')
@Controller('combat')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CombatController {
  constructor(private readonly combatService: CombatService) {}

  @Post('simulate')
  @ApiOperation({ summary: 'Simulate combat between two players' })
  @ApiBody({ schema: { example: { targetId: 'user-uuid' } } })
  async simulate(@Request() req, @Body('targetId') targetId: any) {
    if (!targetId) {
      throw new BadRequestException('Valid Target ID is required');
    }
    // Initiator is the one calling the endpoint
    return this.combatService.simulateCombat(req.user.id, targetId);
  }

  @Post('equip')
  @ApiOperation({ summary: 'Equip a weapon from GameShift inventory' })
  @ApiBody({ schema: { example: { weaponId: 'baseball-bat-metal' } } })
  async equipWeapon(@Request() req, @Body('weaponId') weaponId: string) {
    if (!weaponId) {
      throw new BadRequestException('Weapon ID is required');
    }
    return this.combatService.equipWeapon(req.user.id, weaponId);
  }

  @Post('mission')
  @ApiOperation({ summary: 'Simulate combat against a PvE mission bot' })
  @ApiBody({ schema: { example: { missionId: 'm1' } } })
  async simulateMission(@Request() req, @Body('missionId') missionId: string) {
    if (!missionId) {
      throw new BadRequestException('Mission ID is required');
    }
    return this.combatService.simulateMissionCombat(req.user.id, missionId);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get combat history for current user' })
  async getHistory(
    @Request() req,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    return this.combatService.getHistory(req.user.id, Number(page), Number(limit));
  }
}
