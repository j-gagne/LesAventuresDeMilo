import Phaser from 'phaser';
import { assetUrl } from '../../platform/assetUrl';

export class BootScene extends Phaser.Scene {
  constructor(
    private readonly onReady: () => void,
    private readonly onError: (message: string) => void,
  ) {
    super({ key: 'boot' });
  }

  preload(): void {
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      this.onError('Le chargement a échoué. Essaie de recharger la page.');
    });
    this.load.json('asset-manifest', assetUrl('assets/manifest.json', import.meta.env.BASE_URL));
  }

  create(): void {
    if (this.cache.json.exists('asset-manifest')) {
      // Le signal de disponibilité suit une vraie frame de rendu, pas la création du DOM.
      this.game.events.once(Phaser.Core.Events.POST_RENDER, this.onReady);
    }
  }
}
