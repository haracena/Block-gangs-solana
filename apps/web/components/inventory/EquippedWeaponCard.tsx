"use client";

import { useState, useEffect } from "react";
import { Sword, Zap, Shield, Star } from "lucide-react";

type Weapon = {
  id: string;
  name: string;
  image: string;
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary";
  isEquipped?: boolean;
};

const rarityColors: Record<string, string> = {
  common: "text-neutral-400 border-neutral-500",
  uncommon: "text-green-400 border-green-500",
  rare: "text-blue-400 border-blue-500",
  epic: "text-purple-400 border-purple-500",
  legendary: "text-yellow-400 border-yellow-500",
};

const rarityGlow: Record<string, string> = {
  common: "shadow-neutral-500/20",
  uncommon: "shadow-green-500/20",
  rare: "shadow-blue-500/30",
  epic: "shadow-purple-500/30",
  legendary: "shadow-yellow-500/40",
};

// Default stats for all weapons (from GAME_CONSTANTS.DEFAULT_WEAPON)
const WEAPON_STATS = {
  attack: 150,
  critChance: 0.15,
  critMultiplier: 1.5,
};

function getUserIdFromToken(token: string): string | undefined {
  if (!token) return undefined;
  try {
    const payload = token.split(".")[1] ?? "";
    const decoded = JSON.parse(atob(payload)) as { sub?: string; id?: string };
    return decoded.sub || decoded.id;
  } catch {
    return undefined;
  }
}

export function EquippedWeaponCard() {
  const [weapon, setWeapon] = useState<Weapon | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchEquipped() {
      try {
        const token = localStorage.getItem("blockGangsToken") ?? "";
        const userId = getUserIdFromToken(token);
        if (!userId) {
          setIsLoading(false);
          return;
        }

        const res = await fetch(
          `http://localhost:3005/inventory?userId=${userId}`,
        );
        if (!res.ok) throw new Error("Failed to fetch");

        const data: Weapon[] = await res.json();
        const equipped = data.find((w) => w.isEquipped);
        setWeapon(equipped ?? null);
      } catch {
        setWeapon(null);
      } finally {
        setIsLoading(false);
      }
    }

    fetchEquipped();
  }, []);

  const rarity = weapon?.rarity ?? "common";
  const colors = rarityColors[rarity] ?? rarityColors.common;
  const glow = rarityGlow[rarity] ?? rarityGlow.common;

  if (isLoading) {
    return (
      <div className="w-full bg-neutral-900/40 rounded-xl border border-white/5 p-4 animate-pulse">
        <div className="h-4 w-24 bg-neutral-800 rounded mb-3" />
        <div className="flex gap-3">
          <div className="w-16 h-16 bg-neutral-800 rounded-lg" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-3/4 bg-neutral-800 rounded" />
            <div className="h-3 w-1/2 bg-neutral-800 rounded" />
          </div>
        </div>
      </div>
    );
  }

  // Bare Fists fallback
  const displayWeapon = weapon ?? {
    id: "fist",
    name: "Bare Fists",
    image: "/assets/images/weapons/melee/fists.webp",
    rarity: "common" as const,
    stats: undefined
  };

  const displayRarity = displayWeapon.rarity;
  const displayColors = rarityColors[displayRarity] ?? rarityColors.common;
  const displayGlow = rarityGlow[displayRarity] ?? rarityGlow.common;

  // Default stats fallback (matching constants.ts)
  const defaultStats = {
    damage: 10,
    accuracy: 90,
    critChance: 33,
  };

  const stats = (displayWeapon as any).stats || defaultStats;

  return (
    <div
      className={`w-full bg-neutral-900/40 rounded-xl border border-white/5 p-4 backdrop-blur-sm shadow-lg ${displayGlow}`}
    >
      <div className="flex items-center gap-2 mb-3">
        <Sword className="w-3 h-3 text-primary" />
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
          Arma Equipada
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Weapon Image */}
        <div
          className={`relative w-16 h-16 rounded-lg border-2 ${displayColors} bg-neutral-950/80 flex items-center justify-center p-2 shrink-0 shadow-lg`}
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
          <p className={`text-[10px] font-bold uppercase tracking-widest ${displayColors.split(" ")[0]} mb-2`}>
            {displayRarity}
          </p>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-1">
            <div className="flex flex-col items-center bg-black/40 rounded px-1.5 py-1 border border-white/5">
              <Zap className="w-2.5 h-2.5 text-primary mb-0.5" />
              <span className="text-[9px] text-muted-foreground uppercase font-bold">DMG</span>
              <span className="text-[11px] font-mono font-bold text-primary">
                {stats.damage}
              </span>
            </div>
            <div className="flex flex-col items-center bg-black/40 rounded px-1.5 py-1 border border-white/5">
              <Star className="w-2.5 h-2.5 text-yellow-400 mb-0.5" />
              <span className="text-[9px] text-muted-foreground uppercase font-bold">CRIT</span>
              <span className="text-[11px] font-mono font-bold text-yellow-400">
                {stats.critChance}%
              </span>
            </div>
            <div className="flex flex-col items-center bg-black/40 rounded px-1.5 py-1 border border-white/5">
              <Shield className="w-2.5 h-2.5 text-blue-400 mb-0.5" />
              <span className="text-[9px] text-muted-foreground uppercase font-bold">ACC</span>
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
