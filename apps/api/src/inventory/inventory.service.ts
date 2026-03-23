import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { Rarity } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { GAME_CONSTANTS } from '../common/constants';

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

    // Fetch all weapons and templates in our DB to match stats
    // Usamos casts a any temporalmente si el cliente de Prisma no se ha refrescado en el IDE
    const [localWeapons, weaponTemplates] = await Promise.all([
      (this.prisma.weapon as any).findMany({ include: { template: true } }),
      (this.prisma.weaponTemplate as any).findMany(),
    ]);

    const referenceId = user.referenceId || user.id;
    try {
      const apiKey = process.env.GAMESHIFT_API_KEY;
      if (!apiKey) {
        throw new Error('GAMESHIFT_API_KEY not set.');
      }

      this.logger.log(`Fetching Items for Reference ID: ${referenceId}`);

      const response = await fetch(
        `https://api.gameshift.dev/nx/users/${referenceId}/items?perPage=50`,
        {
          headers: { 'x-api-key': apiKey, accept: 'application/json' },
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`GameShift error (${response.status}): ${errorText}`);
        return [];
      }

      const data = (await response.json()) as any;
      const rawItems = data.data || data.items || [];
      
      const assets = rawItems.filter((item: any) => {
        const type = (item.type || '').toLowerCase();
        return type.includes('asset') || type.includes('nft') || type.includes('unique');
      });

      return this.mapItems(
        assets,
        user.equippedWeaponId,
        localWeapons,
        weaponTemplates,
      );
    } catch (error) {
      this.logger.error(`Error fetching assets for ${referenceId}:`, error);
      return [];
    }
  }

  private mapItems(
    items: any[],
    equippedWeaponId: string | null = null,
    localWeapons: any[] = [],
    weaponTemplates: any[] = [],
  ) {
    const itemNames = items.map((i) => i.item?.name || i.name).join(', ');
    this.logger.log(
      `Mapping ${items.length} items from GameShift: [${itemNames}]`,
    );
    return items.map((gsItem: any) => {
      const asset = gsItem.item || gsItem;
      const localWeapon = localWeapons.find((w) => w.id === asset.id);

      // Try multiple ways to find the template/type ID
      let idFromAttributes = '';
      if (asset.attributes && Array.isArray(asset.attributes)) {
        const idAttr = asset.attributes.find(
          (a: any) => a.traitType === 'id' || a.traitType === 'templateId',
        );
        if (idAttr) idFromAttributes = idAttr.value;
      }

      const templateId = asset.templateId || idFromAttributes;

      // Look up template in DB
      const dbTemplate = weaponTemplates.find(
        (t) =>
          t.id === templateId ||
          t.name.toLowerCase() === (asset.name || '').toLowerCase(),
      );

      const isEquipped =
        equippedWeaponId !== null && asset.id === equippedWeaponId;

      // PRIORIDADES DE STATS:
      // 1. Stats de la DB Local (Instancia específica)
      // 2. Stats del Template en la DB (Configuración base)
      // 3. Stats por defecto (Fists)
      const stats =
        localWeapon?.stats ||
        dbTemplate?.stats ||
        GAME_CONSTANTS.DEFAULT_WEAPON.stats;

      if (dbTemplate) {
        return {
          id: asset.id,
          templateId: dbTemplate.id,
          name: dbTemplate.name,
          image: dbTemplate.image,
          rarity: dbTemplate.rarity.toLowerCase(),
          isEquipped,
          stats,
        };
      }

      return {
        id: asset.id,
        templateId,
        name: asset.name || 'Unknown Weapon',
        image:
          asset.imageUrl ||
          asset.image ||
          '/assets/images/weapons/melee/fists.webp',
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
    // Sync weapon data to our local DB (upsert)
    // We only set stats on CREATE, to avoid overwriting custom values from Prisma Studio during UPDATE
    await (this.prisma.weapon as any).upsert({
      where: { id: weaponId },
      update: {
        templateId: weapon.templateId,
        name: weapon.name,
        image: weapon.image,
        rarity: this.mapRarity(weapon.rarity as string),
      },
      create: {
        id: weaponId,
        templateId: weapon.templateId,
        name: weapon.name,
        image: weapon.image,
        rarity: this.mapRarity(weapon.rarity as string),
        stats: weapon.stats || GAME_CONSTANTS.DEFAULT_WEAPON.stats,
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

  async transferItem(senderId: string, itemId: string, recipientId: string) {
    // 1. Resolve sender and recipient
    const [sender, recipient] = await Promise.all([
      this.resolveUser(senderId),
      this.resolveUser(recipientId),
    ]);

    if (!sender) throw new BadRequestException('Sender not found');
    if (!recipient) throw new BadRequestException('Recipient not found');
    if (sender.id === recipient.id) {
      throw new BadRequestException('Cannot transfer to yourself');
    }

    // 2. Verify ownership and equipment status
    if (sender.equippedWeaponId === itemId) {
      throw new BadRequestException(
        'Cannot transfer an equipped weapon. Unequip it first.',
      );
    }

    const inventory = await this.getUserInventory(sender.id);
    const item = inventory.find((i: any) => i.id === itemId);
    if (!item) {
      throw new BadRequestException('You do not own this item on GameShift.');
    }

    // 3. Execute GameShift Transfer
    const apiKey = process.env.GAMESHIFT_API_KEY;
    if (!apiKey) throw new Error('GAMESHIFT_API_KEY not set.');

    const senderRef = sender.referenceId || sender.id;
    const recipientRef = recipient.referenceId || recipient.id;

    this.logger.log(
      `Transferring item ${itemId} from ${sender.username} (Ref: ${senderRef}) to ${recipient.username} (Ref: ${recipientRef})`,
    );

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    const rs = await fetch(
      `https://api.gameshift.dev/nx/users/${senderRef}/items/${itemId}/transfer`,
      {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          destinationUserReferenceId: recipientRef,
          quantity: '1',
          backUrl: `${appUrl}/transfer?transferSuccess=true`,
        }),
      },
    );

    const data = await rs.json();
    this.logger.log('GameShift Transfer Response: ' + JSON.stringify(data));

    if (!rs.ok) {
      this.logger.error(`GameShift Transfer Error: ${JSON.stringify(data)}`);
      throw new BadRequestException(
        data.message || 'GameShift transfer failed.',
      );
    }

    // 4. Update local DB - remove ownership reference if we had one
    // GameShift is the source of truth, so our sync will pick it up on next inventory load.
    // But we should at least ensure it's not equipped by the sender anymore locally.
    await this.prisma.user.update({
      where: { id: sender.id },
      data: {
        equippedWeaponId:
          sender.equippedWeaponId === itemId ? null : sender.equippedWeaponId,
      },
    });

    return {
      success: true,
      transactionId: data.transactionId,
      consentUrl: data.consentUrl || data.url,
    };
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
