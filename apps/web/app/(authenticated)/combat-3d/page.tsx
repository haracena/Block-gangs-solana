"use client";

import {
  useState,
  useTransition,
  useCallback,
  useEffect,
  useRef,
  Suspense,
} from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { Swords, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { MODELS, WEAPONS } from "@/lib/models";

// Load CombatScene only on client – Three.js doesn't support SSR
const CombatScene = dynamic(() => import("@/components/3d/CombatScene"), {
  ssr: false,
});

const MOCK_COMBAT_DATA = {
  combatId: "a1b2c3d4-e5f6-7890-1234-56789abcdef0",
  players: {
    player1: {
      id: 1,
      username: "HugoGamer",
      avatar: "https://example.com/avatars/hugo.png",
      activeSkinId: "skin_5",
      activeSkin: {
        name: "Ninja Suit",
        image: "https://example.com/skins/ninja.png",
      },
      hp: 120,
      weapon: {
        id: "wpn_001",
        templateId: "85adc463-cc3f-4444-a5b0-8a1650becd15", // Wooden Bat
        name: "Rusty Pipe",
        image: "https://example.com/weapons/pipe.png",
        rarity: "Common",
        stats: {
          damage: 15,
          accuracy: 85,
          critChance: 10,
          breakChance: 2,
        },
      },
    },
    player2: {
      id: 2,
      username: "RivalThug",
      avatar: "https://example.com/avatars/rival.png",
      activeSkinId: null,
      activeSkin: null,
      hp: 100,
      weapon: {
        id: "wpn_002",
        templateId: "1d6c1827-69f7-4ee2-a5cf-a88e9646b1fc", // Metal Bat
        name: "Baseball Bat",
        image: "https://example.com/weapons/bat.png",
        rarity: "Uncommon",
        stats: {
          damage: 20,
          accuracy: 75,
          critChance: 15,
          breakChance: 5,
        },
      },
    },
  },
  rounds: [
    {
      roundNumber: 1,
      attacker: "HugoGamer",
      action: {
        type: "attack",
        damage: 15,
        targetHealthRemaining: 85,
        description: "HugoGamer hits with Rusty Pipe for 15 damage.",
      },
    },
    {
      roundNumber: 1,
      attacker: "RivalThug",
      action: {
        type: "miss",
        damage: 0,
        targetHealthRemaining: 120,
        description: "RivalThug swings their Baseball Bat but misses!",
      },
    },
    {
      roundNumber: 2,
      attacker: "HugoGamer",
      action: {
        type: "critical",
        damage: 22,
        targetHealthRemaining: 63,
        description:
          "CRITICAL HIT! HugoGamer smashes with Rusty Pipe for 22 damage!",
      },
    },
    {
      roundNumber: 3,
      attacker: "RivalThug",
      action: {
        type: "attack",
        damage: 30,
        targetHealthRemaining: 0,
        description: "RivalThug swings hard with Baseball Bat for 30 damage!",
      },
    },
  ],
  result: {
    winner: "player2",
    winnerId: 2,
    winnerUsername: "RivalThug",
    isPlayer1Winner: false,
  },
  aftermath: {
    player1: {
      healthRemaining: 0,
      experienceGained: 0,
      respectChange: 0,
      weaponBroken: false,
      outcome: "loss",
    },
    player2: {
      healthRemaining: 63,
      experienceGained: 15,
      respectChange: 20,
      weaponBroken: false,
      outcome: "win",
    },
  },
  winnerId: 2,
  isInitiatorWinner: false,
  weaponBroken: false,
};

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

export default function Combat3DPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100dvh-64px)] items-center justify-center bg-neutral-950">
          <Loader2 className="h-12 w-12 animate-spin text-red-500" />
        </div>
      }
    >
      <Combat3DPageInner />
    </Suspense>
  );
}

function Combat3DPageInner() {
  const searchParams = useSearchParams();
  const missionId = searchParams.get("mission");
  const targetId = searchParams.get("target");

  const [combatData, setCombatData] = useState<Record<string, any> | null>(null);
  const [isFetchingData, setIsFetchingData] = useState(true);

  const [isPending, startTransition] = useTransition();

  // Per-player model selection
  const [p1Model, setP1Model] = useState(MODELS[0]);
  const [p2Model, setP2Model] = useState(MODELS[0]);

  // States for player animations
  const [p1Anim, setP1Anim] = useState<string>(
    MODELS[0].animations?.[0]?.name || "Idle",
  );
  const [p2Anim, setP2Anim] = useState<string>(
    MODELS[0].animations?.[0]?.name || "Idle",
  );
  const [isSimulating, setIsSimulating] = useState(false);
  const [isCinematic, setIsCinematic] = useState(false);
  const [showFight, setShowFight] = useState(false);
  const [combatResult, setCombatResult] = useState<null | {
    winnerUsername: string;
    isPlayer1Winner: boolean;
    reward?: {
      id: string;
      name: string;
      image: string;
      rarity: string;
    } | null;
  }>(null);

  const [p1MaxHp, setP1MaxHp] = useState(100);
  const [p2MaxHp, setP2MaxHp] = useState(100);
  const [p1HP, setP1HP] = useState(100);
  const [p2HP, setP2HP] = useState(100);

  // Ref so handleCinematicEnd (declared before simulateMatch) can call it without stale closure
  const simulateMatchRef = useRef<(() => void) | null>(null);

  // Floating damage number events — must be declared before all early returns
  interface DamageEvent {
    id: number;
    defender: 1 | 2;
    type: "attack" | "miss" | "critical";
    damage: number;
  }
  const [damageEvents, setDamageEvents] = useState<DamageEvent[]>([]);
  const dmgIdCounter = useCallback(() => {
    let id = 0;
    return () => ++id;
  }, [])();

  const addDamageEvent = useCallback(
    (defender: 1 | 2, type: "attack" | "miss" | "critical", damage: number) => {
      const id = dmgIdCounter();
      setDamageEvents((prev) => [...prev, { id, defender, type, damage }]);
      setTimeout(
        () => setDamageEvents((prev) => prev.filter((e) => e.id !== id)),
        1800,
      );
    },
    [dmgIdCounter],
  );

  const handleCinematicEnd = useCallback(() => {
    setIsCinematic(false);
    setShowFight(true);
    setTimeout(() => {
      setShowFight(false);
      // simulateMatch called via effect after state settles
      simulateMatchRef.current?.();
    }, 1200);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Guard for React 18 Strict Mode in development (prevents double init)
  const hasInitializedRef = useRef<string | null>(null);

  useEffect(() => {
    const initCombat = async () => {
      const currentId = missionId || targetId;
      if (hasInitializedRef.current === currentId) return;
      hasInitializedRef.current = currentId;

      try {
        setIsFetchingData(true);
        let endpoint = "";
        let body: any = {};

        let token = "";
        if (typeof window !== "undefined") {
          token = localStorage.getItem("token") || "";
        }

        const headers: any = { "Content-Type": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        if (missionId) {
          endpoint = "http://localhost:3005/combat/mission";
          body = { missionId, userId: getUserIdFromToken(token) };
        } else if (targetId) {
          endpoint = "http://localhost:3005/combat/simulate";
          body = { targetId, userId: getUserIdFromToken(token) };
        } else {
          setCombatData(MOCK_COMBAT_DATA);
          setP1MaxHp(MOCK_COMBAT_DATA.players.player1.hp);
          setP2MaxHp(MOCK_COMBAT_DATA.players.player2.hp);
          setP1HP(MOCK_COMBAT_DATA.players.player1.hp);
          setP2HP(MOCK_COMBAT_DATA.players.player2.hp);
          setIsFetchingData(false);
          return;
        }

        const res = await fetch(endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        });

        if (!res.ok) throw new Error("API simulation failed");

        const data = await res.json();
        setCombatData(data);

        setP1MaxHp(data.players.player1.hp);
        setP2MaxHp(data.players.player2.hp);
        setP1HP(data.players.player1.hp);
        setP2HP(data.players.player2.hp);

        // Avatar from DB may include a file extension (e.g. "avatar-chicano-male.webp") — strip it
        const resolveModel = (avatar: string | undefined) => {
          const id = (avatar ?? "").replace(/\.[^/.]+$/, ""); // remove extension
          return MODELS.find((m) => m.id === id) ?? MODELS[0];
        };

        setP1Model(resolveModel(data.players.player1.avatar ?? undefined));
        setP2Model(resolveModel(data.players.player2.avatar ?? undefined));
      } catch (err) {
        console.error(err);
      } finally {
        setIsFetchingData(false);
      }
    };
    initCombat();
  }, [missionId, targetId]);

  // Auto-start the fight in mission mode once data is fetched
  useEffect(() => {
    if (missionId && combatData && !isSimulating) {
      // Start cinematic intro immediately once data is ready
      // Suspense handles the model loading state
      setIsCinematic(true);
    }
    // Only run once when data first arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missionId, combatData]);

  if (isFetchingData || !combatData) {
    return (
      <div className="flex flex-col h-[calc(100dvh-64px)] items-center justify-center bg-neutral-950 font-black tracking-widest text-red-500 uppercase">
        <Loader2 className="mb-4 h-12 w-12 animate-spin" />
        Loading Arena...
      </div>
    );
  }

  // Derive whether each player has a real weapon (not fists)
  const p1HasWeapon = !!combatData?.players?.player1?.weapon && combatData?.players?.player1?.weapon?.id !== "fist";
  const p2HasWeapon = !!combatData?.players?.player2?.weapon && combatData?.players?.player2?.weapon?.id !== "fist";

  // Derive bar color based on remaining HP percentage
  const hpBarColor = (hp: number, max: number, dir: "ltr" | "rtl") => {
    const pct = hp / max;
    if (pct > 0.6)
      return `linear-gradient(to ${dir === "ltr" ? "right" : "left"}, #14532d, #22c55e)`;
    if (pct > 0.3)
      return `linear-gradient(to ${dir === "ltr" ? "right" : "left"}, #78350f, #f59e0b)`;
    return `linear-gradient(to ${dir === "ltr" ? "right" : "left"}, #7f1d1d, #ef4444)`;
  };

  // (DamageEvent state and callbacks now declared before the early return above)

  const revertToIdle = (player: 1 | 2) => {
    // Don't revert if the loser is in Death pose — keep them on the floor
    const currentAnim = player === 1 ? p1Anim : p2Anim;
    if (currentAnim === "Death") return;
    startTransition(() => {
      if (player === 1) setP1Anim("Idle");
      if (player === 2) setP2Anim("Idle");
    });
  };

  const ATTACK_ANIMATIONS = [
    "Punch",
    "Kick",
    "Sword Slash",
    "Heavy Swing",
    "Heavy Normal",
    "Heavy Crit",
  ];

  const executeAction = (player: 1 | 2, animName: string) => {
    if (isSimulating) return;

    const isAttack = ATTACK_ANIMATIONS.includes(animName);

    startTransition(() => {
      if (player === 1) setP1Anim(animName);
      if (player === 2) setP2Anim(animName);
    });

    if (isAttack) {
      setIsSimulating(true);
      // Look up attack timing from attacker's own model
      const attackingModel = player === 1 ? p1Model : p2Model;
      const attackAnim = attackingModel.animations?.find(
        (a) => a.name === animName,
      );
      const impactDelay = attackAnim?.impactDelay || 400;

      setTimeout(() => {
        startTransition(() => {
          if (player === 1) setP2Anim("Hit");
          if (player === 2) setP1Anim("Hit");
        });
        setIsSimulating(false);
      }, impactDelay);
    }
  };

  const simulateMatch = async () => {
    if (isSimulating) return;
    setIsSimulating(true);
    // Reset HP to max at start of each match
    setP1HP(p1MaxHp);
    setP2HP(p2MaxHp);

    const p1Username = combatData.players.player1.username;

    // We can use a standard for-loop with index to detect the last round
    for (let i = 0; i < combatData.rounds.length; i++) {
      const round = combatData.rounds[i];
      const isLastRound = i === combatData.rounds.length - 1;

      const isP1Attacking = round.attacker === p1Username;
      const attackerId = isP1Attacking ? 1 : 2;
      const defenderId = isP1Attacking ? 2 : 1;

      // Choose attack animation based on weapon + action type
      const attackerHasWeapon = isP1Attacking ? p1HasWeapon : p2HasWeapon;
      let animName: string;
      if (attackerHasWeapon) {
        animName =
          round.action.type === "critical" ? "Heavy Crit" : "Heavy Normal";
      } else {
        animName = round.action.type === "critical" ? "Kick" : "Punch";
      }

      startTransition(() => {
        if (attackerId === 1) setP1Anim(animName);
        if (attackerId === 2) setP2Anim(animName);
      });

      // Look up delay from the actual attacking model's animation metadata
      const attackingModel = isP1Attacking ? p1Model : p2Model;
      const attackAnim = attackingModel.animations?.find(
        (a) => a.name === animName,
      );
      const impactDelay = attackAnim?.impactDelay || 400;

      // Wait for physical connection timing
      await new Promise((resolve) => setTimeout(resolve, impactDelay));

      // Trigger response based on JSON outcome + show damage number
      if (round.action.type !== "miss") {
        const reactAnim = isLastRound ? "Death" : "Hit";
        startTransition(() => {
          if (defenderId === 1) setP1Anim(reactAnim);
          if (defenderId === 2) setP2Anim(reactAnim);
        });
        addDamageEvent(
          defenderId as 1 | 2,
          round.action.type as "attack" | "critical",
          round.action.damage,
        );
        // Deplete the defender's HP live
        const newHp = Math.max(0, round.action.targetHealthRemaining);
        if (defenderId === 1) setP1HP(newHp);
        if (defenderId === 2) setP2HP(newHp);
      } else {
        startTransition(() => {
          if (defenderId === 1) setP1Anim("Dodge");
          if (defenderId === 2) setP2Anim("Dodge");
        });
        // Show MISS on the attacker side (their punch went nowhere)
        addDamageEvent(attackerId as 1 | 2, "miss", 0);
      }

      // Wait for the animations to finish before the next round (assuming ~1500ms total action duration)
      // Death might take a bit longer
      const remainingTime = isLastRound
        ? 2500 - impactDelay
        : 1500 - impactDelay;
      await new Promise((resolve) =>
        setTimeout(resolve, Math.max(0, remainingTime)),
      );

      if (!isLastRound) {
        // Add a small pause for pacing before the next swing
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
    }

    setIsSimulating(false);
    // Show result modal
    if (combatData?.result) {
      setCombatResult({
        winnerUsername: combatData.result.winnerUsername,
        isPlayer1Winner: combatData.result.isPlayer1Winner,
        reward: combatData.reward,
      });
    }
  };

  // Keep the ref up-to-date so handleCinematicEnd always calls the latest version
  simulateMatchRef.current = simulateMatch;

  return (
    <main className="flex h-[calc(100dvh-64px)] flex-col overflow-hidden bg-neutral-950 pt-16 text-white relative">
      <img
        src="/assets/images/backgrounds/street-bg.webp"
        alt=""
        className="absolute top-0 left-0 z-0 object-cover h-full object-bottom w-full opacity-50"
      />
      {/* ── Dark gradient bg ────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,rgba(220,38,38,0.15)_0%,rgba(0,0,0,0)_70%)]" />

      {/* ── HP Bar HUD ─────────────────────────────── */}
      <div className="relative z-20 flex items-center gap-2 px-3 pt-3 pb-2">
        <div className="max-w-3xl w-full mx-auto flex gap-4">
          {/* ── P1 HP ── */}
          <div className="flex flex-1 items-center gap-2 min-w-0">
            {/* Avatar */}
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-xs font-black"
              style={{
                borderColor: p1HP / p1MaxHp <= 0.3 ? "#ef4444" : "#3b82f6",
                background: "rgba(30,58,138,0.4)",
                boxShadow:
                  p1HP / p1MaxHp <= 0.3
                    ? "0 0 12px #ef4444"
                    : "0 0 8px rgba(59,130,246,0.4)",
              }}
            >
              <span className="text-blue-300">
                {p1Model.name.slice(0, 2).toUpperCase()}
              </span>
            </div>
            {/* Name + bar */}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-baseline justify-between">
                <span className="truncate text-[10px] font-bold tracking-widest text-blue-400 uppercase">
                  {combatData.players.player1.username}
                </span>
                <span className="ml-1 flex-shrink-0 font-mono text-[10px] text-white/50">
                  {p1HP}/{p1MaxHp}
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full border border-white/10 bg-neutral-900">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${(p1HP / p1MaxHp) * 100}%`,
                    background: hpBarColor(p1HP, p1MaxHp, "ltr"),
                    boxShadow:
                      p1HP / p1MaxHp <= 0.3 ? "0 0 8px #ef4444" : "none",
                  }}
                />
              </div>
            </div>
          </div>

          {/* VS Separator */}
          <div className="flex flex-shrink-0 justify-center flex-col items-center">
            {/* <p className="text-[8px] font-bold tracking-[0.3em] text-red-500 uppercase">
              Arena
            </p> */}
            <Swords className="h-4 w-4 text-red-500" />
          </div>

          {/* ── P2 HP (mirrored) ── */}
          <div className="flex flex-1 flex-row-reverse items-center gap-2 min-w-0">
            {/* Avatar */}
            <div
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border-2 text-xs font-black"
              style={{
                borderColor: p2HP / p2MaxHp <= 0.3 ? "#ef4444" : "#f59e0b",
                background: "rgba(120,53,15,0.4)",
                boxShadow:
                  p2HP / p2MaxHp <= 0.3
                    ? "0 0 12px #ef4444"
                    : "0 0 8px rgba(245,158,11,0.4)",
              }}
            >
              <span className="text-amber-300">
                {(p2Model?.name || "??").slice(0, 2).toUpperCase()}
              </span>
            </div>
            {/* Name + bar */}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-baseline justify-between">
                <span className="ml-1 flex-shrink-0 font-mono text-[10px] text-white/50">
                  {p2HP}/{p2MaxHp}
                </span>
                <span className="truncate text-[10px] font-bold tracking-widest text-amber-400 uppercase">
                  {combatData.players.player2.username}
                </span>
              </div>
              {/* Bar depletes from left — use justify-end so empty space is on left */}
              <div className="flex h-3 overflow-hidden rounded-full border border-white/10 bg-neutral-900 justify-end">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${(p2HP / p2MaxHp) * 100}%`,
                    background: hpBarColor(p2HP, p2MaxHp, "rtl"),
                    boxShadow:
                      p2HP / p2MaxHp <= 0.3 ? "0 0 8px #ef4444" : "none",
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3D Canvas ───────────────────────────────── */}
      <div className="relative z-10 w-full flex-1">
        {showFight && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
            <span
              className="animate-ping-once text-7xl font-black tracking-widest uppercase"
              style={{
                textShadow: "0 0 40px #ef4444, 0 0 80px #ef4444",
                color: "white",
                animation: "fightFlash 1.2s ease-out forwards",
              }}
            >
              FIGHT!
            </span>
            <style>{`
              @keyframes fightFlash {
                0%   { opacity: 0; transform: scale(0.5); }
                20%  { opacity: 1; transform: scale(1.15); }
                60%  { opacity: 1; transform: scale(1); }
                100% { opacity: 0; transform: scale(0.9); }
              }
              @keyframes floatUp {
                0%   { opacity: 1; transform: translateY(0)    scale(1); }
                20%  { opacity: 1; transform: translateY(-16px) scale(1.08); }
                100% { opacity: 0; transform: translateY(-90px) scale(0.85); }
              }
            `}</style>
          </div>
        )}

        {/* Floating damage numbers overlay */}
        <div className="pointer-events-none absolute inset-0 z-20">
          {damageEvents.map((evt) => (
            <div
              key={evt.id}
              className="absolute"
              style={{
                // P1 is left-quarter, P2 is right-quarter of the canvas
                left: evt.defender === 1 ? "22%" : "auto",
                right: evt.defender === 2 ? "18%" : "auto",
                top: "28%",
                animation: "floatUp 1.8s ease-out forwards",
              }}
            >
              {evt.type === "miss" ? (
                <span
                  className="text-2xl min-lg:text-4xl font-black tracking-wider uppercase"
                  style={{ color: "#aaaaaa", textShadow: "0 2px 8px #000" }}
                >
                  MISS!
                </span>
              ) : evt.type === "critical" ? (
                <div className="flex flex-col items-center">
                  <span
                    className="text-xs min-lg:text-base font-bold tracking-widest uppercase"
                    style={{ color: "#fbbf24", textShadow: "0 0 10px #fbbf24" }}
                  >
                    CRITICAL!
                  </span>
                  <span
                    className="text-5xl min-lg:text-7xl font-black leading-none"
                    style={{
                      color: "#fde68a",
                      textShadow: "0 0 20px #f59e0b, 0 0 40px #f59e0b",
                    }}
                  >
                    {evt.damage}
                  </span>
                </div>
              ) : (
                <span
                  className="text-4xl min-lg:text-6xl font-black"
                  style={{
                    color: "#ffffff",
                    textShadow: "0 0 10px #000, 0 2px 6px #000",
                  }}
                >
                  {evt.damage}
                </span>
              )}
            </div>
          ))}
        </div>

        <CombatScene
          player1={{
            modelUrl: (p1Model || MODELS[0]).url,
            animations: (p1Model || MODELS[0]).animations,
            activeAnimation: p1Anim,
            scale: 2.5,
            onAnimationEnd: () => revertToIdle(1),
            // Resolve specific weapon model from the expanded WEAPONS list
            ...(p1HasWeapon && (() => {
              const weapon = combatData?.players?.player1?.weapon;
              const templateId = weapon?.templateId;
              
              // Find matching model by template ID
              const wModel = WEAPONS.find(w => w.id === templateId);
              
              // Debug mapping
              console.log(`[P1 Weapon Debug] ID: ${weapon?.id}, Template: ${templateId}, Found Model: ${wModel?.name || "None"}`);
              
              // Fallback to Wooden Bat (WEAPONS[0]) if no match
              const finalModel = wModel || WEAPONS[0];
              
              if (!finalModel) return {}; 
              return {
                weaponUrl: finalModel.url,
                gripPosition: finalModel.gripPosition,
                gripRotation: finalModel.gripRotation,
                gripScale: finalModel.gripScale,
              };
            })()),
          }}
          player2={{
            modelUrl: (p2Model || MODELS[0]).url,
            animations: (p2Model || MODELS[0]).animations,
            activeAnimation: p2Anim,
            scale: 2.5,
            onAnimationEnd: () => revertToIdle(2),
            ...(p2HasWeapon && (() => {
              const weapon = combatData?.players?.player2?.weapon;
              const templateId = weapon?.templateId;
              const wModel = WEAPONS.find(w => w.id === templateId);

              // Debug mapping
              console.log(`[P2 Weapon Debug] ID: ${weapon?.id}, Template: ${templateId}, Found Model: ${wModel?.name || "None"}`);

              const finalModel = wModel || WEAPONS[0];
              
              if (!finalModel) return {};
              return {
                weaponUrl: finalModel.url,
                gripPosition: finalModel.gripPosition,
                gripRotation: finalModel.gripRotation,
                gripScale: finalModel.gripScale,
              };
            })()),
          }}
          allowOrbit={!isCinematic}
          isCinematic={isCinematic}
          onCinematicEnd={handleCinematicEnd}
        />
      </div>

      {/* ── Animation Controls (PvP / free-play only) ────── */}
      {!missionId && (
        <div className="relative z-20 flex w-full flex-col border-t border-neutral-800 bg-neutral-950/80 backdrop-blur-md">
          {/* Loading Overlay */}
          {isPending && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/20">
              <div className="h-8 w-8 animate-spin rounded-full border-t-2 border-b-2 border-white"></div>
            </div>
          )}

          {/* Character Picker */}
          <div className="flex w-full border-b border-neutral-800/60">
            {/* P1 Picker */}
            <div className="flex flex-1 items-center justify-center gap-2 overflow-auto border-r border-neutral-800 px-2 py-2">
              {MODELS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setP1Model(m);
                    setP1Anim("Idle");
                  }}
                  title={m.name}
                  className={cn(
                    "rounded-lg px-2 py-1 text-[10px] font-bold tracking-widest uppercase transition-all",
                    (p1Model?.id || MODELS[0].id) === m.id
                      ? "border border-blue-500/60 bg-blue-500/20 text-blue-400"
                      : "border border-white/10 text-white/50 hover:border-white/30 hover:text-white/80",
                  )}
                >
                  {m.name}
                </button>
              ))}
            </div>
            {/* P2 Picker */}
            <div className="flex flex-1 items-center justify-center gap-2 overflow-auto px-2 py-2">
              {MODELS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setP2Model(m);
                    setP2Anim("Idle");
                  }}
                  title={m.name}
                  className={cn(
                    "rounded-lg px-2 py-1 text-[10px] font-bold tracking-widest uppercase transition-all",
                    (p2Model?.id || MODELS[0].id) === m.id
                      ? "border border-amber-500/60 bg-amber-500/20 text-amber-400"
                      : "border border-white/10 text-white/50 hover:border-white/30 hover:text-white/80",
                  )}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex w-full">
            {/* Player 1 Controls */}
            <div className="flex flex-1 flex-col gap-2 border-r border-neutral-800 p-3">
              <p className="text-center text-xs font-bold tracking-widest text-blue-500 uppercase">
                Player 1
              </p>
              <div className="hide-scrollbar flex flex-wrap justify-center gap-2">
                {(p1Model?.animations || MODELS[0].animations)?.map((anim) => (
                  <button
                    key={anim.name}
                    onClick={() => executeAction(1, anim.name)}
                    disabled={isSimulating && p1Anim !== anim.name}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap backdrop-blur-sm transition-all",
                      p1Anim === anim.name
                        ? "border border-blue-500/50 bg-blue-500/20 text-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.2)]"
                        : "border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white",
                      (isPending || isSimulating) &&
                        p1Anim === anim.name &&
                        "animate-pulse opacity-70",
                      isSimulating &&
                        p1Anim !== anim.name &&
                        "cursor-not-allowed opacity-50",
                    )}
                  >
                    {anim.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Player 2 Controls */}
            <div className="flex flex-1 flex-col gap-2 p-3">
              <p className="text-center text-xs font-bold tracking-widest text-amber-500 uppercase">
                Player 2
              </p>
              <div className="hide-scrollbar flex flex-wrap justify-center gap-2">
                {(p2Model?.animations || MODELS[0].animations)?.map((anim) => (
                  <button
                    key={anim.name}
                    onClick={() => executeAction(2, anim.name)}
                    disabled={isSimulating && p2Anim !== anim.name}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap backdrop-blur-sm transition-all",
                      p2Anim === anim.name
                        ? "border border-amber-500/50 bg-amber-500/20 text-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.2)]"
                        : "border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white",
                      (isPending || isSimulating) &&
                        p2Anim === anim.name &&
                        "animate-pulse opacity-70",
                      isSimulating &&
                        p2Anim !== anim.name &&
                        "cursor-not-allowed opacity-50",
                    )}
                  >
                    {anim.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Global Action Simulate Match */}
          <div className="flex justify-center border-t border-neutral-800/50 bg-black/40 p-3">
            <button
              onClick={() => setIsCinematic(true)}
              disabled={isSimulating || isCinematic || showFight}
              className="group relative overflow-hidden rounded-full bg-red-600 px-8 py-3 font-bold tracking-widest text-white uppercase shadow-[0_0_15px_rgba(220,38,38,0.5)] transition-all hover:bg-red-500 hover:shadow-[0_0_25px_rgba(220,38,38,0.8)] active:scale-95 disabled:pointer-events-none disabled:opacity-50"
            >
              <div className="absolute inset-0 bg-white/20 opacity-0 transition-opacity group-hover:opacity-100" />
              <span className="relative z-10 flex items-center gap-3">
                <Swords className="h-5 w-5" />
                {isCinematic || showFight || isSimulating
                  ? "Simulating Match..."
                  : "Auto-Play JSON Match"}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ── Combat Result Modal (same pattern as missions scout) ── */}
      {combatResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-red-500/30 bg-neutral-950 shadow-[0_0_50px_rgba(220,38,38,0.15)] animate-in zoom-in-95 duration-300">
            {/* Header banner */}
            <div className="relative h-20 w-full overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(220,38,38,0.25)_0%,rgba(0,0,0,0)_70%)]" />
              <div className="absolute bottom-4 left-4 flex items-center gap-2">
                <Swords className="size-5 text-red-500" />
                <h2 className="text-xl font-black uppercase tracking-widest text-white drop-shadow-md">
                  {combatResult?.isPlayer1Winner ? "Victory" : "Defeated"}
                </h2>
              </div>
              <div className="absolute top-3 right-3">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full bg-black/50 text-neutral-400 hover:text-white hover:bg-black/80 backdrop-blur-md"
                  onClick={() => setCombatResult(null)}
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* Winner avatar */}
              <div className="mb-6 flex flex-col items-center text-center">
                <div className="relative mb-3 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-red-500/50 bg-neutral-900 shadow-[0_0_20px_rgba(220,38,38,0.3)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      combatResult.isPlayer1Winner
                        ? `/assets/images/avatars/${combatData.players.player1.avatar?.replace(/\.[^/.]+$/, "")}.webp`
                        : `/assets/images/characters/${combatData.players.player2.avatar?.replace(/\.[^/.]+$/, "")}.webp`
                    }
                    alt="Winner"
                    className="h-full w-full object-cover object-top"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                  <div className="absolute inset-0 rounded-full shadow-inner" />
                </div>
                 <h3 className="text-xl font-bold text-white">
                  {combatResult?.winnerUsername}
                </h3>
                <p className="text-sm font-medium text-red-500 uppercase tracking-widest mt-1">
                  Winner
                </p>
              </div>

              {/* Knocked out chip */}
              {!combatResult.reward && (
                <div className="mb-6 flex flex-col items-center justify-center rounded-lg border border-neutral-800 bg-neutral-900/50 p-3 text-center">
                  <span className="text-[10px] font-bold uppercase text-neutral-500 tracking-wider">
                    Knocked Out
                  </span>
                  <span className="mt-0.5 text-sm font-bold text-white/60">
                    {combatResult.isPlayer1Winner
                      ? combatData.players.player2.username
                      : combatData.players.player1.username}
                  </span>
                </div>
              )}

              {/* Reward Section */}
              {combatResult.reward && (
                <div className="mb-6 animate-in fade-in zoom-in duration-500 delay-300 fill-mode-both">
                  <div className="flex flex-col items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-center shadow-[0_0_20px_rgba(245,158,11,0.1)]">
                    <span className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-amber-500">
                      Combat Reward Unlocked
                    </span>
                    <div className="relative mb-3 flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg border border-amber-500/20 bg-black/40 shadow-inner">
                      <img
                        src={combatResult.reward.image}
                        alt={combatResult.reward.name}
                        className="h-full w-full object-contain p-2"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-1 bg-amber-500/50" />
                    </div>
                    <h4 className="text-lg font-black uppercase tracking-tight text-white">
                      {combatResult.reward.name}
                    </h4>
                    <span
                      className={cn(
                        "mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                        combatResult.reward.rarity === "Legendary"
                          ? "bg-orange-500 text-white"
                          : combatResult.reward.rarity === "Epic"
                            ? "bg-purple-500 text-white"
                            : combatResult.reward.rarity === "Rare"
                              ? "bg-blue-500 text-white"
                              : combatResult.reward.rarity === "Uncommon"
                                ? "bg-green-500 text-white"
                                : "bg-neutral-500 text-white",
                      )}
                    >
                      {combatResult.reward.rarity}
                    </span>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  asChild
                  variant="outline"
                  className="flex-1 border-neutral-700 bg-transparent text-neutral-300 hover:bg-neutral-800 hover:text-white font-bold uppercase tracking-widest"
                >
                  <a href="/missions">
                    <Swords className="mr-2 size-4" />
                    Missions
                  </a>
                </Button>
                <Button
                  asChild
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white font-black uppercase tracking-widest shadow-[0_0_20px_rgba(220,38,38,0.3)] hover:shadow-[0_0_30px_rgba(220,38,38,0.6)] hover:scale-[1.02] transition-all duration-300"
                >
                  <a href="/home">Home</a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
