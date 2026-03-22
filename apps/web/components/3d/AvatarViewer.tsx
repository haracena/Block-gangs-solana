"use client";

import { Suspense, useState, useEffect, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import CharacterModel from "./CharacterModel";

// Preload animations for the avatar viewer
const ANIM_IDLE = "/assets/models/mixamo animations/Bouncing Fight Idle.glb";
const ANIM_PUNCH = "/assets/models/mixamo animations/Cross Punch.glb";
const ANIM_KICK = "/assets/models/mixamo animations/Mma Kick.glb";

interface AvatarViewerProps {
  avatarImage: string; // e.g., "avatar-chicano-male.webp"
}

// Fallback loader showing the pulsing 2D sprite
function AvatarLoader({ imageUrl }: { imageUrl: string }) {
  return (
    <Html center>
      <div className="flex flex-col items-center justify-center">
        <h2 className="text-2xl font-black animate-pulse uppercase tracking-widest text-primary">
          Loading Character...
        </h2>
      </div>
    </Html>
  );
}

export default function AvatarViewer({ avatarImage }: AvatarViewerProps) {
  // Convert "avatar-chicano-male.webp" -> "avatar-chicano-male.glb"
  const modelFilename = avatarImage.replace(/\.webp$/, ".glb");
  const modelUrl = `/assets/models/${modelFilename}`;

  const [activeAnim, setActiveAnim] = useState("Idle");

  // Format animation list for CharacterModel
  const animations = useMemo(
    () => [
      { name: "Idle", url: ANIM_IDLE },
      { name: "Punch", url: ANIM_PUNCH },
      { name: "Kick", url: ANIM_KICK },
    ],
    [],
  );

  // Play random attacks while idle
  useEffect(() => {
    if (activeAnim !== "Idle") return;

    // Wait random time between 2 and 5 seconds before attacking
    const timeToWait = Math.random() * 3000 + 1000;

    const timer = setTimeout(() => {
      const attacks = ["Punch", "Kick"];
      const randomAttack = attacks[Math.floor(Math.random() * attacks.length)];
      setActiveAnim(randomAttack || "Punch");
    }, timeToWait);

    return () => clearTimeout(timer);
  }, [activeAnim]);

  // When attack finishes, CharacterModel calls this callback
  const handleAnimationEnd = () => {
    setActiveAnim("Idle");
  };

  return (
    <div className="w-full h-full relative cursor-grab active:cursor-grabbing">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.5, 4], fov: 45 }}
        style={{ background: "transparent" }}
        className="w-full h-full"
      >
        {/* Lights copied exactly from CombatScene */}
        <ambientLight intensity={1.5} color="#ffffff" />
        <directionalLight position={[0, 2, 5]} intensity={8} color="#ffffff" />
        <spotLight
          position={[-0.7, 5, 0.5]}
          angle={0.35}
          penumbra={0.4}
          intensity={80}
          color="#ffaa44"
        />
        <spotLight
          position={[0.7, 5, 0.5]}
          angle={0.35}
          penumbra={0.4}
          intensity={80}
          color="#ffaa44"
        />
        <directionalLight
          position={[0, 3, -5]}
          intensity={0.8}
          color="#88aaff"
        />

        <Suspense fallback={<AvatarLoader imageUrl={avatarImage} />}>
          {/* We position it similarly to CombatScene so framing works */}
          <CharacterModel
            url={modelUrl}
            animations={animations}
            activeAnimation={activeAnim}
            onAnimationEnd={handleAnimationEnd}
            scale={3.2}
            position={[0, -1, 0]}
            rotation={[0, 0, 0]}
          />
        </Suspense>

        {/* 
          Orbit controls restricted so they only rotate horizontally (turntable) 
          Target is set slightly up (0, 0.5, 0) so the camera focuses on the chest/face
          rather than the feet [0,0,0], preventing the "looking from below" effect.
        */}
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI / 2.5}
          maxPolarAngle={Math.PI / 2}
          target={[0, 0.5, 0]}
        />
      </Canvas>
    </div>
  );
}
