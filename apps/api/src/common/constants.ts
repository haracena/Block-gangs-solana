import { Rarity } from '@prisma/client';

export const GAME_CONSTANTS = {
  DEFAULT_WEAPON: {
    id: 'fists',
    name: 'Fist',
    rarity: Rarity.Common,
    image: 'assets/images/weapons/melee/fists.webp',
    stats: {
      damage: 10,
      accuracy: 90,
      critChance: 33,
      breakChance: 0,
    },
  },
  BASE_HP: 100,
  HP_PER_LEVEL: 2,
  PVP_ENERGY_COST: 20,
};
