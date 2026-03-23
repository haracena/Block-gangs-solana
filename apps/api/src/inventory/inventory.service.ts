import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { Rarity } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { GAME_CONSTANTS } from '../common/constants';

interface GameShiftItem {
  id: string;
  templateId?: string;
  name?: string;
  image?: string;
  rarity?: string;
}

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(private prisma: PrismaService) {}

  async getUserInventory(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ id: userId }, { referenceId: userId }],
      },
      select: { id: true, referenceId: true, equippedWeaponId: true },
    });

    if (!user) {
      this.logger.warn(`User ${userId} not found in database.`);
      return [];
    }

    // Fetch all weapons in our DB to match stats
    const localWeapons = await this.prisma.weapon.findMany();

    const referenceId = user.referenceId || user.id;
    try {
      const apiKey = process.env.GAMESHIFT_API_KEY;
      if (!apiKey) {
        throw new Error('GAMESHIFT_API_KEY not set.');
      }

      this.logger.log(`Fetching Items for Reference ID: ${referenceId}`);

      const response = await fetch(
        `https://api.gameshift.dev/nx/users/${referenceId}/items`,
        {
          headers: { 'x-api-key': apiKey, accept: 'application/json' },
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`GameShift error (${response.status}): ${errorText}`);
        return [];
      }

      const data = (await response.json()) as { data: any[] };
      const rawItems = data.data || [];
      const assets = rawItems.filter((item: any) => {
        return item.type === 'Asset' || item.type === 'UniqueAsset';
      });

      return this.mapItems(assets, user.equippedWeaponId, localWeapons);
    } catch (error) {
      this.logger.error(`Error fetching assets for ${referenceId}:`, error);
      return [];
    }
  }

  private mapItems(items: any[], equippedWeaponId: string | null = null, localWeapons: any[] = []) {
    this.logger.log(`Mapping ${items.length} items from GameShift...`);
    return items.map((gsItem: any) => {
      const asset = gsItem.item || gsItem;
      
      const localWeapon = localWeapons.find(w => w.id === asset.id);
      
      // Try multiple ways to find the template/type ID
      let idFromAttributes = '';
      if (asset.attributes && Array.isArray(asset.attributes)) {
        const idAttr = asset.attributes.find((a: any) => a.traitType === 'id' || a.traitType === 'templateId');
        if (idAttr) idFromAttributes = idAttr.value;
      }

      const templateId = asset.templateId || idFromAttributes;

      const template = GAME_CONSTANTS.NFT_TEMPLATES.find(
        (t) => 
          t.id === templateId || 
          t.name.toLowerCase() === (asset.name || '').toLowerCase() ||
          t.id === idFromAttributes,
      );

      const isEquipped = equippedWeaponId !== null && asset.id === equippedWeaponId;
      const stats = localWeapon?.stats || GAME_CONSTANTS.DEFAULT_WEAPON.stats;

      if (template) {
        return {
          id: asset.id,
          templateId: template.id,
          name: template.name,
          image: template.image,
          rarity: template.rarity.toLowerCase(),
          isEquipped,
          stats,
        };
      }

      return {
        id: asset.id,
        name: asset.name || 'Unknown Weapon',
        image: asset.imageUrl || asset.image || '/assets/images/weapons/melee/fists.webp',
        rarity: (asset.rarity || 'common').toLowerCase(),
        isEquipped,
        stats,
      };
    });
  }

  /** Resolve a user by internal id OR gameshift referenceId */
  private async resolveUser(userId: string) {
    return this.prisma.user.findFirst({
      where: {
        OR: [{ id: userId }, { referenceId: userId }],
      },
    });
  }

  async equipWeapon(userId: string, weaponId: string) {
    // 1. Resolve user (accept both internal id and referenceId)
    const user = await this.resolveUser(userId);
    if (!user) throw new Error(`User not found: ${userId}`);

    // 2. Verify ownership — weapon must be in their GameShift inventory
    const inventory = await this.getUserInventory(user.id);
    const weapon = inventory.find((w: any) => w.id === weaponId);
    if (!weapon) throw new Error(`Weapon ${weaponId} not in user inventory`);

    // Sync weapon data to our local DB (upsert)
    // We only set stats on CREATE, to avoid overwriting custom values from Prisma Studio during UPDATE
    await this.prisma.weapon.upsert({
      where: { id: weaponId },
      update: {
        name: weapon.name,
        image: weapon.image,
        rarity: this.mapRarity(weapon.rarity as string),
      },
      create: {
        id: weaponId,
        name: weapon.name,
        image: weapon.image,
        rarity: this.mapRarity(weapon.rarity as string),
        stats: GAME_CONSTANTS.DEFAULT_WEAPON.stats,
      },
    });

    // Update user's equipped weapon
    await this.prisma.user.update({
      where: { id: user.id },
      data: { equippedWeaponId: weaponId },
    });

    return { success: true, weaponId };
  }

  async unequipWeapon(userId: string) {
    // 1. Resolve user
    const user = await this.resolveUser(userId);
    if (!user) throw new BadRequestException('User not found');

    // 2. Clear equippedWeaponId
    await this.prisma.user.update({
      where: { id: user.id },
      data: { equippedWeaponId: null },
    });

    return { success: true };
  }

  private mapRarity(rarityStr: string): Rarity {
    const r = rarityStr.toLowerCase();
    if (r.includes('uncommon')) return Rarity.Uncommon;
    if (r.includes('rare')) return Rarity.Rare;
    if (r.includes('epic')) return Rarity.Epic;
    if (r.includes('legendary')) return Rarity.Legendary;
    return Rarity.Common;
  }
}
