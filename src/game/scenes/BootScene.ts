import poses from '../../../art/incoming/phase4d/manifest.json';
import { foodIds } from '../../content/food';
import kit from '../../../art/incoming/outils/animations/manifest.json';
import { toolIds } from '../../content/harvest';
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
    if (this.residents.length) for (const id of toolIds) {
      this.load.spritesheet('milo.base.' + id, assetUrl('assets/outils/animations/' + kit.animations[id].file,
        import.meta.env.BASE_URL), { frameWidth: kit.cellWidth, frameHeight: kit.cellHeight });
    }
    if (this.residents.length) {
      for (const [name, sheet] of Object.entries(poses.animations)) {
        this.load.spritesheet('milo.base.' + name, assetUrl('assets/phase4d/' + sheet.file, import.meta.env.BASE_URL),
          { frameWidth: poses.cellWidth, frameHeight: poses.cellHeight });
      }
      const gate = poses.gardenGate;
      this.load.spritesheet('garden.gate', assetUrl('assets/phase4d/' + gate.file, import.meta.env.BASE_URL),
        { frameWidth: gate.cellWidth, frameHeight: gate.cellHeight });
      for (const id of foodIds) this.load.image('meal.' + id, assetUrl('assets/inventory/icons/' + id + '.png', import.meta.env.BASE_URL));
    }
    loadResidents(this, this.residents);
    this.load.json('asset-manifest', assetUrl('assets/manifest.json', import.meta.env.BASE_URL));
    this.load.spritesheet('milo.base', assetUrl('assets/characters/milo/milo-spritesheet.png', import.meta.env.BASE_URL), { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet('milo.idle', assetUrl('assets/characters/milo/milo-idle-original.png', import.meta.env.BASE_URL), { frameWidth: 80, frameHeight: 80 });
  }

  create(): void {
    if (this.residents.length && toolIds.some(id => !this.textures.exists('milo.base.' + id))) return;
    if (!this.residents.every(r => this.textures.exists('npc.' + r.id))) return;
    if (!this.images.every(([key]) => this.textures.exists(key))) return;
    if (this.cache.json.exists('asset-manifest') && this.textures.exists('milo.base') && this.textures.exists('milo.idle')) {
      this.scene.start('movement');
    }
  }
}
