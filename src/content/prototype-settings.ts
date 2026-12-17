/** Réglages techniques provisoires, sans valeur de dimension artistique définitive. */
export const settings = {
  movement: { speed: 185, stepSeconds: 1 / 60, maxSteps: 6, interruptionMs: 250, facingBias: 0.18 },
  footprint: { halfWidth: 12, halfHeight: 8 },
  navigation: { cellSize: 32, fallbackRadius: 72 },
  camera: { zoom: 1, lerp: 0.12, deadzoneWidth: 44, deadzoneHeight: 30 },
  joystick: { size: 132, left: 22, bottom: 22, deadzone: 0.16, sensitivity: 1, opacity: 0.68, hysteresis: 0.12 },
  tap: { tolerance: 14, maxDurationMs: 450 },
  milo: { scale: 1, walkFps: 10, idleFps: 2 },
} as const;
