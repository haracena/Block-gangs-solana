"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Search,
  ShieldCheck,
  User as UserIcon,
  Loader2,
  AlertCircle,
  Package,
  Send,
  CheckCircle2,
  ChevronLeft,
} from "lucide-react";
import { getUserId } from "@/lib/auth-utils";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface InventoryItem {
  id: string;
  templateId: string;
  name: string;
  image: string;
  rarity: string;
  isEquipped: boolean;
  stats: any;
}

interface UserSearchResult {
  id: string;
  username: string;
  avatar: string;
  referenceId: string;
}

const rarityColors: Record<string, string> = {
  common: "border-neutral-500 shadow-neutral-500/20",
  uncommon: "border-green-500 shadow-green-500/20",
  rare: "border-blue-500 shadow-blue-500/20",
  epic: "border-purple-500 shadow-purple-500/20",
  legendary: "border-yellow-500 shadow-yellow-500/20",
};

const rarityGlows: Record<string, string> = {
  common: "from-neutral-500",
  uncommon: "from-green-500",
  rare: "from-blue-500",
  epic: "from-purple-500",
  legendary: "from-yellow-500",
};

export default function TransferPage() {
  const searchParams = useSearchParams();
  const transferSuccess = searchParams.get("transferSuccess") === "true";
  const queryClient = useQueryClient();
  const userId = getUserId();

  const [selectedItemId, setSelectedItemId] = useState<string | null>(
    searchParams.get("itemId"),
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecipient, setSelectedRecipient] =
    useState<UserSearchResult | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  // 1. Fetch My Inventory
  const { data: inventory = [], isLoading: isLoadingInventory } = useQuery<
    InventoryItem[]
  >({
    queryKey: ["inventory", userId],
    queryFn: async () => {
      const token = localStorage.getItem("blockGangsToken");
      const res = await fetch("http://localhost:3005/inventory", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch inventory");
      return res.json();
    },
    enabled: !!userId,
  });

  // 2. Search Users
  const { data: searchResults = [], isLoading: isSearching } = useQuery<
    UserSearchResult[]
  >({
    queryKey: ["userSearch", searchQuery],
    queryFn: async () => {
      const token = localStorage.getItem("blockGangsToken");
      const res = await fetch(
        `http://localhost:3005/auth/users/search?q=${searchQuery}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!res.ok) throw new Error("Search failed");
      return res.json();
    },
    enabled: true, // Always fetch, empty q returns 25 users
  });

  // 3. Transfer Mutation
  const transferMutation = useMutation({
    mutationFn: async ({
      itemId,
      recipientId,
    }: {
      itemId: string;
      recipientId: string;
    }) => {
      const token = localStorage.getItem("blockGangsToken");
      const res = await fetch("http://localhost:3005/inventory/transfer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ itemId, recipientId }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Transfer failed");
      }
      return res.json();
    },
    onSuccess: (data) => {
      console.log("Transfer Mutation Success Data:", data);
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setIsConfirming(false);
      
      // If GameShift requires consent, redirect to the consent URL
      if (data.consentUrl) {
        window.location.href = data.consentUrl;
      } else if (data.url) {
        window.location.href = data.url;
      } else {
        console.warn("No consent URL found in response:", data);
      }
    },
  });

  const selectedItem = inventory.find((i) => i.id === selectedItemId);

  const handleExecuteTransfer = () => {
    if (!selectedItemId || !selectedRecipient) return;
    transferMutation.mutate({
      itemId: selectedItemId,
      recipientId: selectedRecipient.id,
    });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background p-4 md:p-8 relative">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-5">
        <div className="absolute top-10 left-10 w-96 h-96 bg-primary rounded-full blur-[120px]" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-yellow-500 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-6xl mx-auto relative z-10 pt-4">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link
            href="/home"
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors border border-white/10"
          >
            <ChevronLeft className="w-6 h-6" />
          </Link>
          <div className="flex-1">
            <h1 className="text-4xl font-black uppercase tracking-tighter text-white italic">
              Transfer <span className="text-primary">Hub</span>
            </h1>
            <p className="text-sm text-muted-foreground uppercase tracking-widest font-bold">
              Trade street assets across Solana
            </p>
          </div>

          {transferSuccess && (
            <div className="bg-green-500/10 border border-green-500/20 rounded-xl px-6 py-3 flex items-center gap-4 animate-pulse shadow-[0_0_20px_rgba(34,197,94,0.1)]">
              <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
              <div>
                <p className="text-green-500 text-xs font-black uppercase italic tracking-wider leading-none mb-1">
                  Transfer Signed!
                </p>
                <p className="text-green-500/60 text-[10px] font-bold uppercase tracking-tight">
                  Processing on Solana Blockchain...
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:h-[650px]">
          {/* LEFT: ASSET SELECTION */}
          <section className="bg-neutral-900/40 border border-white/10 rounded-2xl flex flex-col overflow-hidden backdrop-blur-md shadow-2xl">
            <div className="p-6 border-b border-white/10 bg-neutral-950/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Package className="w-5 h-5 text-primary" />
                <h2 className="font-black uppercase tracking-wider text-sm">
                  Select Asset
                </h2>
              </div>
              <span className="text-[10px] font-bold bg-white/5 px-2 py-1 rounded border border-white/5 text-primary">
                {inventory.length} TOTAL
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              {isLoadingInventory ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 text-muted-foreground">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <p className="text-xs uppercase font-black">
                    Scanning Arsenal...
                  </p>
                </div>
              ) : inventory.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-8 opacity-40">
                  <Package className="w-16 h-16 mb-4" />
                  <p className="text-sm font-bold uppercase">
                    No assets found in your inventory
                  </p>
                  <p className="text-xs mt-1">
                    Complete missions to earn new gear.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {inventory.map((item) => {
                    const rarityKey = item.rarity?.toLowerCase() || "common";
                    const borderColor =
                      rarityColors[rarityKey] || rarityColors.common;
                    const glowColor =
                      rarityGlows[rarityKey] || rarityGlows.common;

                    return (
                      <button
                        key={item.id}
                        disabled={item.isEquipped}
                        onClick={() => setSelectedItemId(item.id)}
                        className={cn(
                          "group relative aspect-square rounded-xl border-2 transition-all duration-300 overflow-hidden flex flex-col items-center justify-center p-2",
                          borderColor,
                          selectedItemId === item.id
                            ? "bg-primary/10 ring-2 ring-primary scale-[1.02] shadow-2xl"
                            : item.isEquipped
                              ? "bg-neutral-950 opacity-40 cursor-not-allowed grayscale"
                              : "bg-neutral-950/60 hover:bg-neutral-900 hover:scale-[1.05]",
                        )}
                      >
                        {/* Rarity Glow */}
                        <div
                          className={cn(
                            "absolute inset-0 opacity-10 group-hover:opacity-20 transition-opacity bg-gradient-to-tr to-transparent",
                            glowColor,
                          )}
                        />

                        <img
                          src={item.image}
                          alt={item.name}
                          className={cn(
                            "w-20 h-20 object-contain mb-2 transition-transform duration-500 relative z-10 drop-shadow-2xl",
                            selectedItemId === item.id
                              ? "scale-110 rotate-[30deg]"
                              : "group-hover:scale-110",
                          )}
                        />
                        <span className="text-[10px] font-black uppercase text-center line-clamp-1 opacity-90 relative z-10 text-white truncate w-full px-1">
                          {item.name}
                        </span>

                        {item.isEquipped && (
                          <div className="absolute top-1 right-1 bg-primary text-[8px] font-black text-black px-1.5 py-0.5 rounded uppercase z-20 shadow-lg">
                            Equipped
                          </div>
                        )}

                        {selectedItemId === item.id && (
                          <div className="absolute inset-0 bg-primary/5 border-2 border-primary rounded-lg pointer-events-none z-30 animate-pulse" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* RIGHT: RECIPIENT & CONFIRMATION */}
          <section className="flex flex-col gap-6">
            {/* RECIPIENT SEARCH */}
            <div className="bg-neutral-900/40 border border-white/10 rounded-2xl flex flex-col backdrop-blur-md p-6">
              <div className="flex items-center gap-3 mb-6">
                <UserIcon className="w-5 h-5 text-yellow-500" />
                <h2 className="font-black uppercase tracking-wider text-sm">
                  Recipient
                </h2>
              </div>

              <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search by username..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-lg py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-primary transition-colors font-bold"
                />
              </div>

              <div className="space-y-2 min-h-[200px]">
                {isSearching ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : searchQuery.length > 0 && searchResults.length === 0 ? (
                  <div className="text-center p-8 opacity-40 italic text-xs">
                    No users found matching "{searchQuery}"
                  </div>
                ) : searchResults.length > 0 ? (
                  searchResults.map((user) => (
                    <button
                      key={user.id}
                      onClick={() => setSelectedRecipient(user)}
                      className={cn(
                        "w-full flex items-center justify-between p-3 rounded-lg border transition-all",
                        selectedRecipient?.id === user.id
                          ? "bg-primary/10 border-primary"
                          : "bg-black/20 border-white/5 hover:border-white/20 hover:bg-black/40",
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 flex items-center justify-center rounded-full bg-neutral-800 border border-white/10 overflow-hidden">
                          <img
                            src={
                              user.avatar
                                ? `/assets/images/avatars/${user.avatar}`
                                : "/assets/images/placeholder.webp"
                            }
                            alt={user.username}
                            className="size-24 translate-y-4 object-contain"
                          />
                        </div>
                        <div className="text-left">
                          <p className="font-black uppercase text-xs tracking-wider">
                            {user.username}
                          </p>
                          <p className="text-[9px] font-mono text-muted-foreground">
                            {user.referenceId?.slice(0, 12)}...
                          </p>
                        </div>
                      </div>
                      {selectedRecipient?.id === user.id && (
                        <CheckCircle2 className="w-5 h-5 text-primary" />
                      )}
                    </button>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center h-full opacity-30 p-8 text-center">
                    <Search className="w-10 h-10 mb-2" />
                    <p className="text-[10px] font-black uppercase">
                      Start typing to find players
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* SUMMARY & ACTION */}
            <div className="bg-neutral-900 border border-primary/20 rounded-2xl flex-1 p-6 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <Send className="w-24 h-24 rotate-12" />
              </div>

              <h2 className="font-black uppercase tracking-wider text-sm mb-6 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Transfer Order
              </h2>

              <div className="space-y-4 relative z-10">
                <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-muted-foreground uppercase font-black">
                      Item
                    </span>
                    <span className="font-black text-sm uppercase">
                      {selectedItem?.name || "None Selected"}
                    </span>
                  </div>
                  {selectedItem && (
                    <img
                      src={selectedItem.image}
                      alt=""
                      className="w-10 h-10 object-contain"
                    />
                  )}
                </div>

                <div className="flex items-center justify-center p-1 text-primary animate-pulse">
                  <ArrowRight className="w-5 h-5" />
                </div>

                <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-muted-foreground uppercase font-black">
                      Recipient
                    </span>
                    <span className="font-black text-sm uppercase">
                      {selectedRecipient?.username || "Searching..."}
                    </span>
                  </div>
                  <UserIcon className="w-8 h-8 opacity-20" />
                </div>

                <button
                  disabled={
                    !selectedItem ||
                    !selectedRecipient ||
                    transferMutation.isPending
                  }
                  onClick={() => setIsConfirming(true)}
                  className={cn(
                    "w-full py-4 rounded-xl font-black uppercase tracking-widest text-sm transition-all shadow-lg",
                    !selectedItem || !selectedRecipient
                      ? "bg-neutral-800 text-muted-foreground cursor-not-allowed border border-white/5"
                      : "bg-primary text-black hover:scale-[1.02] hover:shadow-primary/20 active:scale-[0.98]",
                  )}
                >
                  {transferMutation.isPending ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Signing...
                    </span>
                  ) : (
                    "Initiate Transfer"
                  )}
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* CONFIRMATION OVERLAY */}
      {isConfirming && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="bg-neutral-900 border border-white/10 p-8 rounded-3xl max-w-md w-full shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-primary" />

            <div className="flex flex-col items-center text-center gap-6">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                <AlertCircle className="w-10 h-10 text-primary" />
              </div>

              <div className="space-y-2">
                <h3 className="text-2xl font-black uppercase text-white tracking-tight">
                  Are you sure?
                </h3>
                <p className="text-sm text-muted-foreground">
                  You are about to transfer{" "}
                  <span className="text-white font-bold">
                    {selectedItem?.name}
                  </span>{" "}
                  to{" "}
                  <span className="text-white font-bold">
                    {selectedRecipient?.username}
                  </span>
                  . This action is irreversible on Solana.
                </p>
              </div>

              <div className="flex gap-4 w-full mt-2">
                <button
                  onClick={() => setIsConfirming(false)}
                  className="flex-1 py-3 rounded-lg font-black uppercase text-xs border border-white/10 hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  disabled={transferMutation.isPending}
                  onClick={handleExecuteTransfer}
                  className="flex-1 py-3 rounded-lg font-black uppercase text-xs bg-primary text-black hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  {transferMutation.isPending ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Confirm & Send"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {transferMutation.isError && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[110] bg-red-500 text-white px-6 py-3 rounded-full font-black uppercase text-xs shadow-xl flex items-center gap-3 animate-in slide-in-from-bottom duration-300">
          <AlertCircle className="w-4 h-4" />
          {transferMutation.error.message}
          <button
            onClick={() => transferMutation.reset()}
            className="ml-2 underline text-[10px]"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
