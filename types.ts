export enum AppState {
  INTRO = 'INTRO',
  EXPERIENCE = 'EXPERIENCE',
  GESTURE_MODE = 'GESTURE_MODE'
}

export enum TreeState {
  TREE = 'TREE',
  EXPLODE = 'EXPLODE'
}

export interface ParticleData {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  color: string;
  type: 'leaf' | 'ornament' | 'ribbon' | 'trunk' | 'branch';
  speed: number;
  explodeDir: [number, number, number]; // Vector for explosion
}