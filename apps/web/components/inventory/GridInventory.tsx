"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { InventoryItem, type Weapon } from "./InventoryItem";
import { Loader2 } from "lucide-react";

const DEFAULT_FISTS: Weapon = {
  id: "fist",
  name: "Bare Fists",
  image: "/assets/images/weapons/melee/fists.webp",
  rarity: "common",
  stats: {
    damage: 10,
    accuracy: 90,
    critChance: 33,
  },
};

export function GridInventory() {
  const TOTAL_SLOTS = 12;
  const queryClient = useQueryClient();

  const getAuthHeader = () => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("blockGangsToken")
        : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // 1. Fetch Inventory Query
  const { data: weapons = [], isLoading } = useQuery({
    queryKey: ["inventory"],
    queryFn: async () => {
      const headers = getAuthHeader();
      if (!headers.Authorization)
        return [{ ...DEFAULT_FISTS, isEquipped: true }];

      const response = await fetch(`http://localhost:3005/inventory`, {
        headers,
      });
      if (!response.ok) throw new Error("Failed to fetch inventory");

      const data: Weapon[] = await response.json();
      const anyEquipped = data.some((w) => w.isEquipped);

      return [{ ...DEFAULT_FISTS, isEquipped: !anyEquipped }, ...data];
    },
    enabled: true,
  });

  // 2. Equip Mutation
  const equipMutation = useMutation({
    mutationFn: async (weaponId: string) => {
      const res = await fetch("http://localhost:3005/inventory/equip", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
        body: JSON.stringify({ weaponId }),
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
  });

  // 3. Unequip Mutation
  const unequipMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("http://localhost:3005/inventory/unequip", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
  });

  const handleAction = async (weaponId: string, isEquipped: boolean) => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("blockGangsToken")
        : null;
    if (!token) return;

    if (weaponId === "fist") {
      if (isEquipped) return;
      unequipMutation.mutate();
      return;
    }

    if (isEquipped) {
      unequipMutation.mutate();
    } else {
      equipMutation.mutate(weaponId);
    }
  };

  const isActionLoading = equipMutation.isPending || unequipMutation.isPending;

  return (
    <div className="w-full bg-neutral-900/40 p-6 rounded-xl border border-white/5 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-6 border-b border-primary/20 pb-4">
        <h3 className="text-xl font-black uppercase tracking-widest text-primary flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          Arsenal
        </h3>
        {/* <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          {weapons.length} / {TOTAL_SLOTS} Slots
        </span> */}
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
              isLoading={isActionLoading}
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
