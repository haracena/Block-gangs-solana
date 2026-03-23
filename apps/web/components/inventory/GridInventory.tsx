"use client";

import { useState, useEffect, useCallback } from "react";
import { InventoryItem, type Weapon } from "./InventoryItem";
import { Loader2 } from "lucide-react";

/** Decode a JWT stored in localStorage and pull out the subject (user id). */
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

const DEFAULT_FISTS: Weapon = {
  id: "fist",
  name: "Bare Fists",
  image: "/assets/images/weapons/melee/fists.webp",
  rarity: "common",
};

export function GridInventory() {
  const TOTAL_SLOTS = 12;
  const [weapons, setWeapons] = useState<Weapon[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const getUserId = () => {
    const token = localStorage.getItem("blockGangsToken") ?? "";
    return getUserIdFromToken(token);
  };

  const fetchInventory = useCallback(async () => {
    try {
      setIsLoading(true);
      const userId = getUserId();
      if (!userId) {
        setWeapons([{ ...DEFAULT_FISTS, isEquipped: true }]);
        return;
      }

      const response = await fetch(
        `http://localhost:3005/inventory?userId=${userId}`,
      );
      if (!response.ok) throw new Error("Failed to fetch inventory");

      const data: Weapon[] = await response.json();

      // Bare Fists is equipped only when no real weapon is equipped
      const anyEquipped = data.some((w) => w.isEquipped);
      const inventory: Weapon[] = [
        { ...DEFAULT_FISTS, isEquipped: !anyEquipped },
        ...data,
      ];

      setWeapons(inventory);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      setWeapons([{ ...DEFAULT_FISTS, isEquipped: true }]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const handleAction = async (weaponId: string, isEquipped: boolean) => {
    const userId = getUserId();
    if (!userId) return;

    // Bare Fists: clicking "Equipar" on them = unequip current weapon
    if (weaponId === "fist") {
      if (isEquipped) return; // can't unequip fists when already selected
      await callUnequip(userId);
      return;
    }

    if (isEquipped) {
      await callUnequip(userId);
    } else {
      await callEquip(userId, weaponId);
    }
  };

  const callEquip = async (userId: string, weaponId: string) => {
    try {
      setActionLoadingId(weaponId);
      const res = await fetch("http://localhost:3005/inventory/equip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, weaponId }),
      });
      if (!res.ok) throw new Error(await res.text());
      await fetchInventory();
    } catch (err) {
      console.error("Equip failed:", err);
    } finally {
      setActionLoadingId(null);
    }
  };

  const callUnequip = async (userId: string) => {
    try {
      setActionLoadingId("unequip");
      const res = await fetch("http://localhost:3005/inventory/unequip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) throw new Error(await res.text());
      await fetchInventory();
    } catch (err) {
      console.error("Unequip failed:", err);
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="w-full bg-neutral-900/40 p-6 rounded-xl border border-white/5 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-6 border-b border-primary/20 pb-4">
        <h3 className="text-xl font-black uppercase tracking-widest text-primary flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          Arsenal
        </h3>
        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          {weapons.length} / {TOTAL_SLOTS} Slots
        </span>
      </div>

      {isLoading ? (
        <div className="flex aspect-video w-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {weapons.map((weapon) => (
            <InventoryItem
              key={weapon.id}
              weapon={weapon}
              onAction={handleAction}
              isLoading={actionLoadingId !== null}
            />
          ))}
          {Array.from({
            length: Math.max(0, TOTAL_SLOTS - weapons.length),
          }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className="aspect-square w-full rounded-xl border-2 border-dashed border-muted/20 bg-neutral-950/20 backdrop-blur-sm flex items-center justify-center opacity-50"
            >
              <div className="w-8 h-8 rounded-full border border-muted/10 bg-neutral-900/50" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
