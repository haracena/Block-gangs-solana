"use client";

import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type Weapon = {
  id: string;
  name: string;
  image: string;
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary";
  isEquipped?: boolean;
  stats?: {
    damage: number;
    accuracy: number;
    critChance: number;
  };
};

const rarityColors = {
  common: "border-neutral-500 shadow-neutral-500/20",
  uncommon: "border-green-500 shadow-green-500/20",
  rare: "border-blue-500 shadow-blue-500/20",
  epic: "border-purple-500 shadow-purple-500/20",
  legendary: "border-yellow-500 shadow-yellow-500/20",
};

export function InventoryItem({
  weapon,
  onAction,
  isLoading,
}: {
  weapon: Weapon;
  onAction?: (weaponId: string, isEquipped: boolean) => void;
  isLoading?: boolean;
}) {
  const router = useRouter();
  const glowColor =
    weapon.rarity === "legendary"
      ? "from-yellow-500"
      : weapon.rarity === "epic"
        ? "from-purple-500"
        : weapon.rarity === "rare"
          ? "from-blue-500"
          : weapon.rarity === "uncommon"
            ? "from-green-500"
            : "from-neutral-500";

  const textColor =
    weapon.rarity === "legendary"
      ? "text-yellow-500"
      : weapon.rarity === "epic"
        ? "text-purple-500"
        : weapon.rarity === "rare"
          ? "text-blue-500"
          : weapon.rarity === "uncommon"
            ? "text-green-500"
            : "text-neutral-500";

  return (
    <Dialog>
      <DialogTrigger asChild>
        <div
          className={`group relative aspect-square w-full rounded-xl border-2 bg-neutral-950/80 overflow-hidden cursor-pointer transition-all hover:scale-105 hover:z-10 shadow-lg hover:shadow-xl ${rarityColors[weapon.rarity]}`}
          title={weapon.name}
        >
          {/* Background gradient for depth */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent z-10" />

          {/* Rarity Glow Effect */}
          <div
            className={`absolute inset-0 opacity-20 group-hover:opacity-40 transition-opacity bg-gradient-to-tr ${glowColor} to-transparent`}
          />

          {/* Equipped Badge */}
          {weapon.isEquipped && (
            <div className="absolute top-1 right-1 z-30 bg-primary text-primary-foreground text-[8px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded shadow-lg">
              ✓
            </div>
          )}

          <img
            src={weapon.image}
            alt={weapon.name}
            className="absolute inset-0 w-full h-full object-contain p-3 transition-transform group-hover:scale-110 drop-shadow-2xl"
          />

          <div className="absolute bottom-2 left-1 right-1 z-20">
            <p className="text-[10px] sm:text-xs font-black uppercase text-white truncate text-center drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
              {weapon.name}
            </p>
          </div>
        </div>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md border-primary/20 bg-neutral-950/90 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black uppercase tracking-wider text-primary">
            {weapon.name}
          </DialogTitle>
          <DialogDescription className="uppercase tracking-widest text-xs font-bold text-muted-foreground flex gap-2 items-center">
            <span>Rarity:</span>
            <span className={textColor}>{weapon.rarity}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-6 py-4">
          {/* Big Image Showcase */}
          <div
            className={`relative w-48 h-48 rounded-lg border-2 ${rarityColors[weapon.rarity]} shadow-[0_0_30px_rgba(var(--primary),0.2)] overflow-hidden flex items-center justify-center p-4 bg-neutral-900`}
          >
            <div
              className={`absolute inset-0 opacity-20 bg-gradient-to-tr ${glowColor} to-transparent`}
            />
            <img
              src={weapon.image}
              alt={weapon.name}
              className="w-full h-full object-contain relative z-10 drop-shadow-2xl"
            />
          </div>

          {/* Stats Box */}
          <div className="w-full bg-black/50 p-4 rounded-lg border border-white/5 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground font-bold uppercase tracking-wider text-xs">
                Damage
              </span>
              <span className="font-mono text-primary font-bold">
                {weapon.stats?.damage || 10} DMG
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground font-bold uppercase tracking-wider text-xs">
                Accuracy
              </span>
              <span className="font-mono text-white font-bold">
                {weapon.stats?.accuracy || 90}%
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground font-bold uppercase tracking-wider text-xs">
                Crit Chance
              </span>
              <span className="font-mono text-white font-bold">
                {weapon.stats?.critChance || 33}%
              </span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-2">
          <button
            disabled={isLoading}
            onClick={() => onAction?.(weapon.id, !!weapon.isEquipped)}
            className={`h-12 px-6 flex-1 rounded-md font-black uppercase tracking-widest transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed
              ${
                weapon.isEquipped
                  ? "bg-neutral-800 text-white hover:bg-red-900/60 border border-white/10"
                  : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_15px_rgba(var(--primary),0.4)]"
              }`}
          >
            {isLoading
              ? "Procesando..."
              : weapon.isEquipped
                ? "Desequipar"
                : "Equipar"}
          </button>

          {!weapon.isEquipped && (
            <button
              onClick={() => router.push(`/transfer?itemId=${weapon.id}`)}
              className="h-12 w-12 flex items-center justify-center rounded-md bg-neutral-900 border border-white/10 text-primary hover:bg-neutral-800 transition-all hover:scale-105"
              title="Transfer NFT"
            >
              <Send className="w-5 h-5" />
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
