import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MovementScene } from './scenes/MovementScene';

export function createGame(
  parent: HTMLElement,
  onReady: () => void,
  onError: (message: string) => void,
): () => void {
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent,
    backgroundColor: '#20352d',
    banner: false,
    audio: { noAudio: true },
    input: { mouse: false, touch: false, keyboard: false },
    // Valeur technique provisoire : aucun format de sprite, tuile ou zoom n'est fixé.
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: parent.clientWidth,
      height: parent.clientHeight,
    },
    scene: [new BootScene(onError), new MovementScene(parent, onReady)],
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
