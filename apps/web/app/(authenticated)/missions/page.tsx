"use client";

import { useState } from "react";
import {
  Zap,
  Swords,
  Loader2,
  Target,
  Crosshair,
  X,
  Heart,
  Shield,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

const MOCK_MISSIONS = [
  {
    id: "m1",
    title: "Debt Collector",
    description:
      "Tony owes the Family. Go to the bakery and make sure he pays... one way or another.",
    image: "/assets/images/missions/mafia-restaurant.webp",
    energyCost: 15,
    baseXp: 50,
    baseRespect: 10,
    completed: false,
    enemy: {
      name: "Tony",
      level: 1,
      hp: 80,
      weaponName: "Wooden Bat",
      weaponType: "Melee",
      avatar: "italian-common",
    },
  },
  {
    id: "m2",
    title: "La Familia",
    description:
      "My prima is in a bind with the wrong crew. Get her out safe. Family is everything.",
    image: "/assets/images/missions/chicano-lowrider.webp",
    energyCost: 30,
    baseXp: 120,
    baseRespect: 45,
    completed: false,
    enemy: {
      name: "Hector",
      level: 2,
      hp: 90,
      weaponName: "Metal Bat",
      weaponType: "Melee",
      avatar: "chicano-common",
    },
  },
  {
    id: "m3",
    title: "Propaganda Blitz",
    description:
      "Cover their corporate lies with our truth. Post anti-establishment flyers in every high-spot.",
    image: "/assets/images/missions/punk-fire.webp",
    energyCost: 20,
    baseXp: 75,
    baseRespect: 20,
    completed: false,
    enemy: {
      name: "Punk",
      level: 3,
      hp: 100,
      weaponName: "Barbed Wire Bat",
      weaponType: "Melee",
      avatar: "punk-common",
    },
  },
];

export default function MissionsPage() {
  const router = useRouter();
  const [scoutedMission, setScoutedMission] = useState<any | null>(null);

  const handleScout = (mission: any) => {
    setScoutedMission(mission);
  };

  const handleEngage = (missionId: string) => {
    router.push(`/combat-3d?mission=${missionId}`);
  };

  return (
    <div className="container mx-auto max-w-7xl px-4 py-8">
      {/* Header Section */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Target className="size-6 text-red-500" />
            <h1 className="text-3xl font-black tracking-widest text-white uppercase drop-shadow-md">
              Missions
            </h1>
          </div>
          <p className="text-sm font-medium text-neutral-400">
            Scout targets, engage in turf wars, and build your respect.
          </p>
        </div>
      </div>

      {/* Missions Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xlu:grid-cols-3">
        {MOCK_MISSIONS.map((mission) => {
          return (
            <div
              key={mission.id}
              className="group relative overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900/80 shadow-lg backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-red-500/50 hover:bg-neutral-900 hover:shadow-[0_10px_30px_-10px_rgba(220,38,38,0.25)]"
            >
              <div className="flex min-h-32 max-h-44 w-full">
                {/* Image Section */}
                <div className="relative w-2/5 shrink-0 overflow-hidden bg-black/50">
                  <img
                    src={mission.image}
                    alt={mission.title}
                    className={cn(
                      "h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-110 group-hover:opacity-100",
                      mission.completed &&
                        "opacity-30 grayscale group-hover:opacity-30",
                    )}
                  />
                  <div className="absolute inset-0 bg-linear-to-r from-transparent to-neutral-900/95" />
                </div>

                {/* Content Section */}
                <div className="relative z-10 flex w-3/5 flex-col gap-2 p-4">
                  <div>
                    <h3
                      className={cn(
                        "mb-1.5 text-lg leading-tight font-black uppercase tracking-wide",
                        mission.completed ? "text-neutral-500" : "text-white",
                      )}
                    >
                      {mission.title}
                    </h3>
                    <p className="line-clamp-2 text-xs font-medium leading-relaxed text-neutral-400">
                      {mission.description}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <Button
                      size="sm"
                      disabled={mission.completed}
                      onClick={() => handleScout(mission)}
                      className={cn(
                        "h-8 px-4 text-xs font-black tracking-widest uppercase transition-all duration-300 bg-red-600/10 text-red-500 hover:bg-red-600 hover:text-white border border-red-900/50 hover:border-red-500 hover:shadow-[0_0_15px_rgba(220,38,38,0.5)]",
                      )}
                    >
                      {mission.completed ? (
                        "Done"
                      ) : (
                        <>
                          <Crosshair className="mr-1.5 size-3.5" />
                          Scout
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Scout Modal Overlay */}
      {scoutedMission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-red-500/30 bg-neutral-950 shadow-[0_0_50px_rgba(220,38,38,0.15)] animate-in zoom-in-95 duration-300">
            {/* Modal Header Image */}
            <div className="relative h-32 w-full overflow-hidden">
              <img
                src={scoutedMission.image}
                alt="Mission"
                className="w-full h-full object-cover opacity-40 grayscale"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 to-transparent" />
              <div className="absolute top-4 right-4">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full bg-black/50 text-neutral-400 hover:text-white hover:bg-black/80 backdrop-blur-md"
                  onClick={() => setScoutedMission(null)}
                >
                  <X className="size-4" />
                </Button>
              </div>
              <div className="absolute bottom-4 left-4 flex items-center gap-2">
                <Target className="size-5 text-red-500" />
                <h2 className="text-xl font-black uppercase tracking-widest text-white drop-shadow-md">
                  Target Identified
                </h2>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              <div className="mb-6 flex flex-col items-center text-center">
                <div className="relative mb-3 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-red-500/50 bg-neutral-900 shadow-[0_0_20px_rgba(220,38,38,0.3)]">
                  <img
                    src={`/assets/images/characters/${scoutedMission.enemy.avatar}.webp`}
                    alt={scoutedMission.enemy.name}
                    className="h-full w-full object-cover object-top"
                  />
                  <div className="absolute inset-0 rounded-full shadow-inner" />
                </div>
                <h3 className="text-xl font-bold text-white">
                  {scoutedMission.enemy.name}
                </h3>
                <p className="text-sm font-medium text-red-500 uppercase tracking-widest mt-1">
                  Level {scoutedMission.enemy.level}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="flex flex-col items-center justify-center rounded-lg border border-neutral-800 bg-neutral-900/50 p-3">
                  <Heart className="mb-1 text-green-500 size-5" />
                  <span className="text-2xl font-black text-white">
                    {scoutedMission.enemy.hp}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-neutral-500 tracking-wider">
                    Health Points
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center rounded-lg border border-neutral-800 bg-neutral-900/50 p-3">
                  <Swords className="mb-1 text-neutral-400 size-5" />
                  <span className="text-sm font-bold text-white mt-1 text-center leading-tight truncate w-full">
                    {scoutedMission.enemy.weaponName}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-neutral-500 tracking-wider mt-1">
                    {scoutedMission.enemy.weaponType}
                  </span>
                </div>
              </div>

              <Button
                onClick={() => handleEngage(scoutedMission.id)}
                className="w-full h-12 bg-red-600 hover:bg-red-500 text-white font-black uppercase tracking-widest transition-all duration-300 shadow-[0_0_20px_rgba(220,38,38,0.3)] hover:shadow-[0_0_30px_rgba(220,38,38,0.6)] hover:scale-[1.02]"
              >
                <Swords className="mr-2 size-5" />
                Engage Target
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
