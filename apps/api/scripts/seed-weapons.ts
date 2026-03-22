import { PrismaClient, Rarity } from '@prisma/client';

const prisma = new PrismaClient();

const MELEE_WEAPONS = [
  {
    id: 'baseball-bat-metal',
    name: 'Metal Baseball Bat',
    image: 'assets/images/weapons/melee/baseball-bat-metal.webp',
    rarity: Rarity.Epic,
    stats: { damage: 35, accuracy: 80, critChance: 15, breakChance: 4 },
  },
  {
    id: 'baseball-bat-wooden',
    name: 'Wooden Baseball Bat',
    image: 'assets/images/weapons/melee/baseball-bat-wooden.webp',
    rarity: Rarity.Uncommon,
    stats: { damage: 30, accuracy: 75, critChance: 15, breakChance: 15 },
  },
  {
    id: 'barbed-wire-bat',
    name: 'Barbed Wire Baseball Bat',
    image: 'assets/images/weapons/melee/baseball-bat-barbed-wire.webp',
    rarity: Rarity.Rare,
    stats: { damage: 32, accuracy: 75, critChance: 15, breakChance: 15 },
  },
];

async function main() {
  console.log('Seeding weapons...');

  for (const weapon of MELEE_WEAPONS) {
    const existing = await prisma.weapon.findUnique({
      where: { id: weapon.id },
    });

    if (!existing) {
      await prisma.weapon.create({
        data: weapon,
      });
      console.log(`Created: ${weapon.name}`);
    } else {
      // Update image to ensure path is correct
      await prisma.weapon.update({
        where: { id: weapon.id },
        data: { image: weapon.image },
      });
      console.log(`Updated (Image): ${weapon.name}`);
    }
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
