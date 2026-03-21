"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function OnboardingPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem("blockGangsToken");
    if (!savedToken) {
      router.push("/");
    } else {
      setToken(savedToken);
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !avatar) {
      toast.error("Please enter a username and select an avatar");
      return;
    }

    setIsLoading(true);
    const gender = avatar.includes("female") ? "female" : "male";

    try {
      const res = await fetch("http://localhost:3005/auth/complete-profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ username, avatar, gender }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || data.error || "Error saving profile",
        );
      }

      localStorage.setItem("blockGangsUser", JSON.stringify(data.user));
      toast.success("Profile completed successfully!");
      router.push("/home"); // Redirect to home
    } catch (error: any) {
      toast.error(error.message);
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) return null;

  return (
    <div className="flex min-h-screen items-center justify-center p-8 bg-background relative overflow-hidden">
      <img
        className="absolute h-full object-cover w-full object-bottom pointer-events-none opacity-20"
        src="/assets/images/backgrounds/basketball-bg.webp"
        alt="Street background"
      />

      <main className="flex flex-col gap-8 w-full max-w-lg relative z-10">
        <div className="p-8 bg-neutral-950/80 backdrop-blur-md rounded-xl border border-primary/20 shadow-2xl">
          <h1 className="text-3xl font-black uppercase tracking-wider text-primary text-center mb-2">
            Create Character
          </h1>
          <p className="text-muted-foreground mb-8 text-center text-sm">
            Choose your identity on the streets of Solana
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-8">
            <div className="flex flex-col gap-3">
              <label
                htmlFor="username"
                className="text-sm font-bold uppercase tracking-wider"
              >
                Gangster Alias (Username)
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g., ElChicano99"
                required
                className="flex h-12 w-full rounded-md border-2 border-input bg-background/50 px-4 py-2 text-md ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-3">
              <label className="text-sm font-bold uppercase tracking-wider">
                Select your Avatar
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setAvatar("avatar-chicano-male.webp")}
                  className={`relative flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all ${
                    avatar === "avatar-chicano-male.webp"
                      ? "border-primary bg-primary/10 scale-105 shadow-[0_0_15px_rgba(var(--primary),0.5)]"
                      : "border-muted bg-background/50 hover:border-primary/50 grayscale hover:grayscale-0"
                  }`}
                >
                  <div className="h-32 overflow-hidden flex items-center justify-center">
                    <img
                      src="/assets/images/avatars/avatar-chicano-male.webp"
                      alt=""
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="font-bold text-sm">Male</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAvatar("avatar-chicano-female.webp")}
                  className={`relative flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all ${
                    avatar === "avatar-chicano-female.webp"
                      ? "border-primary bg-primary/10 scale-105 shadow-[0_0_15px_rgba(var(--primary),0.5)]"
                      : "border-muted bg-background/50 hover:border-primary/50 grayscale hover:grayscale-0"
                  }`}
                >
                  <div className="h-32 overflow-hidden flex items-center justify-center">
                    <img
                      src="/assets/images/avatars/avatar-chicano-female.webp"
                      alt=""
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="font-bold text-sm">Female</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !avatar || !username}
              className="mt-6 inline-flex items-center justify-center rounded-md text-md font-black ring-offset-background transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-14 px-8 uppercase tracking-widest shadow-lg"
            >
              {isLoading ? "Forging identity..." : "Start Game"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
