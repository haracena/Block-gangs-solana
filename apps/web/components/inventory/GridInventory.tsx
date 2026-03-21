import { InventoryItem, type Weapon } from "./InventoryItem";

const DUMMY_WEAPONS: Weapon[] = [
  {
    id: "1",
    name: "Bare Fists",
    image: "/assets/images/weapons/melee/fists.webp",
    rarity: "common",
  },
  {
    id: "2",
    name: "Wooden Bat",
    image: "/assets/images/weapons/melee/baseball-bat-wooden.webp",
    rarity: "uncommon",
  },
  {
    id: "3",
    name: "Metal Bat",
    image: "/assets/images/weapons/melee/baseball-bat-metal.webp",
    rarity: "rare",
  },
  {
    id: "4",
    name: "Barbed Wire Bat",
    image: "/assets/images/weapons/melee/baseball-bat-barbed-wire.webp",
    rarity: "epic",
  },
];

export function GridInventory() {
  const TOTAL_SLOTS = 12;

  return (
    <div className="w-full bg-neutral-900/40 p-6 rounded-xl border border-white/5 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-6 border-b border-primary/20 pb-4">
        <h3 className="text-xl font-black uppercase tracking-widest text-primary flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          Arsenal
        </h3>
        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          {DUMMY_WEAPONS.length} / {TOTAL_SLOTS} Slots
        </span>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {DUMMY_WEAPONS.map((weapon) => (
          <InventoryItem key={weapon.id} weapon={weapon} />
        ))}
        {Array.from({ length: Math.max(0, TOTAL_SLOTS - DUMMY_WEAPONS.length) }).map(
          (_, i) => (
            <div
              key={`empty-${i}`}
              className="aspect-square w-full rounded-xl border-2 border-dashed border-muted/20 bg-neutral-950/20 backdrop-blur-sm flex items-center justify-center opacity-50"
            >
              <div className="w-8 h-8 rounded-full border border-muted/10 bg-neutral-900/50" />
            </div>
          ),
        )}
      </div>
    </div>
  );
}
