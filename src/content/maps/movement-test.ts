import type { World } from '../../domain/geometry';

/** Terrain d'essai temporaire. Ne représente pas le Village des Érables définitif. */
export const movementTestWorld: World = {
  id: 'movement-test', width: 2400, height: 1600, spawn: { x: 320, y: 320 },
  obstacles: [
    { id: 'detour-wall', x: 520, y: 180, width: 48, height: 360 },
    { id: 'block', x: 200, y: 600, width: 180, height: 100 },
    { id: 'u-left', x: 880, y: 200, width: 40, height: 320 },
    { id: 'u-bottom', x: 880, y: 480, width: 340, height: 40 },
    { id: 'u-right', x: 1180, y: 200, width: 40, height: 320 },
    { id: 'island-top', x: 1480, y: 240, width: 360, height: 40 },
    { id: 'island-left', x: 1480, y: 280, width: 40, height: 300 },
    { id: 'island-right', x: 1800, y: 280, width: 40, height: 300 },
    { id: 'island-bottom', x: 1480, y: 580, width: 360, height: 40 },
    { id: 'passage-upper', x: 640, y: 800, width: 400, height: 80 },
    { id: 'passage-lower', x: 640, y: 944, width: 400, height: 80 },
    { id: 'narrow-upper', x: 1240, y: 820, width: 280, height: 80 },
    { id: 'narrow-lower', x: 1240, y: 912, width: 280, height: 80 },
    { id: 'corner-a', x: 1800, y: 1000, width: 160, height: 160 },
    { id: 'corner-b', x: 1960, y: 1160, width: 160, height: 160 },
  ],
};
