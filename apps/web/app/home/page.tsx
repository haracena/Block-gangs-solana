"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Crosshair, Trophy } from "lucide-react";
import { GridInventory } from "@/components/inventory/GridInventory";

export default function HomePage() {
  const router = useRouter();
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem("blockGangsUser");
    const savedToken = localStorage.getItem("blockGangsToken");

    if (savedUser && savedToken) {
      const parsed = JSON.parse(savedUser);
      setUserData(parsed);
      if (!parsed.avatar) {
        router.push("/onboarding");
      }
    } else {
      router.push("/");
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("blockGangsUser");
    localStorage.removeItem("blockGangsToken");
    toast.success("Signed out successfully.");
    router.push("/");
  };

  if (!userData) return null;

  return (
    <div className="flex min-h-screen items-center justify-center p-4 sm:p-8 bg-background relative overflow-hidden">
      <img
        className="absolute h-full object-cover w-full object-bottom pointer-events-none opacity-20"
        src="/assets/images/backgrounds/basketball-bg.webp"
        alt="Street background"
      />

      <main className="flex flex-col xl:flex-row gap-8 w-full max-w-7xl relative z-10 pt-4">
        {/* Left Side: Profile Card */}
        <div className="flex-shrink-0 w-full xl:w-1/3">
          <div className="text-card-foreground shadow-2xl flex flex-col items-center sticky top-8 bg-neutral-900/40 p-6 rounded-xl border border-white/5 backdrop-blur-sm">
            <h2 className="text-2xl font-black uppercase tracking-wider mb-2 text-primary">
              {userData.username || "Fighter"}
            </h2>

            {userData.avatar && (
              <div className="mx-auto my-6 h-48 w-48 xl:h-64 xl:w-64">
                <img
                  src={`/assets/images/avatars/${userData.avatar}`}
                  alt="Player Avatar"
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            <div className="space-y-3 w-full text-left bg-neutral-950/50 p-4 rounded-lg border border-white/5">
              <div>
                <span className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                  Email
                </span>
                <p className="font-medium truncate text-sm">{userData.email}</p>
              </div>
              {userData.wallet && (
                <div>
                  <span className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                    GameShift Wallet
                  </span>
                  <p className="font-mono text-[10px] mt-1 p-2 bg-black/50 rounded truncate select-all text-primary/80 border border-primary/20">
                    {userData.wallet}
                  </p>
                </div>
              )}
              {userData.referenceId && (
                <div>
                  <span className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                    Player ID
                  </span>
                  <p className="font-mono text-xs mt-1 truncate">
                    {userData.referenceId}
                  </p>
                </div>
              )}
            </div>

            <button
              onClick={handleLogout}
              className="w-full inline-flex items-center justify-center rounded-md text-sm font-black uppercase tracking-wider ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background/80 hover:bg-red-500 hover:text-white hover:border-red-500 h-12 px-4 py-2 mt-6"
            >
              Sign Out
            </button>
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
              className="group relative overflow-hidden rounded-xl border border-white/5 bg-neutral-950 p-6 backdrop-blur-sm transition-all hover:bg-neutral-900 border-b-4 hover:border-b-primary hover:-translate-y-1"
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
            <Link
              href="/pvp"
              className="group relative overflow-hidden rounded-xl border border-white/5 bg-neutral-950 p-6 backdrop-blur-sm transition-all hover:bg-neutral-900 border-b-4 hover:border-b-yellow-500 hover:-translate-y-1"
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
              </div>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
