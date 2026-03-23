"use client";

import { useQuery } from "@tanstack/react-query";
import { type Weapon } from "./InventoryItem";
import { Zap, Star, Loader2, Target } from "lucide-react";

const rarityColors: Record<string, string> = {
  common: "border-neutral-500 shadow-neutral-500/20 text-neutral-400",
  uncommon: "border-green-500 shadow-green-500/20 text-green-400",
  rare: "border-blue-500 shadow-blue-500/20 text-blue-400",
  epic: "border-purple-500 shadow-purple-500/20 text-purple-400",
  legendary: "border-yellow-500 shadow-yellow-500/20 text-yellow-400",
};

const rarityGlow: Record<string, string> = {
  common: "shadow-[0_0_15px_rgba(115,115,115,0.1)]",
  uncommon: "shadow-[0_0_15px_rgba(34,197,94,0.15)]",
  rare: "shadow-[0_0_15px_rgba(59,130,246,0.15)]",
  epic: "shadow-[0_0_15px_rgba(168,85,247,0.15)]",
  legendary: "shadow-[0_0_25px_rgba(234,179,8,0.2)]",
};

export function EquippedWeaponCard() {
  const { data: weapons = [], isLoading } = useQuery({
    queryKey: ["inventory"],
    queryFn: async () => {
      const token = typeof window !== "undefined" ? localStorage.getItem("blockGangsToken") : null;
      if (!token) return [];

      const response = await fetch(`http://localhost:3005/inventory`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (!response.ok) throw new Error("Failed to fetch inventory");
      return response.json() as Promise<Weapon[]>;
    },
    enabled: true,
  });

  const equippedWeapon = weapons.find((w: any) => w.isEquipped);

  if (isLoading) {
    return (
      <div className="w-full bg-neutral-900/40 rounded-xl border border-white/5 p-8 flex items-center justify-center backdrop-blur-sm">
        <Loader2 className="w-6 h-6 text-primary animate-spin" />
      </div>
    );
  }

  // Fallback weapon logic (Bare Fists)
  const displayWeapon = equippedWeapon ?? {
    id: "fist",
    name: "Bare Fists",
    image: "/assets/images/weapons/melee/fists.webp",
    rarity: "common" as const,
    stats: {
      damage: 10,
      accuracy: 90,
      critChance: 33,
    },
  };

  const displayRarity = displayWeapon.rarity;
  const displayColors = rarityColors[displayRarity] || rarityColors.common;
  const displayGlow = rarityGlow[displayRarity] || rarityGlow.common;

  // Stats fallback
  const stats = (displayWeapon as any).stats || {
    damage: 10,
    accuracy: 90,
    critChance: 33,
  };

  // Extract color classes safely
  const colorParts = displayColors.split(" ");
  const borderClass = colorParts.find((c) => c.startsWith("border-")) || "";
  const textClass = colorParts.find((c) => c.startsWith("text-")) || "";

  return (
    <div
      className={`w-full bg-neutral-900/40 rounded-xl border border-white/5 p-4 backdrop-blur-sm shadow-lg ${displayGlow}`}
    >
      <div className="flex items-center gap-4">
        {/* Weapon Image */}
        <div
          className={`relative size-20 rounded-lg border-2 ${borderClass} bg-neutral-950/80 flex items-center justify-center p-2 shrink-0 shadow-lg`}
        >
          <img
            src={displayWeapon.image}
            alt={displayWeapon.name}
            className="w-full h-full object-contain drop-shadow-2xl"
          />
        </div>

        {/* Weapon Info */}
        <div className="flex-1 min-w-0">
          <p className="font-black uppercase tracking-wider text-sm text-white truncate">
            {displayWeapon.name}
          </p>
          <p
            className={`text-[10px] font-bold uppercase tracking-widest ${textClass} mb-2`}
          >
            {displayRarity}
          </p>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-1">
            <div className="flex flex-col items-center bg-black/40 rounded px-1.5 py-1 border border-white/5">
              <div className="flex gap-1 items-center">
                <Zap className="w-2.5 h-2.5 text-primary mb-0.5" />
                <span className="text-[9px] text-muted-foreground uppercase font-bold">
                  DMG
                </span>
              </div>
              <span className="text-[11px] font-mono font-bold text-primary">
                {stats.damage}
              </span>
            </div>
            <div className="flex flex-col items-center bg-black/40 rounded px-1.5 py-1 border border-white/5">
              <div className="flex gap-1 items-center">
                <Star className="w-2.5 h-2.5 text-yellow-400 mb-0.5" />
                <span className="text-[9px] text-muted-foreground uppercase font-bold">
                  CRIT
                </span>
              </div>
              <span className="text-[11px] font-mono font-bold text-yellow-400">
                {stats.critChance}%
              </span>
            </div>
            <div className="flex flex-col items-center bg-black/40 rounded px-1.5 py-1 border border-white/5">
              <div className="flex gap-1 items-center">
                <Target className="w-2.5 h-2.5 text-blue-400 mb-0.5" />
                <span className="text-[9px] text-muted-foreground uppercase font-bold">
                  ACC
                </span>
              </div>
              <span className="text-[11px] font-mono font-bold text-blue-400">
                {stats.accuracy}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
