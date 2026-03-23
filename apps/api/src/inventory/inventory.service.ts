import { Injectable, Logger } from '@nestjs/common';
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
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    const referenceId = user?.referenceId || user?.id || userId;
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
      // Extract the item data and filter for Assets (NFTs) while ignoring currencies
      const rawItems = data.data || [];
      const assets = rawItems.filter((item: any) => {
        return item.type === 'Asset' || item.type === 'UniqueAsset';
      });

      return this.mapItems(assets);
    } catch (error) {
      this.logger.error(`Error fetching assets for ${referenceId}:`, error);
      return [];
    }
  }

  private mapItems(items: any[]) {
    this.logger.log(`Mapping ${items.length} items from GameShift...`);
    return items.map((gsItem: any) => {
      const asset = gsItem.item || gsItem;
      
      // Try multiple ways to find the template/type ID
      let idFromAttributes = '';
      if (asset.attributes && Array.isArray(asset.attributes)) {
        const idAttr = asset.attributes.find((a: any) => a.traitType === 'id' || a.traitType === 'templateId');
        if (idAttr) idFromAttributes = idAttr.value;
      }

      const templateId = asset.templateId || idFromAttributes;

      // Try to find a matching template by templateId (UUID or attribute ID)
      const template = GAME_CONSTANTS.NFT_TEMPLATES.find(
        (t) => 
          t.id === templateId || 
          t.name.toLowerCase() === (asset.name || '').toLowerCase() ||
          t.id === idFromAttributes,
      );

      if (template) {
        return {
          id: asset.id, // unique item ID
          templateId: template.id,
          name: template.name,
          image: template.image,
          rarity: template.rarity.toLowerCase(),
        };
      }

      // Fallback: use raw data from GameShift
      return {
        id: asset.id,
        name: asset.name || 'Unknown Weapon',
        image: asset.imageUrl || asset.image || '/assets/images/weapons/melee/fists.webp',
        rarity: (asset.rarity || 'common').toLowerCase(),
      };
    });
  }
}
