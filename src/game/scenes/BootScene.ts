import { loadResidents } from '../systems/residents';
import type { ResidentDefinition } from '../../domain/resident';
import Phaser from 'phaser';
import { assetUrl } from '../../platform/assetUrl';

export class BootScene extends Phaser.Scene {
  constructor(
    private readonly onError: (message: string) => void,
    private readonly images: readonly (readonly [string, string])[],
    private readonly residents: ResidentDefinition[],
  ) {
    super({ key: 'boot' });
  }

  preload(): void {
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      this.onError('Le chargement a échoué. Essaie de recharger la page.');
    });
    for (const [key, file] of this.images) {
      this.load.image(key, assetUrl(file, import.meta.env.BASE_URL));
    }
    loadResidents(this, this.residents);
    this.load.json('asset-manifest', assetUrl('assets/manifest.json', import.meta.env.BASE_URL));
    this.load.spritesheet('milo.base', assetUrl('assets/characters/milo/milo-spritesheet.png', import.meta.env.BASE_URL), { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet('milo.idle', assetUrl('assets/characters/milo/milo-idle-original.png', import.meta.env.BASE_URL), { frameWidth: 80, frameHeight: 80 });
  }

  create(): void {
    if (!this.residents.every(r => this.textures.exists('npc.' + r.id))) return;
    if (!this.images.every(([key]) => this.textures.exists(key))) return;
    if (this.cache.json.exists('asset-manifest') && this.textures.exists('milo.base') && this.textures.exists('milo.idle')) {
      this.scene.start('movement');
    }
  }
}
