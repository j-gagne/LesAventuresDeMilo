import type { World } from '../../domain/geometry';

export const tileSize = 32;
// Coordonnées de l'aperçu 1024 × 640, prolongé de chaque côté pour la caméra.
export const offset = { x: 448, y: 224 };

const maple = { key: 'maple.autumn', anchorX: 182, anchorY: 357, width: 60, height: 34 };
const cottage = { key: 'cottage.green', anchorX: 145, anchorY: 294, width: 234, height: 96 };

export const landmarks = [
  { id: 'maple-central', ...maple, x: 277, y: 392 },
  { id: 'cottage', ...cottage, x: 759, y: 302 },
  { id: 'maple-west', ...maple, x: -221, y: 320 },
  { id: 'maple-east', ...maple, x: 1260, y: 389 },
  { id: 'maple-southwest', ...maple, x: -98, y: 942 },
  { id: 'maple-southeast', ...maple, x: 1118, y: 970 },
];

export const erablesWorld: World = {
  id: 'erables', width: 1920, height: 1312,
  spawn: { x: offset.x + 545, y: offset.y + 416 },
  obstacles: landmarks.map(({ id, x, y, width, height }) => ({
    id, x: offset.x + x - width / 2, y: offset.y + y - height, width, height,
  })),
};

// Sommets de la grille du manifeste, en coordonnées locales de tuiles.
function dirt(x: number, y: number): number {
  const road = y >= 14 && y <= 17;
  const lane = x >= 22 && x <= 25 && y >= 9 && y < 14;
  const doorstep = (x === 23 || x === 24) && y === 8;
  return Number(road || lane || doorstep);
}

export function terrainFrame(x: number, y: number): number {
  const mask = dirt(x, y) + 2 * dirt(x + 1, y) + 4 * dirt(x + 1, y + 1) + 8 * dirt(x, y + 1);
  // Atlas du kit : terre 0–2, herbe 3–6, transitions 7–20.
  const variant = Math.imul(Math.imul(x, 73856093) ^ Math.imul(y, 19349663), 2654435761) >>> 16;
  if (mask === 0) return 3 + variant % 4;
  if (mask === 15) return variant % 3;
  return 6 + mask;
}

export const decorations = {
  'flowers.white': [[395, 87], [476, 199], [502, 226], [904, 229], [889, 358], [-164, 395], [1190, 568], [96, -86], [642, 758]],
  'flowers.yellow': [[162, 595], [54, 133], [569, 48], [-287, 614], [340, 695], [1142, 122], [1420, 323]],
  'leaves.orange': [[413, 352], [139, 257], [199, 401], [-121, 339], [1300, 395], [161, 720]],
  'leaves.mixed': [[85, 99], [964, 254], [920, 388], [422, 598], [112, 392], [-280, 357], [1211, 372], [993, 766]],
  'stones.small': [[314, 596], [828, 672], [1248, 43], [-102, 131], [406, -106], [52, 785]],
  'stones.large': [[1142, 603], [-306, 384], [525, 736], [914, -104]],
  'grass.tuft.01': [[622, 362], [61, 305], [277, 598], [-310, 594], [798, 671], [482, 752], [1287, 602], [260, -92]],
  'grass.tuft.02': [[345, 393], [575, 230], [899, 577], [198, 632], [-53, 25], [1070, 280], [1234, 69], [67, 775]],
} as const;
