"use client";

import { useState, useEffect } from "react";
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

  useEffect(() => {
    async function fetchInventory() {
      try {
        setIsLoading(true);
        const token = localStorage.getItem("token") || "";
        const userId = getUserIdFromToken(token) || 'd03e361f-b0e6-4819-bfa9-9c1624585f96'; 

        const response = await fetch(
          `http://localhost:3005/inventory?userId=${userId}`,
        );
        if (!response.ok) throw new Error("Failed to fetch inventory");

        const data: Weapon[] = await response.json();

        // Ensure Bare Fists is always available if not in the list
        const inventory = data.some((w) => w.id === "fist")
          ? data
          : [DEFAULT_FISTS, ...data];

        setWeapons(inventory);
      } catch (error) {
        console.error("Error fetching inventory:", error);
        setWeapons([DEFAULT_FISTS]);
      } finally {
        setIsLoading(false);
      }
    }

    fetchInventory();
  }, []);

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
            <InventoryItem key={weapon.id} weapon={weapon} />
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
