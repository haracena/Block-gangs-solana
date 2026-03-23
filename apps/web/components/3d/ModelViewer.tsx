"use client";

import { Suspense, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import type { Group } from "three";
import CharacterModel, { AnimData } from "./CharacterModel";

function Loader() {
  return (
    <Html center>
      <div className="font-heading text-xl font-bold whitespace-nowrap text-[#d0bdf4] drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
        LOADING NEXT...
      </div>
    </Html>
  );
}

function AutoRotate({ children }: { children: React.ReactNode }) {
  const groupRef = useRef<Group>(null);

  // Rotate slowly around Y axis
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.25;
  });
  return <group ref={groupRef}>{children}</group>;
}

export interface ModelViewerProps {
  modelUrl: string;
  animations?: AnimData[];
  activeAnimation?: string;
  allowOrbit?: boolean;
  autoRotate?: boolean;
  scale?: number;
  className?: string;
  weaponUrl?: string;
  gripPosition?: [number, number, number];
  gripRotation?: [number, number, number];
  gripScale?: number;
}

export default function ModelViewer({
  modelUrl,
  animations = [],
  activeAnimation,
  allowOrbit = true,
  autoRotate = true,
  scale = 1.5,
  className = "",
  weaponUrl,
  gripPosition,
  gripRotation,
  gripScale,
}: ModelViewerProps) {
  return (
    <div className={`relative w-full ${className}`}>
      <Canvas
        // Camera slightly higher and further back to see full body
        camera={{ position: [0, 1.5, 4], fov: 45 }}
        style={{ background: "transparent" }}
      >
        <ambientLight intensity={7} />
        <directionalLight position={[0, 3, 5]} intensity={10} />
        <directionalLight position={[5, 2, 4]} intensity={7} />
        <directionalLight position={[-5, 2, 4]} intensity={7} />
        <directionalLight position={[0, 8, 2]} intensity={5} />
        <directionalLight position={[0, 4, -5]} intensity={2} />

        <Suspense fallback={<Loader />}>
          {autoRotate ? (
            <AutoRotate>
              <CharacterModel
                url={modelUrl}
                animations={animations}
                activeAnimation={activeAnimation}
                scale={scale}
                weaponUrl={weaponUrl}
                gripPosition={gripPosition}
                gripRotation={gripRotation}
                gripScale={gripScale}
              />
            </AutoRotate>
          ) : (
            <CharacterModel
              url={modelUrl}
              animations={animations}
              activeAnimation={activeAnimation}
              scale={scale}
              weaponUrl={weaponUrl}
              gripPosition={gripPosition}
              gripRotation={gripRotation}
              gripScale={gripScale}
            />
          )}
        </Suspense>

        {allowOrbit && (
          <OrbitControls
            enableZoom={allowOrbit}
            enablePan={false}
            enableRotate={allowOrbit}
            minPolarAngle={Math.PI / 3} // Allow some upward tilt
            maxPolarAngle={Math.PI / 1.5} // Allow some downward tilt
            target={[0, 0.8, 0]} // Always face the center between the fighters at chest level
          />
        )}
      </Canvas>
    </div>
  );
}
