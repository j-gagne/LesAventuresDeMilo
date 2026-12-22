import { MapQuest } from '../systems/mapQuest';
import { zoneNames } from '../../domain/passages';
import { VillageUI } from '../../ui/village';
import { character } from '../../ui/villageArt';
import { itinerary, localPlaces, places, type Destination } from '../../domain/destinations';
import { localMap, villageMap } from '../rendering/mapView';
import { Adventure } from '../../ui/adventure';
import { Crafting } from '../../ui/crafting';
import { Shop } from '../../ui/shop';
import { Home } from '../systems/house';
import { cottage } from '../../content/house';
import { Pickups } from '../systems/pickups';
import { ZoneTravel } from '../systems/zoneTravel';
import { releaseZone, type Arrival, type Zone } from '../zones';
import { localSave, snapshot } from '../../services/saveRepository';
import { Residents } from '../systems/residents';
import Phaser from 'phaser';
import { settings } from '../../content/prototype-settings';
import { Movement } from '../../domain/movement';
import { Navigation } from '../../domain/navigation';
import type { Point, World } from '../../domain/geometry';
import { Controls } from '../systems/controls';
import { advanceGate } from '../rendering/villageView';
import { PlayerView } from '../rendering/playerView';
import { Diagnostics } from '../../ui/diagnostics';
import { PerformanceMeter } from '../../platform/performance';

export class MovementScene extends Phaser.Scene {
  private quest?:MapQuest;
  private zone?: Zone;
  private zoneTravel?: ZoneTravel;
  private movement!: Movement;
  private readonly meter = new PerformanceMeter();
  private home?: Home;
  private get motion() { return this.home?.motion ?? this.movement; }
  private pickups?: Pickups;
  private residents?: Residents;
  private mapRoute: Movement['route'] = null;
  private trip: Destination | undefined;
  private navigation!: Navigation;
  private controls!: Controls;
  private gate?: Phaser.GameObjects.Image;
  private player!: PlayerView;
  private diagnostics!: Diagnostics;
  private debugGraphics!: Phaser.GameObjects.Graphics;
  private marker!: Phaser.GameObjects.Graphics;
  private markerTime = 0;
  private lastFrame = 0;
  private telemetryTime = 0;

  constructor(private readonly parent: HTMLElement, private readonly onReady: () => void) {
    super({ key: 'movement' });
  }

  create(arrival: Arrival): void {
    const { zone, position } = arrival;
    const { world, people, drops, draw } = zone;
    // restart a détruit la liste d'affichage et les tweens de la zone précédente.
    if (this.zone) releaseZone(this, this.zone, zone);
    this.zone = zone;
    this.movement = new Movement(world, settings.footprint, settings.movement);
    if (position) {
      this.movement.position = position.point;
      this.movement.stop();
      this.movement.facing = position.facing;
    }
    this.navigation = new Navigation(world, settings.footprint, settings.navigation.cellSize);
    if (draw) draw(this, () => this.movement.position);
    else this.drawTerrain(world);
    const gate = this.children.getByName('garden-gate');
    if (gate instanceof Phaser.GameObjects.Image) this.gate = gate;
    this.player = new PlayerView(this);
    this.player.update(this.movement.position, this.movement.facing, false);
    this.marker = this.add.graphics().setDepth(9998);
    this.debugGraphics = this.add.graphics().setDepth(9999);
    const camera = this.cameras.main;
    camera.setBounds(0, 0, world.width, world.height).setZoom(settings.camera.zoom);
    // setDeadzone après startFollow recentre sans appliquer les bornes dans Phaser.
    // Activer le suivi en dernier garantit un scroll initial déjà borné.
    camera.setDeadzone(settings.camera.deadzoneWidth, settings.camera.deadzoneHeight);
    camera.startFollow(this.player.sprite, false, settings.camera.lerp, settings.camera.lerp);
    this.diagnostics = new Diagnostics(this.meter);
    this.controls = new Controls(this.parent, document.querySelector<HTMLElement>('#joystick')!, {
      manual: (vector, takeControl) => {
        if (this.home?.editing) return;
        this.motion.setManual(vector, takeControl);
        if (takeControl) this.player.rise();
        if (takeControl) { this.trip = undefined; this.home?.cancel(); this.residents?.cancel(); this.pickups?.cancel(); this.marker.clear(); }
      },
      cancel: () => { this.trip = undefined; this.residents?.cancel(); this.pickups?.cancel(); this.home?.cancel(); this.motion.stop(); this.marker.clear(); this.lastFrame = 0; },
      drag: (start, point, drop) => { if (this.home?.editing) this.home.drag(start, point, drop); },
      cancelDrag: () => this.home?.cancelDrag(),
      destination: (point) => this.navigate(point),
      toWorld: (client) => {
        const bounds = this.parent.getBoundingClientRect();
        return camera.getWorldPoint((client.x - bounds.left) * this.scale.width / bounds.width, (client.y - bounds.top) * this.scale.height / bounds.height);
      },
    });
    const adventure = new Adventure(localSave, open => this.controls.setChallenge(open));
    const ui = drops.length || zone.resources ? new VillageUI(open => this.controls.setVillage(open), save => this.pickups?.apply(save), save => {
      const player = this.movement.position;
      const residents = people.map(({ id }) => ({ ...character(id), id, resident: id, ...this.residents!.positionOf(id)! }));
      const sites = zone.resources ? localPlaces(zone.destinations!,zone.resources,this.navigation)
        : [...residents,...places(save,player,this.navigation)];
      const objective=this.quest?.destination();
      if (objective && /^(map|tracks)\./.test(objective.id)) sites.unshift(objective);
      return { ...(objective ? {objectiveId:objective.id}:{}), width: world.width, height: world.height, player, zoneName:zoneNames[world.id]!,
        terrain: zone.resources ? localMap(this,world.width,world.height) : villageMap(this,save),
        places: [...(this.zoneTravel?.exits ?? []), ...sites], inside: !!this.home?.inside,
        route: d => itinerary(this.navigation, player, d), travel: d => this.travel(d) };
    }, () => !this.player.usingTool && !this.player.eating && !this.home?.editing, async () => {
      const point = ({ x, y }: Point) => ({ x, y });
      return snapshot({ outside: point(this.movement.position), facing: this.motion.facing,
        ...(this.home?.inside ? { inside: point(this.motion.position) } : {}) }, await this.pickups!.captureTime());
    }, !!zone.resources, world.id) : undefined;
    const village = drops.length ? ui : undefined;
    if (people.length) {
      this.residents = new Residents(this, world, people, open => this.controls.setDialogue(open),
        id => this.pickups!.gift(id), adventure, save => this.pickups?.apply(save), id => village?.gift(id));
    }
    if (drops.length || zone.resources) {
      this.pickups = new Pickups(this, world, drops, localSave, this.player, this.movement, () => this.motion, save => {
        this.home?.sync(save);
        this.residents?.sync(save);
        ui?.sync(save);
        this.zoneTravel?.sync(save);
        this.quest?.sync(save);
      }, open => {
        this.controls.setBag(open);
        if (open) this.scene.pause();
        else this.scene.resume();
      }, adventure, position => {
        this.movement.position = position.outside;
        this.movement.stop();
        if (position.inside) this.home!.enter(position.inside);
        this.motion.facing = position.facing;
      }, zone.resources);
    }
    const hud = document.querySelector<HTMLElement>('#village-hud')!;
    if (zone.resources) hud.classList.add('exploring');
    const crafting = village && new Crafting(localSave, save => this.pickups?.apply(save), adventure);
    const shop = village && new Shop(localSave, save => this.pickups?.apply(save));
    if (village) {
      this.home = new Home(this, this.movement, this.player, this.diagnostics.enabled,
        () => { if (!this.controls.suspended) this.navigate(cottage); },
        open => this.controls.setDialogue(open), save => this.pickups?.apply(save));
    }
    if (zone.debugExit && (this.diagnostics.enabled || ui)) {
      this.zoneTravel = new ZoneTravel(this, arrival, this.movement, this.controls,
        () => !this.home?.inside && !this.player.usingTool && !this.player.eating && (this.pickups?.canLeave ?? true),
        async () => this.pickups?.captureTime(), point => {
          this.controls.reset();
          const route = this.navigation.findPath(this.movement.position, point, 0);
          this.mapRoute = route;
          this.movement.follow(route);
        },this.diagnostics.enabled);
    }
    if (ui) this.quest=new MapQuest(this,this.navigation,adventure,()=>this.zoneTravel?.exits ?? [],
      id=>this.residents?.positionOf(id),s=>this.pickups?.apply(s),()=>ui.puzzle(),id=>ui.observe(id));
    const cleanup = (): void => {
      delete this.quest;
      this.events.off(Phaser.Scenes.Events.SHUTDOWN, cleanup);
      this.events.off(Phaser.Scenes.Events.DESTROY, cleanup);
      this.zoneTravel?.destroy();
      delete this.zoneTravel;
      hud.classList.remove('exploring');
      hud.hidden = true;
      ui?.destroy();
      adventure.destroy();
      crafting?.destroy();
      shop?.destroy();
      this.home?.destroy();
      this.pickups?.destroy();
      this.residents?.destroy();
      this.controls.destroy();
      this.diagnostics.destroy();
      delete this.pickups;
      delete this.home;
      delete this.residents;
      delete this.gate;
      this.trip = undefined;
      this.mapRoute = null;
      this.lastFrame = this.markerTime = this.telemetryTime = 0;
      this.meter.reset();
      for (const key of ['destination', 'destinationX', 'destinationY', 'residentPosition']) delete this.parent.dataset[key];
    };
    // La destruction du jeu (HMR) émet DESTROY sans nécessairement émettre SHUTDOWN.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);
    this.game.events.once(Phaser.Core.Events.POST_RENDER, this.onReady);
  }

  private travel(target: Destination) {
    if (this.home?.inside) {
      if (target.id !== 'home' && this.home.walkOutside()) this.trip = target;
      return;
    }
    const point = target.resident ? this.residents?.positionOf(target.resident) : undefined;
    const route = itinerary(this.navigation, this.movement.position, { ...target, ...point });
    this.parent.dataset.destination = route.status;
    if (route.status === 'unreachable') {
      document.querySelector('#destination-feedback')!.textContent = 'Chemin inaccessible.';
      return;
    }
    if (target.resident) this.residents?.follow(target.resident);
    if (target.id === 'home') this.home?.approach(cottage);
    this.mapRoute = route;
    this.movement.follow(route);
  }

  private navigate(point: Point): void {
    this.trip = undefined;
    if (this.player.usingTool) return;
    this.pickups?.cancel();
    if (this.home?.inside) { this.home.tap(point); return; }
    this.home?.cancel();
    this.residents?.cancel();
    const exit=this.quest?.tap(point) ?? this.zoneTravel?.tap(point);
    if (exit) { this.travel(exit); return; }
    const selection = this.home?.approach(point) ?? this.residents?.select(point, this.movement.position) ?? this.pickups?.select(point);
    if (selection === 'talk') return;
    if (selection) point = selection;
    const start = performance.now();
    const route = this.navigation.findPath(this.movement.position, point, settings.navigation.fallbackRadius);
    this.meter.navigation(performance.now() - start);
    this.movement.follow(route);
    this.parent.dataset.destination = route.status;
    this.parent.dataset.destinationX = point.x.toFixed(3);
    this.parent.dataset.destinationY = point.y.toFixed(3);
    this.markerTime = performance.now();
    this.marker.clear();
    if (route.status === 'unreachable') {
      this.marker.lineStyle(3, 0xffdfa3).strokeCircle(point.x, point.y, 15);
      this.marker.lineBetween(point.x - 7, point.y - 7, point.x + 7, point.y + 7);
      this.marker.lineBetween(point.x + 7, point.y - 7, point.x - 7, point.y + 7);
      document.querySelector('#destination-feedback')!.textContent = 'Essaie un autre endroit.';
    } else {
      const target = route.path.at(-1)!;
      this.marker.lineStyle(3, 0xfff4bd).strokeCircle(target.x, target.y, 11);
      this.marker.fillStyle(0xfff4bd).fillCircle(target.x, target.y, 3);
      document.querySelector('#destination-feedback')!.textContent = route.status === 'adjusted' ? 'Je peux aller ici.' : '';
    }
  }

  override update(): void {
    const now = performance.now();
    const milliseconds = this.lastFrame ? now - this.lastFrame : 0;
    this.lastFrame = now;
    if (!this.controls.suspended) {
      if (this.diagnostics.enabled) this.meter.frame(milliseconds);
      this.motion.speedFactor = this.pickups?.speed ?? 1;
      if (milliseconds <= settings.movement.interruptionMs) this.player.advancePose(milliseconds);
      if (milliseconds > settings.movement.interruptionMs) {
        // Une image lente à l'entrée ne doit pas annuler le trajet vers le coffre.
        // Controls réinitialise déjà le mouvement sur blur, pagehide et changement d'orientation.
        // Une image lente saute une étape de simulation, sans effacer le trajet de la carte.
        const mapActive = this.motion.route !== null && this.motion.route === this.mapRoute;
        if (!mapActive && (!this.home?.inside || this.motion.mode !== 'auto')) this.controls.reset();
      } else if (this.home?.inside) {
        if (!this.home.editing) this.pickups?.tickIndoor(milliseconds);
        this.home.update(milliseconds);
        if (!this.home.inside && this.trip) {
          const target = this.trip;
          this.trip = undefined;
          this.travel(target);
        }
      } else {
        if (this.player.usingTool) this.player.advanceTool(milliseconds);
        else {
          const previous=this.movement.position;
          const goal=this.movement.route?.requested;
          this.movement.advance(milliseconds);
          this.zoneTravel?.step(previous,goal);
          if (this.controls.suspended) return;
        }
        this.residents?.update(milliseconds, this.movement.position, this.movement.mode === 'auto');
        this.pickups?.update(this.movement.position, this.movement.mode === 'auto', milliseconds);
        if (this.gate) advanceGate(this.gate, this.movement.position.x, this.movement.position.y, milliseconds);
        this.home?.arrive();
      }
    } else this.lastFrame = 0;
    if (!this.home?.inside) this.player.update(this.movement.renderPosition, this.movement.facing, this.movement.moving);
    this.quest?.update(now,this.movement.position,!this.home?.inside && !this.controls.suspended && !!this.pickups?.canLeave);
    if (this.markerTime && now - this.markerTime > 1600 && this.movement.mode !== 'auto') {
      this.marker.clear();
      document.querySelector('#destination-feedback')!.textContent = '';
      this.markerTime = 0;
    }
    if (this.diagnostics.enabled) this.diagnostics.update(milliseconds, this.cameras.main.zoom, () => {
      const keys = this.textures.getTextureKeys();
      const pixels = keys.reduce((sum, key) => {
        const source = this.textures.get(key).getSourceImage();
        return sum + source.width * source.height;
      }, 0);
      const active = this.children.list.filter(object => object.active).length;
      const camera = this.cameras.main;
      const visible = camera.cull(this.children.list.filter(object => object.willRender(camera))).length;
      return [
        'Zone : ' + this.motion.world.id + ' · transition : ' + (this.zoneTravel?.duration ?? 0).toFixed() + ' ms',
        'Textures : ' + keys.length + ' · RGBA ≈ ' + (pixels * 4 / 1048576).toFixed(1) + ' Mio',
        'Objets actifs : ' + active + ' · visibles : ' + visible,
      ];
    });
    this.drawDiagnostics();
    if (now - this.telemetryTime >= 80) {
      this.telemetryTime = now;
      this.zoneTravel?.checkpoint(now);
      // Observations en lecture seule, sans API de commande ni état global mutable.
      this.parent.dataset.map = this.motion.world.id;
      this.parent.dataset.playerX = this.motion.position.x.toFixed(3);
      this.parent.dataset.playerY = this.motion.position.y.toFixed(3);
      this.parent.dataset.facing = this.motion.facing;
      this.parent.dataset.mode = this.motion.mode;
      this.parent.dataset.suspended = String(this.controls.suspended);
      this.parent.dataset.cameraX = this.cameras.main.scrollX.toFixed(3);
      this.parent.dataset.cameraY = this.cameras.main.scrollY.toFixed(3);
      this.parent.dataset.zoom = String(this.cameras.main.zoom);
      const observed = this.parent.dataset.observeResident;
      if (observed) {
        const point = this.residents?.positionOf(observed);
        if (point) this.parent.dataset.residentPosition = JSON.stringify(point);
        else delete this.parent.dataset.residentPosition;
      }
      this.parent.dataset.pathPoints = String(this.motion.route?.path.length ?? 0);
    }
  }

  private drawDiagnostics(): void {
    this.debugGraphics.clear();
    if (this.home?.inside || !this.diagnostics.visible) return;
    this.debugGraphics.lineStyle(2, 0xff799c, 0.9);
    for (const obstacle of this.movement.world.obstacles) this.debugGraphics.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    this.residents?.debug(this.debugGraphics);
    const { x, y } = this.motion.position;
    this.debugGraphics.lineStyle(2, 0xffed65).strokeRect(x - settings.footprint.halfWidth, y - settings.footprint.halfHeight, settings.footprint.halfWidth * 2, settings.footprint.halfHeight * 2);
    const route = this.motion.route;
    if (route) {
      for (const [points, color, width] of [[route.rawPath, 0x9b95bd, 1], [route.path, 0x5ff5ff, 3]] as const) {
        this.debugGraphics.lineStyle(width, color, 0.9);
        for (let i = 1; i < points.length; i++) this.debugGraphics.lineBetween(points[i - 1]!.x, points[i - 1]!.y, points[i]!.x, points[i]!.y);
        for (const point of points) this.debugGraphics.strokeCircle(point.x, point.y, 3);
      }
    }
  }

  private drawTerrain(map: World): void {
    this.cameras.main.setBackgroundColor('#66846d');
    const terrain = this.add.graphics();
    terrain.fillStyle(0x66846d).fillRect(0, 0, map.width, map.height);
    terrain.fillStyle(0xb8af85).fillRoundedRect(60, 100, map.width - 120, 56, 20);
    terrain.fillRoundedRect(408, 100, 56, map.height - 180, 20);
    terrain.fillRoundedRect(60, 714, map.width - 120, 56, 20);
    terrain.lineStyle(6, 0x344e45).strokeRect(3, 3, map.width - 6, map.height - 6);
    for (const obstacle of map.obstacles) {
      terrain.fillStyle(0x324e4a, 0.35).fillRoundedRect(obstacle.x + 5, obstacle.y + 5, obstacle.width, obstacle.height, 5);
      terrain.fillStyle(0x716b61).fillRoundedRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height, 5);
      terrain.lineStyle(2, 0xb4aa8a).strokeRoundedRect(obstacle.x + 2, obstacle.y + 2, obstacle.width - 4, obstacle.height - 4, 4);
    }
    terrain.lineStyle(2, 0xfff1c9).strokeCircle(map.spawn.x, map.spawn.y, 28);
    this.add.text(map.spawn.x, map.spawn.y + 36, 'Départ', { fontFamily: 'system-ui', fontSize: '16px', color: '#fff7df' }).setOrigin(0.5, 0);
  }
}
