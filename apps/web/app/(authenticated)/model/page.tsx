"use client";

import { useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, RotateCcw, ZoomIn, ZoomOut, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// Load ModelViewer only on client – Three.js doesn't support SSR
const ModelViewer = dynamic(() => import("@/components/3d/ModelViewer"), {
  ssr: false,
});

import { MODELS } from "@/lib/models";

export default function ModelViewerPage() {
  const [activeModelId, setActiveModelId] = useState(MODELS[0].id);
  const [showInfo, setShowInfo] = useState(false);

  const active = MODELS.find((m) => m.id === activeModelId) ?? MODELS[0];

  const [activeAnimUrl, setActiveAnimUrl] = useState<string | undefined>(
    active.animations?.[0]?.url
  );
  const [isPending, startTransition] = useTransition();
  
  const [activeAnimName, setActiveAnimName] = useState<string | undefined>(
    active.animations?.[0]?.name
  );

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
            {active.name}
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
      {showInfo && (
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
        <ModelViewer
          modelUrl={active.url}
          animations={active.animations}
          activeAnimation={activeAnimName}
          allowOrbit
          autoRotate={!activeAnimUrl} // auto rotate only if no animation is active
          className="h-full w-full"
        />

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

      {/* ── Model selector ──────────────────────────── */}
      {MODELS.length > 1 && (
        <div className="relative z-20 flex gap-2 overflow-x-auto border-t border-neutral-800 bg-neutral-950/80 px-4 py-3 backdrop-blur-md">
          {MODELS.map((model) => (
            <button
              key={model.id}
              onClick={() => setActiveModelId(model.id)}
              className={cn(
                "shrink-0 rounded-xl border px-4 py-2 text-xs font-bold tracking-wider uppercase transition-all",
                activeModelId === model.id
                  ? "border-red-600 bg-red-600/20 text-red-400"
                  : "border-neutral-800 bg-neutral-900/50 text-neutral-400 hover:border-neutral-600"
              )}
            >
              {model.name}
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
