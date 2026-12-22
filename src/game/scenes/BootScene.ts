import prints from '../../ui/prints.svg?no-inline';
import symbol from '../../ui/symbol.svg?no-inline';
import poses from '../../../art/incoming/phase4d/manifest.json';
import { foodIds } from '../../content/food';
import kit from '../../../art/incoming/outils/animations/manifest.json';
import { toolIds } from '../../content/harvest';
import { resumeZone } from '../../domain/zonePosition';
import { localSave, readZone } from '../../services/saveRepository';
import { loadZone, region, releaseZone, village, type Zone } from '../zones';
import Phaser from 'phaser';
import { assetUrl } from '../../platform/assetUrl';

export class BootScene extends Phaser.Scene {
  constructor(
    private readonly onError: (message: string) => void,
    private readonly initial: Zone,
  ) {
    super({ key: 'boot' });
  }

  preload(): void {
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      this.onError('Le chargement a échoué. Essaie de recharger la page.');
    });
    if (this.initial === village) for (const id of toolIds) {
      this.load.spritesheet('milo.base.' + id, assetUrl('assets/outils/animations/' + kit.animations[id].file,
        import.meta.env.BASE_URL), { frameWidth: kit.cellWidth, frameHeight: kit.cellHeight });
    }
    if (this.initial === village) {
      for (const [name, sheet] of Object.entries(poses.animations)) {
        this.load.spritesheet('milo.base.' + name, assetUrl('assets/phase4d/' + sheet.file, import.meta.env.BASE_URL),
          { frameWidth: poses.cellWidth, frameHeight: poses.cellHeight });
      }
      const gate = poses.gardenGate;
      this.load.spritesheet('garden.gate', assetUrl('assets/phase4d/' + gate.file, import.meta.env.BASE_URL),
        { frameWidth: gate.cellWidth, frameHeight: gate.cellHeight });
      for (const id of foodIds) this.load.image('meal.' + id, assetUrl('assets/inventory/icons/' + id + '.png', import.meta.env.BASE_URL));
    }
    if (this.initial===village) {
      this.load.svg('quest.prints',prints);
      this.load.svg('quest.stone',symbol);
    }
    if (this.initial===village) this.load.image('quest.paper',assetUrl('assets/inventory/icons/treasure-map.png',import.meta.env.BASE_URL));
    this.load.json('asset-manifest', assetUrl('assets/manifest.json', import.meta.env.BASE_URL));
    this.load.spritesheet('milo.base', assetUrl('assets/characters/milo/milo-spritesheet.png', import.meta.env.BASE_URL), { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet('milo.idle', assetUrl('assets/characters/milo/milo-idle-original.png', import.meta.env.BASE_URL), { frameWidth: 80, frameHeight: 80 });
  }

  create(): void {
    if (this.load.totalFailed) return;
    this.events.once(Phaser.Scenes.Events.CREATE, () => {
      void this.startZone().catch(() => this.onError('Impossible de charger le terrain. Recharge la page.'));
    });
  }

  private async startZone() {
    const debug = new URLSearchParams(location.search).get('debug') === '1';
    const saved = this.initial === village ? await readZone().catch(() => undefined) : undefined;
    const save = saved && !debug ? await localSave.load().catch(() => undefined) : undefined;
    const position = saved ? resumeZone(saved, debug, save) : undefined;
    let zone = position ? region.get(position.zone)! : this.initial;
    if (!this.scene.isActive()) return;
    try {
      await loadZone(this, zone);
    } catch (error) {
      if (!position || zone === village) throw error;
      // Le kit technique peut être indisponible. Toujours permettre de regagner le village.
      releaseZone(this, zone, village);
      zone = village;
      await loadZone(this, zone);
      this.scene.start('movement', { zone, position: resumeZone(position, false) });
      return;
    }
    this.scene.start('movement', { zone, position });
  }
}
