export interface GearParameters {
  outerGearTeeth: number;  // Range: 5-50
  innerGearTeeth: number;  // Range: 5-50
  holeDistance: number;    // Range: 0.1-0.9 (relative to inner radius)
  rotationSpeed: number;   // Range: 0.1-5.0
  trailColor: string;      // HEX color
  trailWidth: number;      // Range: 1-10
}

export interface TrailPoint {
  x: number;
  y: number;
  color: string;
}

export interface SpirographState {
  isPlaying: boolean;
  showGears: boolean;
  isDark: boolean;
}

export interface Gear3DParameters {
  module: number;
  teeth: number;
  pressureAngleDeg: number;
  thickness: number;
  color: string;
}

export interface GearPairParameters {
  driver: Gear3DParameters;
  driven: Gear3DParameters;
}
