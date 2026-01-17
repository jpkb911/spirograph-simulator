export interface GearParameters {
  outerGearTeeth: number;  // Range: 5-150
  innerGearTeeth: number;  // Range: 5-100
  holeDistance: number;    // Range: 0.1-0.9 (relative to inner radius)
  rotationSpeed: number;   // Range: 0.1-5.0
  trailColor: string;      // HEX color
  trailWidth: number;      // Range: 1-10
  module: number;          // Range: 1-10 (Scaling factor)
  pressureAngle: number;   // Range: 14.5-25 (Degrees)
  showTooth: boolean;      // Toggle precise tooth rendering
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

