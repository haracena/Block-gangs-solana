export interface ModelAnimation {
  name: string;
  url: string;
  impactDelay?: number;
  timeScale?: number;
  recoveryDelay?: number;
}

export interface WeaponModel {
  id: string;
  name: string;
  url: string;
  // Offset applied to position the weapon correctly in the character's grip
  gripPosition?: [number, number, number];
  gripRotation?: [number, number, number]; // Euler angles in radians
  gripScale?: number;
}

export interface GameModel {
  id: string;
  name: string;
  description: string;
  url: string;
  animations?: ModelAnimation[];
}

// Available weapons — static meshes attached to the right hand bone
export const WEAPONS: WeaponModel[] = [
  {
    id: "85adc463-cc3f-4444-a5b0-8a1650becd15", // Wooden Baseball Bat
    name: "Wooden Baseball Bat",
    url: "/assets/models/weapons/baseball-bat-wooden.glb",
    gripPosition: [0, 0.3, 0],
    gripRotation: [Math.PI / 2, Math.PI * 2, 0],
    gripScale: 1,
  },
  {
    id: "1d6c1827-69f7-4ee2-a5cf-a88e9646b1fc", // Metal Baseball Bat
    name: "Metal Baseball Bat",
    url: "/assets/models/weapons/baseball-bat-metal.glb",
    gripPosition: [0, 0.3, 0],
    gripRotation: [Math.PI / 2, Math.PI * 2, 0],
    gripScale: 1,
  },
  {
    id: "80cb224b-c0c1-4293-9075-13c5aed4400e", // Barbed Wire Baseball Bat
    name: "Barbed Wire Baseball Bat",
    url: "/assets/models/weapons/barbed-wire-bat.glb",
    gripPosition: [0, 0.3, 0],
    gripRotation: [Math.PI / 2, Math.PI * 2, 0],
    gripScale: 1,
  },
];

const SHARED_ANIMATIONS: ModelAnimation[] = [
  {
    name: "Idle",
    url: "/assets/models/mixamo animations/Bouncing Fight Idle.glb",
  },
  {
    name: "Punch",
    url: "/assets/models/mixamo animations/Cross Punch.glb",
    impactDelay: 750,
    timeScale: 1.25,
    recoveryDelay: 0, // Brief hold on the retracted fist before returning to stance
  },
  {
    name: "Dodge",
    url: "/assets/models/mixamo animations/Dodging Right.glb",
    timeScale: 1.5,
    recoveryDelay: 0, // Hold the sidestep pose before returning
  },
  {
    name: "Kick",
    url: "/assets/models/mixamo animations/Mma Kick.glb",
    impactDelay: 450,
    recoveryDelay: 0, // Foot needs to return to ground — longer hold feels natural
  },
  {
    name: "Sword Slash",
    url: "/assets/models/mixamo animations/Stable Sword Inward Slash.glb",
    impactDelay: 600,
    timeScale: 1.75,
    recoveryDelay: 0,
  },
  {
    name: "Heavy Swing",
    url: "/assets/models/mixamo animations/Heavy Weapon Swing.glb",
    impactDelay: 1100,
    timeScale: 2,
    recoveryDelay: 0,
  },
  {
    name: "Heavy Normal",
    url: "/assets/models/mixamo animations/golpe-pesado-normal.glb",
    impactDelay: 600,
    timeScale: 1,
    recoveryDelay: 0,
  },
  {
    name: "Heavy Crit",
    url: "/assets/models/mixamo animations/golpe-pesado-crit.glb",
    impactDelay: 800,
    timeScale: 1,
    recoveryDelay: 0,
  },
  {
    name: "Hit",
    url: "/assets/models/mixamo animations/Big Hit To Head.glb",
    recoveryDelay: 0, // Sharp pain reaction, snap back quickly
  },
  {
    name: "Death",
    url: "/assets/models/mixamo animations/Falling Back Death.glb",
    // No recoveryDelay — Death never reverts, stays on the ground
  },
];

export const MODELS: GameModel[] = [
  {
    id: "italian-common",
    name: "Italian",
    description: "Italian mob character",
    url: "/assets/models/italian-common.glb",
    animations: SHARED_ANIMATIONS,
  },
  {
    id: "chicano-common",
    name: "Chicano",
    description: "Chicano character",
    url: "/assets/models/chicano-common.glb",
    animations: SHARED_ANIMATIONS,
  },
  {
    id: "punk-common",
    name: "Punk",
    description: "Punk character",
    url: "/assets/models/punk-common.glb",
    animations: SHARED_ANIMATIONS,
  },
  {
    id: "avatar-chicano-male",
    name: "Chicano ♂",
    description: "Male Chicano avatar",
    url: "/assets/models/avatar-chicano-male.glb",
    animations: SHARED_ANIMATIONS,
  },
  {
    id: "avatar-chicano-female",
    name: "Chicano ♀",
    description: "Female Chicano avatar",
    url: "/assets/models/avatar-chicano-female.glb",
    animations: SHARED_ANIMATIONS,
  },
];

// Preload all assets into the useGLTF cache to prevent race conditions
// when multiple CharacterModels mount identically in parallel
if (typeof window !== "undefined") {
  import("@react-three/drei").then(({ useGLTF }) => {
    WEAPONS.forEach((w) => useGLTF.preload(w.url));
    MODELS.forEach((model) => {
      useGLTF.preload(model.url);
      model.animations?.forEach((anim) => useGLTF.preload(anim.url));
    });
  });
}
