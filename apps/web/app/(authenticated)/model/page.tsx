"use client";

import { useState, useTransition, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, RotateCcw, ZoomIn, ZoomOut, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// Load ModelViewer only on client – Three.js doesn't support SSR
const ModelViewer = dynamic(() => import("@/components/3d/ModelViewer"), {
  ssr: false,
});

import { MODELS, WEAPONS } from "@/lib/models";

export default function ModelViewerPage() {
  const [activeModelId, setActiveModelId] = useState(MODELS[0]?.id || "");
  const [activeWeaponId, setActiveWeaponId] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);

  const active = MODELS.find((m) => m.id === activeModelId) ?? MODELS[0];
  const activeWeapon = WEAPONS.find((w) => w.id === activeWeaponId);

  const [activeAnimUrl, setActiveAnimUrl] = useState<string | undefined>(
    active?.animations?.[0]?.url
  );
  const [isPending, startTransition] = useTransition();

  const [activeAnimName, setActiveAnimName] = useState<string | undefined>(
    active?.animations?.[0]?.name
  );

  // Debug state for real-time weapon adjustments
  const [debugPos, setDebugPos] = useState<[number, number, number]>([0, 0, 0]);
  const [debugRot, setDebugRot] = useState<[number, number, number]>([0, 0, 0]);
  const [showDebug, setShowDebug] = useState(false);

  // Sync debug state when weapon changes
  useEffect(() => {
    if (activeWeapon) {
      setDebugPos(activeWeapon.gripPosition || [0, 0, 0]);
      setDebugRot(activeWeapon.gripRotation || [0, 0, 0]);
    }
  }, [activeWeaponId]);

  // Reset animation when model changes
  useEffect(() => {
    if (active?.animations?.[0]) {
      setActiveAnimUrl(active.animations[0].url);
      setActiveAnimName(active.animations[0].name);
    } else {
      setActiveAnimUrl(undefined);
      setActiveAnimName(undefined);
    }
  }, [active?.id, active?.animations]);

  const updatePos = (index: number, val: number) => {
    setDebugPos((prev) => {
      const next = [...prev] as [number, number, number];
      next[index] = val;
      return next;
    });
  };

  const updateRot = (index: number, val: number) => {
    setDebugRot((prev) => {
      const next = [...prev] as [number, number, number];
      next[index] = val;
      return next;
    });
  };

  return (
    <main className="relative flex h-[calc(100dvh-64px)] flex-col overflow-hidden bg-neutral-950 pt-16 text-white">
      {/* ── Dark gradient bg ────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,_rgba(220,38,38,0.08)_0%,_rgba(0,0,0,0)_70%)]" />

      {/* ── Header ────────────────────────────────── */}
      <div className="relative z-20 flex items-center justify-between px-4 pt-4 pb-2">
        <Link
          href="/home"
          className="rounded-full bg-neutral-900/70 p-2 backdrop-blur-sm transition-colors hover:bg-neutral-800"
        >
          <ArrowLeft className="h-5 w-5 text-white" />
        </Link>

        <div className="text-center">
          <p className="text-[10px] font-bold tracking-[0.3em] text-red-500 uppercase">
            3D Preview
          </p>
          <h1 className="text-xl leading-none font-black text-white uppercase italic drop-shadow">
            {active?.name || "Unknown"}
          </h1>
        </div>

        <button
          onClick={() => setShowInfo((v) => !v)}
          className="rounded-full bg-neutral-900/70 p-2 backdrop-blur-sm transition-colors hover:bg-neutral-800"
        >
          <Info className="h-5 w-5 text-neutral-400" />
        </button>
      </div>

      {/* ── Info tooltip ────────────────────────────── */}
      {showInfo && active && (
        <div className="relative z-20 mx-4 rounded-xl border border-neutral-800 bg-neutral-900/90 px-4 py-3 text-sm text-neutral-300 backdrop-blur-md">
          <p className="font-semibold text-white">{active.name}</p>
          <p className="text-neutral-400">{active.description}</p>
          <p className="mt-1 text-xs text-neutral-500">
            Drag to rotate · Pinch / scroll to zoom
          </p>
        </div>
      )}

      {/* ── 3D Canvas ───────────────────────────────── */}
      <div className="relative z-10 flex-1 flex flex-col items-center">
        {active && (
          <ModelViewer
            modelUrl={active.url}
            animations={active.animations}
            activeAnimation={activeAnimName}
            allowOrbit
            autoRotate={!activeAnimUrl} // auto rotate only if no animation is active
            scale={1.5}
            className="h-full w-full"
            weaponUrl={activeWeapon?.url}
            gripPosition={activeWeaponId ? debugPos : undefined}
            gripRotation={activeWeaponId ? debugRot : undefined}
            gripScale={activeWeapon?.gripScale}
          />
        )}

        {/* Hint overlay */}
        <div className="pointer-events-none absolute right-0 bottom-4 left-0 flex flex-col items-center gap-2">
          <span className="rounded-full bg-black/50 px-4 py-1.5 text-xs font-medium text-neutral-400 backdrop-blur-sm">
            Drag to rotate · Pinch to zoom
          </span>
        </div>
      </div>

      {/* ── Animation selector ──────────────────────────── */}
      {active.animations && active.animations.length > 0 && (
        <div className="relative z-20 flex gap-2 overflow-x-auto border-t border-neutral-800 bg-neutral-950/80 px-4 py-3 backdrop-blur-md hide-scrollbar">
          {active.animations.map((anim) => (
            <button
              key={anim.name}
              onClick={() => {
                startTransition(() => {
                  setActiveAnimUrl(anim.url);
                  setActiveAnimName(anim.name);
                });
              }}
              className={cn(
                "rounded-full whitespace-nowrap px-4 py-2 text-sm font-medium transition-all backdrop-blur-sm",
                activeAnimUrl === anim.url
                  ? "bg-[#E1AB3D]/20 text-[#E1AB3D] border border-[#E1AB3D]/50 shadow-[0_0_10px_rgba(225,171,61,0.2)]"
                  : "bg-white/5 text-white/70 border border-white/10 hover:bg-white/10 hover:text-white",
                isPending && activeAnimUrl === anim.url ? "animate-pulse opacity-70" : ""
              )}
            >
              {anim.name}
            </button>
          ))}
        </div>
      )}

      {/* ── Weapon selector (Arsenal) ────────────────────────── */}
      <div className="relative z-20 flex gap-2 overflow-x-auto border-t border-neutral-800 bg-neutral-950/80 px-4 py-3 backdrop-blur-md hide-scrollbar">
        <button
          onClick={() => setActiveWeaponId(null)}
          className={cn(
            "rounded-full whitespace-nowrap px-4 py-2 text-sm font-medium transition-all backdrop-blur-sm",
            activeWeaponId === null
              ? "bg-red-500/20 text-red-400 border border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.2)]"
              : "bg-white/5 text-white/70 border border-white/10 hover:bg-white/10 hover:text-white"
          )}
        >
          No Weapon
        </button>
        {WEAPONS.map((weapon) => (
          <button
            key={weapon.id}
            onClick={() => setActiveWeaponId(weapon.id)}
            className={cn(
              "rounded-full whitespace-nowrap px-4 py-2 text-sm font-medium transition-all backdrop-blur-sm",
              activeWeaponId === weapon.id
                ? "bg-[#3de1ab]/20 text-[#3de1ab] border border-[#3de1ab]/50 shadow-[0_0_10px_rgba(61,225,171,0.2)]"
                : "bg-white/5 text-white/70 border border-white/10 hover:bg-white/10 hover:text-white"
            )}
          >
            {weapon.name}
          </button>
        ))}
      </div>

      {/* ── Debug Panel ──────────────────────────── */}
      <button
        onClick={() => setShowDebug((v) => !v)}
        className="fixed bottom-32 right-4 z-50 rounded-full bg-red-600 p-3 shadow-lg hover:bg-red-500"
      >
        <RotateCcw className="h-5 w-5 text-white" />
      </button>

      {showDebug && activeWeaponId && (
        <div className="fixed top-20 right-4 z-50 w-64 max-h-[70vh] overflow-y-auto rounded-2xl border border-neutral-800 bg-black/90 p-4 text-xs backdrop-blur-xl">
          <h3 className="mb-4 font-bold text-red-500 uppercase tracking-widest">
            Grip Adjuster
          </h3>
          
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-neutral-400 font-semibold uppercase">Position (X, Y, Z)</p>
              {[0, 1, 2].map((i) => (
                <div key={`p-${i}`} className="flex items-center gap-2 mb-2">
                  <span className="w-4 text-neutral-500 uppercase">{i === 0 ? "X" : i === 1 ? "Y" : "Z"}</span>
                  <input
                    type="range"
                    min="-1"
                    max="1"
                    step="0.01"
                    value={debugPos[i]}
                    onChange={(e) => updatePos(i, parseFloat(e.target.value))}
                    className="flex-1 accent-red-600"
                  />
                  <span className="w-10 text-right tabular-nums">{debugPos[i].toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div>
              <p className="mb-2 text-neutral-400 font-semibold uppercase">Rotation (X, Y, Z)</p>
              {[0, 1, 2].map((i) => (
                <div key={`r-${i}`} className="flex items-center gap-2 mb-2">
                  <span className="w-4 text-neutral-500 uppercase">{i === 0 ? "X" : i === 1 ? "Y" : "Z"}</span>
                  <input
                    type="range"
                    min={-Math.PI}
                    max={Math.PI}
                    step="0.05"
                    value={debugRot[i]}
                    onChange={(e) => updateRot(i, parseFloat(e.target.value))}
                    className="flex-1 accent-[#3de1ab]"
                  />
                  <span className="w-10 text-right tabular-nums">{debugRot[i].toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-neutral-800">
              <p className="mb-1 text-neutral-500 uppercase">Values for lib/models.ts:</p>
              <pre className="p-2 bg-neutral-900 rounded text-[10px] text-green-400 overflow-x-auto">
                {`gripPosition: [${debugPos.map(v => v.toFixed(2)).join(", ")}],\ngripRotation: [${debugRot.map(v => v.toFixed(2)).join(", ")}],`}
              </pre>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
