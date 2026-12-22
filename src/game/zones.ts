import { sanctuaryWorld, sanctuaryPlaces, sanctuaryResources, sanctuaryObjects } from '../content/maps/sanctuary';
import { drawSanctuary } from './rendering/sanctuaryView';
import { ruinWorld, ruinObjects, ruinResources, ruinPlaces, arches } from '../content/maps/ruins';
import { drawRuins } from './rendering/ruinsView';
import { meadowObjects, meadowWorld, meadowResources, meadowPlaces } from '../content/maps/meadow';
import { drawMeadow } from './rendering/meadowView';
import { bankWorld, bankPlaces, bankResources, bankObjects, bankFrame } from '../content/maps/banks';
import { drawFalls } from './rendering/falls';
import Phaser from 'phaser';
import resources from '../../art/incoming/outils/resources/manifest.json';
import { erablesPickups } from '../content/erables-pickups';
import { erablesResidents } from '../content/erables-residents';
import { clearingWorld, undergrowth } from '../content/maps/clearing';
import { erablesWorld } from '../content/maps/erables';
import { chestImage, extensionImages, villageWorld } from '../content/maps/erables-village';
import { movementTestWorld } from '../content/maps/movement-test';
import type { Point, World } from '../domain/geometry';
import type { Pickup } from '../domain/inventory';
import type { ResidentDefinition } from '../domain/resident';
import type { ZonePosition } from '../domain/zonePosition';
import { assetUrl } from '../platform/assetUrl';
import { drawClearing } from './rendering/clearingView';
import { drawErables, erablesImages } from './rendering/erablesView';
import { houseImages } from './rendering/houseView';
import { forestAnchors, forestFrame, forestResources, forestWorld, forestObjects, landmarks } from '../content/maps/forest';
import type { Resource } from '../content/harvest';
import { drawScenery, drawGround, drawVillage } from './rendering/villageView';
import { pickupIcon } from './systems/pickups';
import { loadResidents } from './systems/residents';

type ImageAsset = readonly [string, string];
export interface Zone {
  world: World;
  draw?: (scene: Phaser.Scene, player: () => Point) => void;
  people: ResidentDefinition[];
  drops: Pickup[];
  images: ImageAsset[];
  sheets?: readonly { key: string; path: string; cell: number; height?: number }[];
  resources?: Resource[];
  destinations?: Record<string, Point>;
  extraExits?: { label: string; target: string }[];
  debugExit?: { label: string; target: string };
}
export interface Arrival {
  zone: Zone;
  position?: ZonePosition;
  started?: number;
}

const landscape: ImageAsset[] = [...erablesImages, ...extensionImages, chestImage]
  .map(([key, path]) => [key, 'assets/erables/' + path]);
const shared = new Set(['terrain', 'ext.maple.green', 'ext.spruce.adult', 'ext.rocks.mossy']);
const villageImages: ImageAsset[] = [...landscape, ...houseImages];
for (const asset of resources.assets) villageImages.push([asset.id, 'assets/outils/resources/' + asset.path]);
for (const id of new Set(erablesPickups.map(pickupIcon))) villageImages.push(['pick.' + id, 'assets/inventory/icons/' + id + '.png']);

export const village: Zone = {
  world: villageWorld, draw: drawVillage, people: erablesResidents, drops: erablesPickups, images: villageImages,
  extraExits: [
    { label: 'Forêt des Érables', target: forestWorld.id },
    { label: 'Berges de la rivière', target: bankWorld.id },
    { label: 'Prairie sauvage', target: meadowWorld.id },
    { label: 'Ruines oubliées', target: ruinWorld.id },
    { label: 'Sanctuaire secret', target: sanctuaryWorld.id },
  ],
  debugExit: { label: 'Tester le sous-bois', target: clearingWorld.id },
};
const clearing: Zone = {
  world: clearingWorld, draw: drawClearing, people: [], drops: [],
  images: landscape.filter(([key]) => shared.has(key)), sheets: [undergrowth],
  debugExit: { label: 'Retour au village', target: villageWorld.id },
};
const forest: Zone = {
  destinations: Object.fromEntries(Object.entries(landmarks).map(([label, [x, y]]) =>
    [label, { x: x * 32, y: y * 32 }])),
  world: forestWorld, people: [], drops: [], resources: forestResources,
  draw: scene => {
    drawGround(scene, 'forest.tiles', forestWorld.width / 32, forestWorld.height / 32, forestFrame);
    drawScenery(scene, forestObjects);
  },
  images: [
    ...landscape.filter(([key]) => shared.has(key) || key.startsWith('ext.water') ||
      key === 'ext.bridge.wood' || key === 'maple.autumn'),
    ...resources.assets.filter(a => /^(maple|rocks)\./.test(a.id))
      .map(a => [a.id, 'assets/outils/resources/' + a.path] as const),
    ...Object.keys(forestAnchors).map(name => ['forest.' + name, 'assets/forest/' + name + '.png'] as const),
  ],
  sheets: [undergrowth, { key: 'forest.waterfall', path: 'assets/forest/waterfall.png', cell: 192, height: 128 }],
  debugExit: { label: 'Retour au village', target: villageWorld.id },
};
const banks: Zone = {
  world: bankWorld, people: [], drops: [], resources: bankResources, destinations: bankPlaces,
  draw: scene => {
    drawGround(scene, 'banks.tiles', bankWorld.width / 32, bankWorld.height / 32, bankFrame, 'banks.sand');
    drawScenery(scene, bankObjects);
    drawFalls(scene);
  },
  images: [
    ...landscape.filter(([key]) => key.startsWith('ext.') && !forest.images.some(([id]) => id === key) &&
      bankObjects.some(o => o.key === key)),
    ...forest.images.filter(([key]) => !key.startsWith('forest.') || bankObjects.some(o => o.key === key)),
    ...['sand','mill','wheel','pier','post'].map(name => ['banks.' + name, 'assets/banks/' + name + '.png'] as const),
  ],
  sheets: forest.sheets!,
  debugExit: { label: 'Retour au village', target: villageWorld.id },
};
const meadowKeys = new Set([...meadowObjects, ...meadowResources].map(o => o.key));
meadowKeys.add('ext.strawberry.young');
const meadow: Zone = {
  world: meadowWorld, people: [], drops: [], resources: meadowResources,
  destinations: meadowPlaces, draw: drawMeadow,
  images: [
    ...villageImages.filter(([key]) => meadowKeys.has(key) || key === 'terrain' ||
      key.startsWith('ext.water') || ['maple.green.stump','rocks.mossy.cracked','rocks.mossy.depleted'].includes(key)),
    ...forest.images.filter(([key]) => key.startsWith('forest.') && meadowKeys.has(key)),
    ['meadow.mill','assets/meadow/16-moulin-vent.png'],
    ['meadow.rotor','assets/meadow/16-ailes-vent.png'],
    ['meadow.willow1','assets/meadow/15-saule-1.png'],
    ['meadow.willow2','assets/meadow/15-saule-2.png'],
  ],
  sheets: [{ key:'meadow.flowers', path:'assets/meadow/02.png', cell:128 }],
  debugExit: { label:'Retour au village', target:villageWorld.id },
};
const ruinKeys = new Set([...ruinObjects, ...arches].map(o => o.key));
const ruins: Zone = {
  world: ruinWorld, people: [], drops: [], resources: ruinResources,
  destinations: ruinPlaces, draw: drawRuins,
  images: [
    ...forest.images.filter(([key]) => key !== 'ext.bridge.wood' && (!key.startsWith('forest.') || ruinKeys.has(key))),
    ...landscape.filter(([key]) => ruinKeys.has(key) && !forest.images.some(([id]) => key === id)),
    ...['stairs','tunnel','ivy','wall','upright','bridge','paving']
      .map(name => ['ruins.' + name, 'assets/ruins/' + name + '.png'] as const),
  ],
  sheets: [
    ...forest.sheets!,
    { key:'ruins.engravings', path:'assets/ruins/engravings.png', cell:128 },
    ...['crystals','light'].map(name => ({key:'ruins.'+name,path:'assets/ruins/'+name+'.png',cell:256,height:192})),
  ],
  debugExit: { label:'Retour au village', target:villageWorld.id },
};
const sanctuary: Zone = {
  world:sanctuaryWorld, people:[], drops:[], resources:sanctuaryResources,
  destinations:sanctuaryPlaces, draw:drawSanctuary,
  images:[
    ...forest.images.filter(([key]) => !key.startsWith('forest.') || key==='forest.arch' ||
      sanctuaryObjects.some(o=>o.key===key)),
    ['sanctuary.back','assets/sanctuary/01-racines-arriere.png'],
    ['sanctuary.tree','assets/sanctuary/02-tronc-canopee.png'],
    ['sanctuary.front','assets/sanctuary/03-racines-avant.png'],
  ],
  sheets:[
    ...ruins.sheets!.filter(s => ['forest.waterfall','ruins.crystals','ruins.light'].includes(s.key)),
    {key:'sanctuary.flora', path:'assets/sanctuary/26.png', cell:128},
    {key:'sanctuary.stones', path:'assets/sanctuary/27.png', cell:256},
  ],
  debugExit:{label:'Retour au village',target:villageWorld.id},
};
export const region = new Map([village, clearing, forest, banks, meadow, ruins, sanctuary].map(zone => [zone.world.id, zone]));

export function initialZone(map: string | null): Zone {
  if (map === movementTestWorld.id) return { world: movementTestWorld, people: [], drops: [], images: [] };
  if (map === 'calibration') return { world: erablesWorld, draw: drawErables, people: [], drops: [],
    images: landscape.slice(0, erablesImages.length) };
  return village;
}

// Charger uniquement les éléments absents. Garder la zone courante intacte en cas d'échec.
export function loadZone(scene: Phaser.Scene, zone: Zone): Promise<void> {
  const url = (path: string) => assetUrl(path, import.meta.env.BASE_URL);
  for (const [key, file] of zone.images) if (!scene.textures.exists(key)) scene.load.image(key, url(file));
  for (const { key, path, cell, height } of zone.sheets ?? []) {
    if (!scene.textures.exists(key)) scene.load.spritesheet(key, url(path), { frameWidth: cell, frameHeight: height ?? cell });
  }
  if (zone.people.length) loadResidents(scene, zone.people);
  return new Promise((resolve, reject) => {
    scene.load.once(Phaser.Loader.Events.COMPLETE, (_loader: Phaser.Loader.LoaderPlugin, _count: number, failed: number) => {
      if (failed) reject(Error('Chargement de la zone impossible'));
      else resolve();
    });
    scene.load.start();
  });
}

// Après destruction des sprites seulement. Milo et ses poses restent en mémoire.
export function releaseZone(scene: Phaser.Scene, from: Zone, to: Zone) {
  const keep = new Set(to.images.map(([key]) => key));
  for (const sheet of to.sheets ?? []) keep.add(sheet.key);
  const keys = [...from.images.map(([key]) => key), ...(from.sheets ?? []).map(sheet => sheet.key)];
  for (const resident of from.people) {
    const key = 'npc.' + resident.id;
    if (scene.textures.exists(key)) {
      for (const animation of scene.anims.getAnimsFromTexture(key)) scene.anims.get(animation)?.destroy();
    }
    keys.push(key);
  }
  if (from === sanctuary) keys.push('sanctuary.tiles','sanctuary.halo','sanctuary.seal');
  if (from === ruins) keys.push('ruins.tiles','ruins.seal');
  if (from === meadow) keys.push('meadow.tiles','meadow.green-apples');
  if (from === banks) keys.push('banks.tiles');
  if (from === forest) keys.push('forest.tiles');
  if (from === village) keys.push('village.tiles', 'present.vert', 'present.violet',
    ...scene.textures.getTextureKeys().filter(key => key.startsWith('house.')));
  for (const key of new Set(keys)) if (!keep.has(key) && scene.textures.exists(key)) scene.textures.remove(key);
}
