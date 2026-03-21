"use client";

import { useRef, useMemo, useEffect, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  OrbitControls,
  Html,
  ContactShadows,
} from "@react-three/drei";
import CharacterModel, { AnimData } from "./CharacterModel";

// Animates the camera along a spline orbit around the fighters, then calls onComplete
function CinematicCamera({ onComplete }: { onComplete: () => void }) {
  const { camera } = useThree();
  const elapsedRef = useRef(0);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // 4-point spline: starts from the side at low angle, sweeps to front
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-5, 0.8, 1), // Side-low angle
        new THREE.Vector3(-2, 2.8, 3), // Arc up and forward
        new THREE.Vector3(0, 2.2, 4.5), // Settle front-center
        new THREE.Vector3(0, 1.5, 4), // Final camera position
      ]),
    []
  );

  const DURATION = 3.5; // seconds

  useFrame((_, delta) => {
    if (completedRef.current) return;
    elapsedRef.current = Math.min(elapsedRef.current + delta, DURATION);
    const t = elapsedRef.current / DURATION;

    // Cubic ease-in-out for smooth deceleration at the end
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const point = curve.getPoint(eased);
    camera.position.copy(point);
    camera.lookAt(0, 0.3, 0); // Always face the center between the fighters

    if (t >= 1 && !completedRef.current) {
      completedRef.current = true;
      // Delay slightly so the camera settles before the match fires
      setTimeout(() => onCompleteRef.current(), 200);
    }
  });

  return null;
}

function Loader() {
  return (
    <Html center>
      <div className="font-heading text-xl font-bold whitespace-nowrap text-[#d0bdf4] drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
        PREPARING ARENA...
      </div>
    </Html>
  );
}

export interface FighterData {
  modelUrl: string;
  animations?: AnimData[];
  activeAnimation?: string;
  scale?: number;
  position?: [number, number, number];
  onAnimationEnd?: (animationName: string) => void;
  weaponUrl?: string;
  gripPosition?: [number, number, number];
  gripRotation?: [number, number, number];
  gripScale?: number;
}

interface CombatSceneProps {
  player1: FighterData;
  player2: FighterData;
  allowOrbit?: boolean;
  isCinematic?: boolean;
  onCinematicEnd?: () => void;
}

export default function CombatScene({
  player1,
  player2,
  allowOrbit = true,
  isCinematic = false,
  onCinematicEnd,
}: CombatSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.5, 4], fov: 45 }}
      style={{ background: "transparent" }}
      className="absolute inset-0"
    >
      {/* White ambient fill */}
      <ambientLight intensity={1.5} color="#ffffff" />

      {/* Front key light */}
      <directionalLight position={[0, 2, 5]} intensity={8} color="#ffffff" />

      {/* Street lamp over Player 1 */}
      <spotLight
        position={[-0.7, 5, 0.5]}
        angle={0.35}
        penumbra={0.4}
        intensity={80}
        color="#ffaa44"
      />

      {/* Street lamp over Player 2 */}
      <spotLight
        position={[0.7, 5, 0.5]}
        angle={0.35}
        penumbra={0.4}
        intensity={80}
        color="#ffaa44"
      />

      {/* Cool blue rim light */}
      <directionalLight position={[0, 3, -5]} intensity={0.8} color="#88aaff" />

      <Suspense fallback={<Loader />}>
        {/* Player 1 (Left side, facing right) */}
        <CharacterModel
          key={player1.modelUrl}
          url={player1.modelUrl}
          animations={player1.animations}
          activeAnimation={player1.activeAnimation}
          scale={player1.scale || 1.5}
          position={player1.position || [-0.7, -1, 0]}
          rotation={[0, Math.PI / 2, 0]}
          onAnimationEnd={player1.onAnimationEnd}
          weaponUrl={player1.weaponUrl}
          gripPosition={player1.gripPosition}
          gripRotation={player1.gripRotation}
          gripScale={player1.gripScale}
        />
      </Suspense>

      <Suspense fallback={<Loader />}>
        {/* Player 2 (Right side, facing left) */}
        <CharacterModel
          key={player2.modelUrl}
          url={player2.modelUrl}
          animations={player2.animations}
          activeAnimation={player2.activeAnimation}
          scale={player2.scale || 1.5}
          position={player2.position || [0.7, -1, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          onAnimationEnd={player2.onAnimationEnd}
          weaponUrl={player2.weaponUrl}
          gripPosition={player2.gripPosition}
          gripRotation={player2.gripRotation}
          gripScale={player2.gripScale}
        />
      </Suspense>

      {/* Dynamic shadows on the floor */}
      <ContactShadows
        position={[0, -1, 0]}
        opacity={0.4}
        scale={10}
        blur={2}
        far={4}
        resolution={256}
        frames={1}
      />

      {/* Environment mapping disabled: It triples the shader compilation time and causes WebGL Context Lost on initial mount with many meshes */}


      {/* Cinematic camera sweep — disabled once intro is done */}
      {isCinematic && (
        <CinematicCamera onComplete={onCinematicEnd ?? (() => {})} />
      )}

      {/* Camera Controls — only active outside cinematic */}
      {!isCinematic && allowOrbit && (
        <OrbitControls
          enablePan={false}
          enableZoom={true}
          minDistance={1.5}
          maxDistance={8}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={Math.PI / 2}
        />
      )}
    </Canvas>
  );
}
