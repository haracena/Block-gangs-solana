import { PrismaClient, Rarity } from '@prisma/client';

const prisma = new PrismaClient();

const WEAPON_TEMPLATES = [
  {
    id: '1d6c1827-69f7-4ee2-a5cf-a88e9646b1fc', // Metal Baseball Bat
    name: 'Metal Baseball Bat',
    image: '/assets/images/weapons/melee/baseball-bat-metal.webp',
    rarity: Rarity.Rare,
    stats: { damage: 30, accuracy: 90, critChance: 20, breakChance: 0 },
  },
  {
    id: '85adc463-cc3f-4444-a5b0-8a1650becd15', // Wooden Baseball Bat
    name: 'Wooden Baseball Bat',
    image: '/assets/images/weapons/melee/baseball-bat-wooden.webp',
    rarity: Rarity.Uncommon,
    stats: { damage: 25, accuracy: 85, critChance: 15, breakChance: 0 },
  },
  {
    id: '80cb224b-c0c1-4293-9075-13c5aed4400e', // Barbed Wire Baseball Bat
    name: 'Barbed Wire Baseball Bat',
    image: '/assets/images/weapons/melee/baseball-bat-barbed-wire.webp',
    rarity: Rarity.Epic,
    stats: { damage: 35, accuracy: 85, critChance: 25, breakChance: 0 },
  },
  {
    id: 'fists', // Bare Fists
    name: 'Bare Fists',
    image: '/assets/images/weapons/melee/fists.webp',
    rarity: Rarity.Common,
    stats: { damage: 10, accuracy: 90, critChance: 33, breakChance: 0 },
  },
];

// Instances (for testing/seed players)
const WEAPON_INSTANCES = [
  {
    id: 'test-metal-bat',
    templateId: '1d6c1827-69f7-4ee2-a5cf-a88e9646b1fc',
    name: 'Metal Baseball Bat',
    image: '/assets/images/weapons/melee/baseball-bat-metal.webp',
    rarity: Rarity.Rare,
    stats: { damage: 30, accuracy: 90, critChance: 20, breakChance: 0 },
  },
  {
    id: 'test-wooden-bat',
    templateId: '85adc463-cc3f-4444-a5b0-8a1650becd15',
    name: 'Wooden Baseball Bat',
    image: '/assets/images/weapons/melee/baseball-bat-wooden.webp',
    rarity: Rarity.Uncommon,
    stats: { damage: 25, accuracy: 85, critChance: 15, breakChance: 0 },
  },
  {
    id: 'test-barbed-bat',
    templateId: '80cb224b-c0c1-4293-9075-13c5aed4400e',
    name: 'Barbed Wire Baseball Bat',
    image: '/assets/images/weapons/melee/baseball-bat-barbed-wire.webp',
    rarity: Rarity.Epic,
    stats: { damage: 35, accuracy: 85, critChance: 25, breakChance: 0 },
  },
];

async function main() {
  console.log('Seeding Weapon Templates...');

  for (const template of WEAPON_TEMPLATES) {
    await prisma.weaponTemplate.upsert({
      where: { id: template.id },
      update: template,
      create: template,
    });
    console.log(`Template Synced: ${template.name}`);
  }

  console.log('Seeding Weapon Instances...');

  for (const instance of WEAPON_INSTANCES) {
    await prisma.weapon.upsert({
      where: { id: instance.id },
      update: instance,
      create: instance,
    });
    console.log(`Instance Synced: ${instance.id} (${instance.name})`);
  }

  console.log('Done!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
