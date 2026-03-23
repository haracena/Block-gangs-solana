"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { Crosshair, Trophy, Loader2, Send } from "lucide-react";
import { GridInventory } from "@/components/inventory/GridInventory";
import { EquippedWeaponCard } from "@/components/inventory/EquippedWeaponCard";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { getUserId } from "@/lib/auth-utils";

const AvatarViewer = dynamic(() => import("@/components/3d/AvatarViewer"), {
  ssr: false,
});

export default function HomePage() {
  const router = useRouter();
  const userId = getUserId();

  const { data: userData, isLoading } = useQuery({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const token = localStorage.getItem("blockGangsToken");
      if (!token || !userId) throw new Error("Not authenticated");

      const response = await fetch("http://localhost:3005/auth/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem("blockGangsToken");
          localStorage.removeItem("blockGangsUser");
          router.push("/");
        }
        throw new Error("Failed to fetch profile");
      }
      return response.json();
    },
    enabled: !!userId,
  });

  useEffect(() => {
    if (!isLoading && userData && !userData.avatar) {
      router.push("/onboarding");
    }
    if (!userId && !isLoading) {
      router.push("/");
    }
  }, [userData, isLoading, router, userId]);

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!userData) return null;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4 sm:p-8 bg-background relative overflow-hidden">
      <img
        className="absolute h-full object-cover w-full object-bottom pointer-events-none opacity-20"
        src="/assets/images/backgrounds/basketball-bg.webp"
        alt="Street background"
      />

      <main className="flex flex-col lg:flex-row gap-8 w-full max-w-7xl relative z-10 pt-4">
        {/* Left Side: Profile Card */}
        <div className="shrink-0 w-full lg:w-1/3">
          <div className="text-card-foreground shadow-2xl flex flex-col items-center sticky top-8 bg-neutral-900/40 p-6 rounded-xl border border-white/5 backdrop-blur-sm">
            <h2 className="text-2xl font-black uppercase tracking-wider mb-2 text-primary">
              {userData.username || "Fighter"}
            </h2>

            {userData.avatar && (
              <div className="mx-auto my-6 h-64 w-64 xl:h-80 xl:w-80 cursor-grab active:cursor-grabbing">
                {userData.avatar.includes("chicano") ? (
                  <AvatarViewer avatarImage={userData.avatar} />
                ) : (
                  <img
                    src={`/assets/images/avatars/${userData.avatar}`}
                    alt="Player Avatar"
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
            )}

            {/* Equipped Weapon */}
            <EquippedWeaponCard />

            <div className="space-y-4 mt-2 w-full text-left bg-neutral-950/50 p-5 rounded-lg border border-white/5 shadow-inner">
              {userData.gameshiftWallet || userData.wallet ? (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] text-muted-foreground uppercase font-black tracking-[0.2em]">
                      GameShift Wallet
                    </span>
                    <div className="h-1 w-1 rounded-full bg-primary animate-pulse" />
                  </div>
                  <p className="font-mono text-[11px] p-3 bg-black/60 rounded-md select-all text-primary/90 border border-primary/20 break-all leading-relaxed shadow-sm">
                    {userData.gameshiftWallet || userData.wallet}
                  </p>
                </div>
              ) : (
                <div className="py-2 text-center italic text-muted-foreground text-xs">
                  Generando Wallet...
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Inventory & Stats */}
        <div className="flex-grow w-full xl:w-2/3 flex flex-col gap-6">
          <GridInventory />

          {/* Game Modes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
            {/* Missions Card */}
            <Link
              href="/missions"
              className="group relative overflow-hidden rounded-xl border border-white/5 bg-neutral-950/80 p-6 backdrop-blur-sm transition-all hover:bg-neutral-900 border-b-4 hover:border-b-primary hover:-translate-y-1"
            >
              <div className="absolute inset-0">
                <img
                  src="/assets/images/backgrounds/basketball-bg.webp"
                  className="w-full h-full object-cover opacity-10 group-hover:opacity-30 transition-opacity mix-blend-overlay grayscale group-hover:grayscale-0"
                  alt=""
                />
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>

              <div className="relative z-10 flex flex-col h-full justify-between gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-black uppercase tracking-widest text-white group-hover:text-primary transition-colors drop-shadow-md">
                    Missions
                  </h3>
                  <Crosshair className="w-8 h-8 text-primary/50 group-hover:text-primary transition-transform group-hover:scale-110" />
                </div>
                <p className="text-sm text-muted-foreground font-medium group-hover:text-neutral-300 transition-colors">
                  Take over territories, complete contracts, and earn respect on
                  the streets of Solana.
                </p>
                <div className="mt-2 inline-flex items-center text-xs font-black uppercase tracking-widest text-primary border border-primary/20 px-4 py-2 rounded-md self-start bg-primary/10 group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                  View Map →
                </div>
              </div>
            </Link>

            {/* PvP Ranking Card */}
            {/* <Link
              href="/pvp"
              className="group relative overflow-hidden rounded-xl border border-white/5 bg-neutral-950/80 p-6 backdrop-blur-sm transition-all hover:bg-neutral-900 border-b-4 hover:border-b-yellow-500 hover:-translate-y-1"
            >
              <div className="absolute inset-0">
                <img
                  src="/assets/images/backgrounds/basketball-bg.webp"
                  className="w-full h-full object-cover opacity-10 group-hover:opacity-30 transition-opacity mix-blend-overlay grayscale group-hover:grayscale-0"
                  alt=""
                />
                <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>

              <div className="relative z-10 flex flex-col h-full justify-between gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-black uppercase tracking-widest text-white group-hover:text-yellow-500 transition-colors drop-shadow-md">
                    PvP Arena
                  </h3>
                  <Trophy className="w-8 h-8 text-yellow-500/50 group-hover:text-yellow-500 transition-transform group-hover:scale-110" />
                </div>
                <p className="text-sm text-muted-foreground font-medium group-hover:text-neutral-300 transition-colors">
                  Challenge rival gangs, bet your tokens, and climb the global
                  leaderboards.
                </p>
                <div className="mt-2 inline-flex items-center text-xs font-black uppercase tracking-widest text-yellow-500 border border-yellow-500/20 px-4 py-2 rounded-md self-start bg-yellow-500/10 group-hover:bg-yellow-500 group-hover:text-neutral-950 transition-all">
                  Enter Arena →
                </div>
              </div>´
            </Link> */}

            {/* Transfer Hub Card (NEW) */}
            <Link
              href="/transfer"
              className="group relative overflow-hidden rounded-xl border border-white/5 bg-neutral-950/80 p-6 backdrop-blur-sm transition-all hover:bg-neutral-900 border-b-4 hover:border-b-blue-500 hover:-translate-y-1 md:col-span-2 lg:col-span-1"
            >
              <div className="absolute inset-0">
                <img
                  src="/assets/images/backgrounds/basketball-bg.webp"
                  className="w-full h-full object-cover opacity-10 group-hover:opacity-30 transition-opacity mix-blend-overlay grayscale group-hover:grayscale-0"
                  alt=""
                />
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>

              <div className="relative z-10 flex flex-col h-full justify-between gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-black uppercase tracking-widest text-white group-hover:text-blue-500 transition-colors drop-shadow-md">
                    Transfer Hub
                  </h3>
                  <Send className="w-8 h-8 text-blue-500/50 group-hover:text-blue-500 transition-transform group-hover:scale-110" />
                </div>
                <p className="text-sm text-muted-foreground font-medium group-hover:text-neutral-300 transition-colors">
                  Send your weapons to other players. Secure P2P transfers
                  powered by GameShift.
                </p>
                <div className="mt-2 inline-flex items-center text-xs font-black uppercase tracking-widest text-blue-500 border border-blue-500/20 px-4 py-2 rounded-md self-start bg-blue-500/10 group-hover:bg-blue-500 group-hover:text-white transition-all">
                  Access Hub →
                </div>
              </div>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
