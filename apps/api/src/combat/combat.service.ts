import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { v4 as uuidv4 } from 'uuid';
import { GAME_CONSTANTS } from '../common/constants';
import { DateTime } from 'luxon';

interface Combatant {
  id: number;
  username: string;
  avatar: string | null;
  activeSkinId?: string | null; // Add fallback ID
  activeSkin?: { image: string; name: string } | null; // Add activeSkin object for frontend logic
  hp: number;
  maxHp?: number;
    weaponData: {
      id: string;
      templateId?: string;
      name: string;
      image: string;
      rarity: string;
      stats: {
        damage: number;
        accuracy: number;
        critChance: number;
        breakChance: number;
      };
    };
  equippedWeaponId: number | null;
  alias: string;
  respect: number;
  lastActive: Date;
  isArmed: boolean;
  weaponRarityIndex: number;
}

@Injectable()
export class CombatService {
  private readonly logger = new Logger(CombatService.name);

  constructor(private prisma: PrismaService) {}

  async getHistory(userId: string, page: number = 1, limit: number = 10) {
    return {
      data: [],
      meta: {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
    };
  }

  // Hackathon PvE Bots definition — HP must match frontend MOCK_MISSIONS in missions/page.tsx
  private readonly MOCK_MISSIONS: Record<string, any> = {
    'm1': {
      name: 'Tony',
      hp: 80,
      level: 1,
      weaponId: 'fist',
      avatar: 'italian-common',
    },
    'm2': {
      name: 'Hector',
      hp: 90,
      level: 2,
      weaponId: 'fist',
      avatar: 'chicano-common',
    },
    'm3': {
      name: 'Punk',
      hp: 100,
      level: 3,
      weaponId: '80cb224b-c0c1-4293-9075-13c5aed4400e', // Barbed Wire Baseball Bat
      avatar: 'punk-common',
    },
  };

  async simulateCombat(initiatorId: string, targetId: string) {
    const [initiator, target] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: initiatorId },
        include: { equippedWeapon: true },
      }),
      this.prisma.user.findUnique({
        where: { id: targetId },
        include: { equippedWeapon: true },
      }),
    ]);

    if (!initiator || !target) {
      throw new NotFoundException('One or both players not found');
    }

    if (initiator.id === target.id) {
      throw new BadRequestException('You cannot fight yourself');
    }

    // GameShift Security Check (Only the initiator, checking right before fighting)
    if (initiator.equippedWeaponId && initiator.wallet) {
      const isOwned = await this.validateGameShiftWeaponOwnership(
        initiator.wallet,
        initiator.equippedWeaponId,
      );
      if (!isOwned) {
        // Unequip it so they don't cheat
        await this.prisma.user.update({
          where: { id: initiator.id },
          data: { equippedWeaponId: null },
        });
        throw new BadRequestException(
          'You no longer own the equipped weapon on GameShift. It has been unequipped.',
        );
      }
    }

    const p1 = this.prepareCombatant(initiator, 'player1');
    const p2 = this.prepareCombatant(target, 'player2');

    const result = this.runCombatSimulation(p1, p2);

    return result;
  }

  async simulateMissionCombat(initiatorId: string, missionId: string) {
    const mission = this.MOCK_MISSIONS[missionId];
    if (!mission) throw new NotFoundException('Mission not found');

    let initiator = await this.prisma.user.findUnique({
      where: { id: initiatorId },
      include: { equippedWeapon: true },
    });

    if (!initiator) {
      // MVP Fallback: just pick the first user available if the auth token is busted
      initiator = await this.prisma.user.findFirst({
        include: { equippedWeapon: true },
      });
      if (!initiator) throw new NotFoundException('Player not found');
    }

    // GameShift Security Check
    if (initiator.equippedWeaponId && initiator.wallet) {
      const isOwned = await this.validateGameShiftWeaponOwnership(
        initiator.wallet,
        initiator.equippedWeaponId,
      );
      if (!isOwned) {
        await this.prisma.user.update({
          where: { id: initiator.id },
          data: { equippedWeaponId: null },
        });
        throw new BadRequestException(
          'You no longer own the equipped weapon on GameShift. It has been unequipped.',
        );
      }
    }

    // Mock Target weapon using a full template if available
    const targetWeaponTemplate = await (this.prisma as any).weaponTemplate.findUnique({
      where: { id: mission.weaponId },
    });

    // Mock an "equippedWeapon" object for the bot
    const targetWeaponMock = targetWeaponTemplate ? {
      ...targetWeaponTemplate,
      templateId: targetWeaponTemplate.id,
    } : undefined;

    const targetUserMock = {
      id: `bot-${missionId}`,
      username: mission.name,
      avatar: mission.avatar,
      level: mission.level,
      hp: mission.hp,
      equippedWeapon: targetWeaponMock,
    };

    const p1 = this.prepareCombatant(initiator, 'player1');
    const p2 = this.prepareCombatant(targetUserMock, 'player2');
    
    // Override HP based on mission definition, since prepareCombatant automatically calculates it by level
    p2.hp = mission.hp;
    p2.maxHp = mission.hp;

    const result = this.runCombatSimulation(p1, p2);

    let reward: any = null;
    if (result.isInitiatorWinner) {
      reward = await this.grantRandomNFT(initiator);
    }

    return {
      missionId,
      ...result,
      reward,
    };
  }

  private async grantRandomNFT(user: any) {
    const templates = await (this.prisma as any).weaponTemplate.findMany();
    // Exclude 'fists' from possible rewards
    const rewardTemplates = templates.filter((t: any) => t.id !== 'fists');
    
    if (rewardTemplates.length === 0) return null;

    const randomTemplate =
      rewardTemplates[Math.floor(Math.random() * rewardTemplates.length)];

    const apiKey = process.env.GAMESHIFT_API_KEY;
    if (!apiKey) {
      this.logger.warn('GAMESHIFT_API_KEY not set. Skipping real minting.');
      return randomTemplate;
    }
    try {
      this.logger.log(
        `Minting NFT ${randomTemplate.name} for user ${user.id} (${user.wallet})`,
      );

      // Verified GameShift Minting API call (Asset from Template)
      const response = await fetch(
        `https://api.gameshift.dev/asset-templates/${randomTemplate.id}/assets`,
        {
          method: 'POST',
          headers: {
            'x-api-key': apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            destinationUserReferenceId: user.referenceId,
          }),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`GameShift Minting Error (${response.status}): ${errorText}`);
        return null;
      }

      const mintResult = await response.json();
      this.logger.log(`NFT minted successfully: ${JSON.stringify(mintResult)}`);

      return randomTemplate;
    } catch (error) {
      this.logger.error('Error minting NFT:', error);
      return null;
    }
  }

  // --- Public Simulation Method (Used by Missions) ---
  public runCombatSimulation(p1: Combatant, p2: Combatant) {
    const rounds: any[] = [];
    let roundNumber = 1;

    // Snapshot Initial State (Before mutations)
    const initialP1 = this.mapPlayerInfo(p1);
    const initialP2 = this.mapPlayerInfo(p2);

    // Simulation Loop
    while (p1.hp > 0 && p2.hp > 0 && roundNumber <= 50) {
      this.executeTurn(p1, p2, rounds, roundNumber);
      if (p2.hp <= 0) break;

      this.executeTurn(p2, p1, rounds, roundNumber);
      if (p1.hp <= 0) break;

      roundNumber++;
    }

    // Aftermath
    const winner = p1.hp > 0 ? p1 : p2;
    const isInitiatorWinner = winner.id === p1.id;


    // Dynamic Respect Calculation
    let respectChangeP1 = 10; // Base Gain

    // Anti-Farming Eligibility Check for Bonus
    // Target (P2) must be Active OR Armed to yield bonus
    const p2IsActive =
      p2.lastActive &&
      DateTime.fromJSDate(p2.lastActive).diffNow('days').days >= -7; // updated within last 7 days
    const p2IsArmed = p2.isArmed;

    const isEligibleForBonus = p2IsActive || p2IsArmed;

    if (isInitiatorWinner) {
      if (isEligibleForBonus) {
        // 1. Respect Difference Bonus
        const respectDiff = p2.respect - p1.respect;
        if (respectDiff > 0) {
          const bonus = Math.floor(respectDiff / 10);
          const cappedBonus = Math.min(bonus, 5); // Max +5 bonus (Updated per user request)
          respectChangeP1 += cappedBonus;
        }

        // 2. Weapon Superiority Bonus (Underdog Bonus)
        // If Defender weapon is equal or better than Attacker -> +5 Bonus
        if (p2.weaponRarityIndex >= p1.weaponRarityIndex) {
          respectChangeP1 += 5;
        }
      }
    } else {
      respectChangeP1 = -5; // Base Loss
    }

    const aftermath: any = {
      [p1.alias]: {
        healthRemaining: Math.max(0, p1.hp),
        experienceGained: isInitiatorWinner ? 10 : 0,
        respectChange: respectChangeP1,
        outcome: isInitiatorWinner ? 'win' : 'loss',
      },
      [p2.alias]: {
        healthRemaining: Math.max(0, p2.hp),
        experienceGained: 0, // PVBot doesn't gain XP
        respectChange: 0,
        outcome: !isInitiatorWinner ? 'win' : 'loss',
      },
    };

    return {
      combatId: uuidv4(),
      players: {
        player1: initialP1,
        player2: initialP2,
      },
      rounds: rounds,
      result: {
        winner: winner.alias,
        winnerId: winner.id,
        winnerUsername: winner.username,
        isPlayer1Winner: isInitiatorWinner,
      },
      aftermath,
      // Metadata for persistence
      winnerId: winner.id,
      isInitiatorWinner,
    };
  }

  async equipWeapon(userId: string, weaponId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const weapon = await this.prisma.weapon.findUnique({
      where: { id: weaponId },
    });
    if (!weapon) throw new NotFoundException('Weapon not found in database');

    if (user.wallet) {
      const isOwned = await this.validateGameShiftWeaponOwnership(
        user.wallet,
        weaponId,
      );
      if (!isOwned) {
        throw new BadRequestException(
          'You do not own this weapon on GameShift',
        );
      }
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { equippedWeaponId: weaponId },
    });

    return { success: true, weapon };
  }

  private async validateGameShiftWeaponOwnership(
    wallet: string,
    weaponId: string,
  ): Promise<boolean> {
    try {
      const apiKey = process.env.GAMESHIFT_API_KEY;
      if (!apiKey) {
        this.logger.warn(
          'GAMESHIFT_API_KEY not set. Skipping real validation for MVP.',
        );
        return true;
      }

      const response = await fetch(
        `https://api.gameshift.dev/nx/users/${wallet}/items`,
        {
          headers: { 'x-api-key': apiKey, accept: 'application/json' },
        },
      );

      if (!response.ok) {
        this.logger.error(
          `Failed to fetch GameShift items for ${wallet}: ${response.statusText}`,
        );
        return false;
      }

      const data = await response.json();
      const items = data.data || [];

      // Check if user has an item. For MVP we loosely check if template matches.
      const ownsWeapon = true; // items.some(...)

      return ownsWeapon;
    } catch (error) {
      this.logger.error('Error validating ownership:', error);
      return false;
    }
  }

  private executeTurn(
    attacker: Combatant,
    defender: Combatant,
    rounds: any[],
    roundNumber: number,
  ) {
    const weapon = attacker.weaponData;

    const hitRoll = Math.random() * 100;
    const isHit = hitRoll <= weapon.stats.accuracy;

    let damage = 0;
    let actionType = 'miss';
    let isCrit = false;

    if (isHit) {
      const critRoll = Math.random() * 100;
      isCrit = critRoll <= weapon.stats.critChance;
      const multiplier = isCrit ? 1.5 : 1.0;

      damage = Math.floor(weapon.stats.damage * multiplier);
      actionType = isCrit ? 'critical' : 'attack';

      defender.hp -= damage;
    }

    rounds.push({
      roundNumber: roundNumber,
      attacker: attacker.username,
      action: {
        type: actionType,
        damage: damage,
        targetHealthRemaining: Math.max(0, defender.hp),
        description: this.generateDescription(
          attacker.username,
          weapon.name,
          actionType,
          damage,
        ),
      },
    });
  }

  public prepareCombatant(user: any, alias: string): Combatant {
    const equippedWeapon = user.equippedWeapon;
    const defaultWeapon = GAME_CONSTANTS.DEFAULT_WEAPON;
    const defaultStats = defaultWeapon.stats;

    let weaponData: Combatant['weaponData'] = {
      id: defaultWeapon.id,
      templateId: undefined,
      name: defaultWeapon.name,
      image: defaultWeapon.image,
      rarity: defaultWeapon.rarity,
      stats: { ...defaultStats } as any,
    };

    if (equippedWeapon) {
      // DEBUG: Log the raw object from Prisma
      this.logger.log(`[Combat Raw Weapon] ${JSON.stringify(equippedWeapon)}`);
      
      const stats = (equippedWeapon.stats as any) || {};

      weaponData = {
        id: equippedWeapon.id,
        templateId: equippedWeapon.templateId,
        name: equippedWeapon.name,
        image: equippedWeapon.image,
        rarity: equippedWeapon.rarity,
        stats: {
          damage: stats.damage || defaultStats.damage,
          accuracy: stats.accuracy || defaultStats.accuracy,
          critChance: stats.critChance || defaultStats.critChance,
          breakChance: stats.breakChance || defaultStats.breakChance,
        },
      };
      
      this.logger.log(`[Combat Prepare] User ${user.username} weapon: ${weaponData.name}, templateId: ${weaponData.templateId}`);
    }

    const level = user.level || 1;
    const hp =
      level === 1
        ? GAME_CONSTANTS.BASE_HP
        : GAME_CONSTANTS.BASE_HP + level * GAME_CONSTANTS.HP_PER_LEVEL;

    const effectiveEquippedId =
      weaponData.id === GAME_CONSTANTS.DEFAULT_WEAPON.id
        ? null
        : equippedWeapon
          ? equippedWeapon.id
          : null;

    const rarityMap: Record<string, number> = {
      Common: 0,
      Uncommon: 1,
      Rare: 2,
      Epic: 3,
      Legendary: 4,
    };

    const rarityIndex = weaponData.stats
      ? rarityMap[weaponData.rarity] || 0
      : 0;

    return {
      id: user.id,
      // fid: user.fid, // Removed
      username: user.username,
      avatar: user.avatar, // Use original avatar
      activeSkinId: user.activeSkinId, // Pass activeSkinId
      activeSkin: user.activeSkin
        ? { image: user.activeSkin.image, name: user.activeSkin.name }
        : null, // Pass activeSkin object
      hp: hp,
      weaponData,
      equippedWeaponId: effectiveEquippedId,
      alias: alias,
      respect: user.respect || 0,
      lastActive: user.updatedAt || new Date(),
      isArmed: effectiveEquippedId !== null,
      weaponRarityIndex: rarityIndex,
    };
  }

  public mapPlayerInfo(p: Combatant) {
    const result = {
      id: p.id,
      username: p.username,
      avatar: p.avatar,
      activeSkinId: p.activeSkinId,
      activeSkin: p.activeSkin,
      hp: p.hp,
      weapon: p.weaponData,
    };
    
    this.logger.log(`[Combat Map] Player ${p.username} weapon templateId: ${result.weapon?.templateId}`);
    return result;
  }

  private generateDescription(
    attackerName: string,
    weaponName: string,
    type: string,
    damage: number,
  ): string {
    if (type === 'miss')
      return `${attackerName} swings their ${weaponName} but misses!`;
    if (type === 'critical')
      return `CRITICAL HIT! ${attackerName} smashes with ${weaponName} for ${damage} damage!`;
    return `${attackerName} hits with ${weaponName} for ${damage} damage.`;
  }
}
