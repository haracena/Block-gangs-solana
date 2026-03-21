"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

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
    <div className="flex min-h-screen items-center justify-center p-8 bg-background relative overflow-hidden">
      <img
        className="absolute h-full object-cover w-full object-bottom pointer-events-none opacity-20"
        src="/assets/images/backgrounds/basketball-bg.webp"
        alt="Street background"
      />
      
      <main className="flex flex-col gap-8 w-full max-w-md relative z-10">
        <div className="p-6 border rounded-lg bg-card/80 backdrop-blur-md text-card-foreground shadow-sm flex flex-col items-center">
          <h2 className="text-2xl font-black uppercase tracking-wider mb-2 text-primary">
            Welcome, {userData.username || "Fighter"}!
          </h2>

          {userData.avatar && (
            <div className="mx-auto my-6 h-48 w-48 overflow-hidden rounded-full border-4 border-primary shadow-[0_0_20px_rgba(var(--primary),0.5)]">
              <img
                src={`/assets/images/avatars/${userData.avatar}`}
                alt="Player Avatar"
                className="w-full h-full object-contain bg-neutral-900"
              />
            </div>
          )}

          <div className="space-y-3 w-full text-left">
            <div>
              <span className="text-sm text-muted-foreground">Email:</span>
              <p className="font-medium truncate">{userData.email}</p>
            </div>
            {userData.wallet && (
              <div>
                <span className="text-sm text-muted-foreground">
                  Solana Wallet (GameShift):
                </span>
                <p className="font-mono text-xs mt-1 p-2 bg-muted/80 rounded truncate select-all">
                  {userData.wallet}
                </p>
              </div>
            )}
            {userData.referenceId && (
              <div>
                <span className="text-sm text-muted-foreground">
                  Player ID:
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
      </main>
    </div>
  );
}
