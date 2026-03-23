import { Rarity } from '@prisma/client';

export const GAME_CONSTANTS = {
  DEFAULT_WEAPON: {
    id: 'fist',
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
  NFT_TEMPLATES: [
    {
      id: '1d6c1827-69f7-4ee2-a5cf-a88e9646b1fc', // Metal Baseball Bat
      name: 'Metal Baseball Bat',
      image: '/assets/images/weapons/melee/baseball-bat-metal.webp',
      rarity: Rarity.Epic,
    },
    {
      id: '80cb224b-c0c1-4293-9075-13c5aed4400e', // Barbed Wire Baseball Bat
      name: 'Barbed Wire Baseball Bat',
      image: '/assets/images/weapons/melee/baseball-bat-barbed-wire.webp',
      rarity: Rarity.Rare,
    },
    {
      id: '85adc463-cc3f-4444-a5b0-8a1650becd15', // Wooden Baseball Bat
      name: 'Wooden Baseball Bat',
      image: '/assets/images/weapons/melee/baseball-bat-wooden.webp',
      rarity: Rarity.Uncommon,
    },
  ],
};
