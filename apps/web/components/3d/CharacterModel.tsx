"use client";

import { useRef, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";

export interface AnimData {
  name: string;
  url: string;
  timeScale?: number;
  recoveryDelay?: number;
}

interface CharacterModelProps {
  url: string;
  animations?: AnimData[];
  activeAnimation?: string;
  scale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  onAnimationEnd?: (animationName: string) => void;
  // Optional weapon to attach to the right hand bone
  weaponUrl?: string;
  gripPosition?: [number, number, number];
  gripRotation?: [number, number, number];
  gripScale?: number;
}

// Actions that should play exactly once (no looping) and hold their final frame while fading out
const ONE_SHOT_ANIMATIONS = [
  "Punch",
  "Hit",
  "Kick",
  "Death",
  "Slash", // Matches Sword Slash and Normal Slash
  "Heavy", // Matches Heavy Swing, Heavy Normal, Heavy Crit
  "Dodge",
];

// ── Weapon attachment ─────────────────────────────────────────────────
function WeaponInHand({
  wUrl,
  gPos,
  gRot,
  gScale,
  character,
}: {
  wUrl: string;
  gPos: [number, number, number];
  gRot: [number, number, number];
  gScale: number;
  character: THREE.Object3D;
}) {
  const { scene: weaponScene } = useGLTF(wUrl);
  const weaponClone = useMemo(() => {
    const clone = weaponScene.clone(true);
    clone.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        (c as THREE.Mesh).castShadow = true;
        // Ensure depth write is true so it doesn't get culled behind the character
        if ((c as THREE.Mesh).material) {
          const mat = (c as THREE.Mesh).material as THREE.Material;
          mat.depthWrite = true;
          mat.depthTest = true;
        }
      }
    });
    return clone;
  }, [weaponScene]);

  const weaponGroupRef = useRef<THREE.Group>(null);
  const handBoneRef = useRef<THREE.Object3D | null>(null);

  // Find the bone once
  useEffect(() => {
    character.traverse((obj) => {
      if (obj.name.toLowerCase().endsWith("righthand")) handBoneRef.current = obj;
    });
    if (!handBoneRef.current) {
      console.warn("[WeaponInHand] mixamorigRightHand bone not found");
    }
  }, [character]);

  // Sync position/rotation every frame instead of mutating the native bone array
  const pos = useMemo(() => new THREE.Vector3(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);

  useFrame(() => {
    if (handBoneRef.current && weaponGroupRef.current) {
      handBoneRef.current.getWorldPosition(pos);
      handBoneRef.current.getWorldQuaternion(quat);
      weaponGroupRef.current.position.copy(pos);
      weaponGroupRef.current.quaternion.copy(quat);
    }
  });

  return (
    <group ref={weaponGroupRef}>
      {/* We place the weapon inside a group synced to the hand, then apply the grip offset manually */}
      <group position={gPos} rotation={gRot} scale={gScale}>
        <primitive object={weaponClone} />
      </group>
    </group>
  );
}

export default function CharacterModel({
  url,
  animations = [],
  activeAnimation,
  scale = 1,
  position = [0, -1, 0],
  rotation = [0, 0, 0],
  onAnimationEnd,
  weaponUrl,
  gripPosition = [0, 0, 0],
  gripRotation = [0, 0, 0],
  gripScale = 1,
}: CharacterModelProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations: modelAnimations } = useGLTF(url);

  // Deep clone the scene and its skeleton so each instance animates independently
  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);
    
    // Mutate materials immediately during initialization before the first render!
    // If we do this in a useEffect, Three.js is forced to heavily recompile shaders 
    // for every character after the first frame, which can crash the GPU / WebGL context.
    clone.traverse((child) => {
      if (
        (child as THREE.Mesh).isMesh ||
        (child as THREE.SkinnedMesh).isSkinnedMesh
      ) {
        const mesh = child as THREE.Mesh;
        mesh.frustumCulled = false;

        if (mesh.material) {
          const mat = mesh.material as THREE.Material | THREE.Material[];
          const materials = Array.isArray(mat) ? mat : [mat];

          materials.forEach((m) => {
            m.depthWrite = true;
            m.depthTest = true;
            
            if (m.transparent) {
              m.alphaTest = 0.5;
              // CRITICAL OPTIMIZATION: If we use alphaTest for cutouts (hair/clothes), 
              // we MUST disable proper transparency to prevent the GPU from sorting 
              // thousands of overlapping polygons which causes WebGL Context Lost!
              m.transparent = false; 
            }
          });
        }
      }
    });
    
    return clone;
  }, [scene]);

  // Extract URLs to load them all simultaneously
  const animUrls = useMemo(() => animations.map((a) => a.url), [animations]);
  // useGLTF accepts an array of strings and returns an array of GLTF results
  const externalGltfs = useGLTF(animUrls) as unknown as {
    animations: THREE.AnimationClip[];
  }[];

  // Combine model's own animations with EVERY external animation, mapped by name!
  const allAnimations = useMemo(() => {
    const combined = [...modelAnimations];

    // For each external GLTF loaded, extract its clips and rename them
    // to match the button name in `animations` so `actions["Punch"]` works natively!
    externalGltfs.forEach((gltf, index) => {
      const animDef = animations[index];
      if (gltf.animations && gltf.animations.length > 0) {
        gltf.animations.forEach((clip: THREE.AnimationClip) => {
          const clone = clip.clone();
          // Map UUID and Name to bypass Mixamo caching and enable crossfades
          // @ts-expect-error - overriding readonly UUID
          clone.uuid = animDef.url + clone.uuid;
          clone.name = animDef.name;
          combined.push(clone);
        });
      }
    });

    return combined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelAnimations, animations]);

  const { actions, mixer } = useAnimations(allAnimations, groupRef);

  const onAnimationEndRef = useRef(onAnimationEnd);

  // Keep the ref updated with the latest callback
  useEffect(() => {
    onAnimationEndRef.current = onAnimationEnd;
  }, [onAnimationEnd]);

  const currentActionRef = useRef<THREE.AnimationAction | null>(null);

  useEffect(() => {
    if (!actions || !mixer) return;

    // Determine which animation to play
    const animationToPlay = activeAnimation || allAnimations[0]?.name;
    let action: THREE.AnimationAction | undefined;

    if (animationToPlay && actions[animationToPlay]) {
      action = actions[animationToPlay]!;

      // Determine if it should loop or play once
      const isOneShot = ONE_SHOT_ANIMATIONS.some((name) =>
        animationToPlay.toLowerCase().includes(name.toLowerCase())
      );

      // Find if there is a custom timeScale assigned to this animation in lib/models.ts
      const customTimeScale =
        animations.find((a) => a.name === animationToPlay)?.timeScale || 1;
      action.setEffectiveTimeScale(customTimeScale);

      if (isOneShot) {
        action.setLoop(THREE.LoopOnce, 1);
        // eslint-disable-next-line
        action.clampWhenFinished = true; // Hold final frame, don't snap to T-pose
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
        // eslint-disable-next-line
        action.clampWhenFinished = false;
      }
    } else if (allAnimations.length > 0) {
      // Fallback to the first animation if activeAnimation is not found or not provided
      action = actions[allAnimations[0].name]!;
      action.setLoop(THREE.LoopRepeat, Infinity);
    }

    if (action) {
      action.reset().play();

      // Smoothly crossfade from previous animation to prevent 1-frame T-pose snapping
      // Use warp=false so the new animation doesn't stretch its timescale to match the old one!
      if (currentActionRef.current && currentActionRef.current !== action) {
        currentActionRef.current.crossFadeTo(action, 0.15, false);
      }
      
      currentActionRef.current = action;
    }

    // Add event listener to the mixer to know when a one-shot animation finishes
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const handleFinished = (e: any) => {
      const finishedClipName = e.action?.getClip()?.name;
      if (finishedClipName && finishedClipName === animationToPlay) {
        // Look up per-animation recovery hold before crossfading back to Idle
        const recoveryDelay =
          animations.find((a) => a.name === finishedClipName)?.recoveryDelay ||
          0;
        setTimeout(() => {
          if (onAnimationEndRef.current)
            onAnimationEndRef.current(finishedClipName);
        }, recoveryDelay);
      }
    };

    mixer.addEventListener("finished", handleFinished);

    return () => {
      mixer.removeEventListener("finished", handleFinished);
      // We no longer manually fadeOut here because crossFadeFrom handles the seamless transition!
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions, mixer, activeAnimation, allAnimations]);

  // Apply base Y rotation offset and position props from the parent Scene
  return (
    <>
      <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
        <group rotation={[Math.PI / 2, 0, 0]}>
          <primitive object={clonedScene} />
        </group>
      </group>
      {weaponUrl && (
        <WeaponInHand
          wUrl={weaponUrl}
          gPos={gripPosition}
          gRot={gripRotation}
          gScale={gripScale}
          character={clonedScene}
        />
      )}
    </>
  );
}
