import { houseImages } from './rendering/houseView';
import resources from '../../art/incoming/outils/resources/manifest.json';
import { erablesPickups } from '../content/erables-pickups';
import { pickupIcon } from './systems/pickups';
import { erablesResidents } from '../content/erables-residents';
import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MovementScene } from './scenes/MovementScene';
import { movementTestWorld } from '../content/maps/movement-test';
import { erablesWorld } from '../content/maps/erables';
import { chestImage, extensionImages, villageWorld } from '../content/maps/erables-village';
import { drawErables, erablesImages } from './rendering/erablesView';
import { drawVillage } from './rendering/villageView';

export function createGame(
  parent: HTMLElement,
  onReady: () => void,
  onError: (message: string) => void,
): () => void {
  const map = new URLSearchParams(location.search).get('map');
  const technical = map === movementTestWorld.id;
  const calibration = map === 'calibration';
  const world = technical ? movementTestWorld : calibration ? erablesWorld : villageWorld;
  const residents = world === villageWorld ? erablesResidents : [];
  const images = technical ? [] : calibration ? erablesImages : [...erablesImages, ...extensionImages, chestImage];
  const pickups = world === villageWorld ? erablesPickups : [];
  const textures: [string, string][] = images.map(([key, path]) => [key, 'assets/erables/' + path]);
  if (world === villageWorld) for (const [id, path] of houseImages) textures.push([id, path]);
  if (world === villageWorld) for (const asset of resources.assets) {
    textures.push([asset.id, 'assets/outils/resources/' + asset.path]);
  }
  for (const id of new Set(pickups.map(pickupIcon))) textures.push(['pick.' + id, 'assets/inventory/icons/' + id + '.png']);
  const draw = technical ? undefined : calibration ? drawErables : drawVillage;
  parent.dataset.map = world.id;
  if (technical) document.querySelector('.status-panel .caption')!.textContent = 'Terrain temporaire · phase 1A';
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent,
    backgroundColor: '#20352d',
    banner: false,
    // Les formes temporaires utilisent les triangles classiques : le SDF activé
    // par défaut en Phaser 4.3 coûte trop cher au rendu WebGL logiciel de la CI.
    render: { sdfShapes: false },
    audio: { noAudio: true },
    input: { mouse: false, touch: false, keyboard: false },
    // Valeur technique provisoire : aucun format de sprite, tuile ou zoom n'est fixé.
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: parent.clientWidth,
      height: parent.clientHeight,
    },
    scene: [
      new BootScene(onError, textures, residents),
      new MovementScene(parent, onReady, world, residents, pickups, draw),
    ],
    callbacks: {
      postBoot: (instance) => {
        instance.canvas.setAttribute('aria-hidden', 'true');
        parent.dataset.renderer = instance.renderer.type === Phaser.WEBGL ? 'webgl' : 'other';
      },
    },
  });

  const observer = new ResizeObserver(() => {
    if (game.isBooted) {
      game.scale.resize(parent.clientWidth, parent.clientHeight);
    }
  });
  observer.observe(parent);

  return () => {
    observer.disconnect();
    game.destroy(true);
    // La destruction Phaser se termine à la prochaine frame, même après une pause.
    if (!game.loop.running) {
      game.loop.wake();
    }
  };
}
