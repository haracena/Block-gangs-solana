"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LogOut, Map, Swords, Home } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [userData, setUserData] = useState<any>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const savedUser = localStorage.getItem("blockGangsUser");
    if (savedUser) {
      setUserData(JSON.parse(savedUser));
    }
  }, [pathname]);

  const handleLogout = () => {
    // Clear all queries to prevent data leaking between accounts
    queryClient.clear();

    localStorage.removeItem("blockGangsUser");
    localStorage.removeItem("blockGangsToken");
    toast.success("Signed out successfully.");
    router.push("/");
  };

  if (!userData) return null;

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-8">
        {/* Brand / User Info */}
        <Link
          href="/home"
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
        >
          <div className="size-10 flex-shrink-0 rounded-full border border-neutral-700 overflow-hidden bg-neutral-900 flex items-center justify-center">
            {userData.avatar ? (
              <img
                src={`/assets/images/avatars/${userData.avatar}`}
                alt="Avatar"
                className="size-24 object-contain translate-y-5"
              />
            ) : (
              <span className="font-black text-primary text-xs">BG</span>
            )}
          </div>
          <span className="font-black uppercase tracking-widest text-white hidden sm:inline-block">
            {userData.username || "Fighter"}
          </span>
        </Link>

        {/* Global Nav Links */}
        <div className="flex items-center gap-6">
          <Link
            href="/home"
            className={`flex items-center gap-2 text-sm font-bold uppercase tracking-wider transition-colors ${pathname === "/home" ? "text-primary" : "text-muted-foreground hover:text-white"}`}
          >
            <Home className="w-4 h-4" />
            <span className="hidden md:inline-block">Home</span>
          </Link>
          <Link
            href="/missions"
            className={`flex items-center gap-2 text-sm font-bold uppercase tracking-wider transition-colors ${pathname === "/missions" ? "text-primary" : "text-muted-foreground hover:text-white"}`}
          >
            <Map className="w-4 h-4" />
            <span className="hidden md:inline-block">Missions</span>
          </Link>
          {/* <Link
            href="/pvp"
            className={`flex items-center gap-2 text-sm font-bold uppercase tracking-wider transition-colors ${pathname === "/pvp" ? "text-yellow-500" : "text-yellow-500/50 hover:text-yellow-500"}`}
          >
            <Swords className="w-4 h-4" />
            <span className="hidden md:inline-block">PvP Arena</span>
          </Link> */}
        </div>

        {/* Actions */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-red-500/70 hover:text-red-500 transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-5 h-5" />
          <span className="hidden sm:inline-block">Exit</span>
        </button>
      </div>
    </nav>
  );
}
