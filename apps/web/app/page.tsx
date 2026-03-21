"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem("blockGangsUser");
    const savedToken = localStorage.getItem("blockGangsToken");

    if (savedUser && savedToken) {
      const parsed = JSON.parse(savedUser);

      if (!parsed.avatar) {
        router.push("/onboarding");
      } else {
        router.push("/home");
      }
    } else if (savedUser) {
      localStorage.removeItem("blockGangsUser");
    }
  }, [router]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const endpoint = isLogin ? "login" : "register";

    try {
      // Call new NestJS backend
      const res = await fetch(`http://localhost:3005/auth/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || data.error || "Something went wrong\n");
      }

      localStorage.setItem("blockGangsUser", JSON.stringify(data.user));
      localStorage.setItem("blockGangsToken", data.access_token);

      toast.success(
        isLogin
          ? "Login successful! Welcome to the hood."
          : "GameShift wallet created. Ready to fight!",
      );

      if (!data.user.avatar) {
        router.push("/onboarding");
      } else {
        router.push("/home");
      }
    } catch (error: any) {
      toast.error(error.message);
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-8 bg-background relative overflow-hidden">
      <img
        className="absolute h-full object-cover w-full object-bottom pointer-events-none"
        src="/assets/images/backgrounds/basketball-bg.webp"
        alt="Street background image"
      />
      <main className="flex flex-col gap-8 w-full max-w-md relative">
        <img
          className="max-w-[350px] mx-auto pointer-events-none"
          src="/assets/images/logo.webp"
          alt="Block gangs logo"
        />
        <div className="p-4 bg-neutral-950/50 backdrop-blur-sm rounded-lg">
          <p className="text-muted-foreground mb-4 text-center">
            {isLogin
              ? "Sign in to play"
              : "Register to fight on the Solana blockchain"}
          </p>

          <div className="flex flex-col gap-4">
            <form onSubmit={handleAuth} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                  className="flex h-10 w-full rounded-md border border-input bg-background/80 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="flex h-10 w-full rounded-md border border-input bg-background/80 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 mt-2 font-bold uppercase tracking-wider"
              >
                {isLoading
                  ? "Loading..."
                  : isLogin
                    ? "Enter the hood"
                    : "Create Wallet"}
              </button>
            </form>
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-muted-foreground hover:text-primary transition-colors mt-2 text-center"
            >
              {isLogin
                ? "Don't have an account? Register"
                : "Already have a wallet? Sign in"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
