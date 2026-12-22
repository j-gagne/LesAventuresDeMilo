import Phaser from 'phaser';
import { tileSize as t } from '../../content/maps/erables';
import {
  arches, bridges, chambers, crystals, plaza, ruinFalls, ruinFrame, ruinObjects, ruinWorld, stairs,
} from '../../content/maps/ruins';
import type { Point } from '../../domain/geometry';
import { drawFalls } from './falls';
import { cullScenery } from './scenery';
import { drawGround, drawScenery } from './villageView';

// Un seul dessin partagé par le dallage central et les deux seuils.
function makeSeal(scene: Phaser.Scene) {
  const texture = scene.textures.createCanvas('ruins.seal', 320, 320)!;
  const ctx = texture.getContext();
  ctx.translate(160,160);
  ctx.scale(1,0.78);
  ctx.strokeStyle = '#adffff';
  ctx.shadowColor = '#00dfff';
  ctx.shadowBlur = 9;
  ctx.lineWidth = 4;
  for (const radius of [92,138,150]) {
    ctx.beginPath();
    ctx.arc(0,0,radius,0,Math.PI*2);
    ctx.stroke();
  }
  for (let i=0; i<12; i++) {
    ctx.strokeRect(-6,109,12,12);
    ctx.rotate(Math.PI/6);
  }
  const half = [[0,-72],[18,-37],[34,-44],[28,-9],[51,-22],[54,-10],[76,-14],
    [65,7],[73,11],[41,34],[45,47],[5,42],[3,74]] as const;
  ctx.beginPath();
  for (const [x,y] of half) ctx.lineTo(x,y);
  for (const [x,y] of [...half].reverse()) ctx.lineTo(-x,y);
  ctx.closePath();
  ctx.fillStyle = '#22dfff99';
  ctx.fill();
  ctx.stroke();
  texture.refresh();
}

export function drawRuins(scene: Phaser.Scene, player: () => Point) {
  drawGround(scene,'ruins.tiles',ruinWorld.width/t,ruinWorld.height/t,ruinFrame,'ruins.paving');
  drawScenery(scene,ruinObjects);
  drawFalls(scene,ruinFalls);
  makeSeal(scene);
  const images: Phaser.GameObjects.Image[] = [];
  function image({x,y}: Point, key: string, anchor: number, depth: number, frame?: number) {
    const sprite = scene.add.image(x,y,key,frame);
    sprite.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    images.push(sprite);
    return sprite.setOrigin(0.5,anchor/sprite.height).setDepth(depth);
  }
  for (const p of bridges) {
    image(p,'ruins.bridge',72,2);
    image(p,'ruins.bridge',72,p.y+52).setCrop(0,120,288,36);
  }
  for (const p of arches) {
    image(p,p.key,480,p.y).setCrop(0,336,384,176);
    image(p,p.key,480,9000).setCrop(0,0,384,336);
  }
  for (const p of stairs) {
    image(p,'ruins.stairs',480,2);
    for (const x of [0,280]) image(p,'ruins.stairs',480,p.y).setCrop(x,0,104,512);
  }
  const lights = crystals.map(([x,y,frame]) => {
    const p = {x:x*t,y:y*t};
    image(p,'ruins.crystals',176,p.y,frame);
    return image(p,'ruins.light',176,p.y+0.5,frame).setBlendMode(Phaser.BlendModes.ADD);
  });
  lights.push(image(plaza,'ruins.seal',160,2));
  const doors = chambers.map(({entrance,center}) => {
    image({x:center.x,y:center.y-6*t},'ruins.tunnel',480,center.y-6*t);
    image(entrance,'ruins.seal',160,2).setScale(0.29);
    return image(entrance,'ruins.wall',60,entrance.y);
  });
  cullScenery(scene.cameras.main,images);
  // Le seuil reste navigable dans les deux sens, y compris après une reprise dans la salle.
  const refresh = () => {
    const {x,y} = player();
    for (const door of doors) {
      door.alpha = Phaser.Math.Clamp((Math.hypot(x-door.x,y-door.y)-80)/64,0,1);
    }
    const glow = 0.76 + 0.23*Math.sin(scene.time.now/640);
    for (const light of lights) if (light.visible) light.alpha = glow;
  };
  refresh();
  scene.time.addEvent({delay:80,loop:true,callback:refresh});
}
