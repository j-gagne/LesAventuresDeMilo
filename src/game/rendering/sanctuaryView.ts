import Phaser from 'phaser';
import { tileSize as t } from '../../content/maps/erables';
import {
  arch, blossoms, circle, gems, lanterns, sanctuaryFalls, sanctuaryFrame, sanctuaryObjects,
  sanctuaryWorld, stones, tree, underTree,
} from '../../content/maps/sanctuary';
import type { Point } from '../../domain/geometry';
import { drawFalls } from './falls';
import { cullScenery } from './scenery';
import { makeSeal } from './seal';
import { drawGround, drawScenery } from './villageView';

function makeHalo(scene: Phaser.Scene) {
  const texture=scene.textures.createCanvas('sanctuary.halo',128,128)!;
  const ctx=texture.context;
  const light=ctx.createRadialGradient(64,64,0,64,64,64);
  light.addColorStop(0,'#fff');
  light.addColorStop(0.38,'#ffffff66');
  light.addColorStop(1,'#ffffff00');
  ctx.fillStyle=light;
  ctx.fillRect(0,0,128,128);
  texture.refresh();
}

export function drawSanctuary(scene:Phaser.Scene, player:()=>Point) {
  drawGround(scene,'sanctuary.tiles',sanctuaryWorld.width/t,sanctuaryWorld.height/t,sanctuaryFrame);
  drawScenery(scene,sanctuaryObjects);
  drawFalls(scene,sanctuaryFalls);
  makeSeal(scene,'sanctuary.seal');
  makeHalo(scene);
  const staticImages: Phaser.GameObjects.Image[]=[];
  const lights: Phaser.GameObjects.Image[]=[];
  function sprite(key:string,x:number,y:number,anchor:number,depth:number,scale=1,frame?:number) {
    const image=scene.add.image(x,y,key,frame);
    image.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    staticImages.push(image);
    return image.setOrigin(0.5,anchor/image.height).setDepth(depth).setScale(scale);
  }
  function halo(x:number,y:number,depth:number,color:number,scale:number) {
    lights.push(sprite('sanctuary.halo',x,y,64,depth,scale).setTint(color).setBlendMode(Phaser.BlendModes.ADD));
  }
  sprite('forest.arch',arch.x,arch.y,480,arch.y).setCrop(0,336,384,176);
  sprite('forest.arch',arch.x,arch.y,480,9000).setCrop(0,0,384,336);
  for (const [x,y,f] of stones) sprite('sanctuary.stones',x*t,y*t,240,y*t,0.57,f);
  for (const [x,y,f] of lanterns) {
    sprite('sanctuary.stones',x*t,y*t,240,y*t,0.5,f);
    halo(x*t,y*t-46,y*t+1,f===13?0x62fff2:0xffac37,1.1);
  }
  for (const [x,y,f] of blossoms) {
    sprite('sanctuary.flora',x*t,y*t,120,3,0.75,f);
    halo(x*t,y*t-43,4,f===15?0xffc534:0x63fbff,0.91);
  }
  for (const [x,y,f] of gems) {
    sprite('ruins.crystals',x*t,y*t,176,y*t,0.86,f);
    lights.push(sprite('ruins.light',x*t,y*t,176,y*t+1,0.86,f).setBlendMode(Phaser.BlendModes.ADD));
  }
  sprite('sanctuary.seal',circle.x,circle.y,160,2,0.79);
  sprite('sanctuary.seal',tree.x,tree.y+66,160,2,0.44);
  const back=sprite('sanctuary.back',tree.x,tree.y,960,tree.y-146);
  const canopy=sprite('sanctuary.tree',tree.x,tree.y,960,tree.y-48);
  const front=sprite('sanctuary.front',tree.x,tree.y,960,tree.y-40);
  const emblem=sprite('sanctuary.seal',tree.x,tree.y-256,160,tree.y-47,0.34);
  emblem.setBlendMode(Phaser.BlendModes.ADD);
  cullScenery(scene.cameras.main,staticImages);

  // Éclaircir les couches qui passent devant Milo, sans filtre plein écran.
  function refresh() {
    if (canopy.visible) {
      const p=player();
      // Les masques du kit sont disjoints. Garder la même opacité évite les découpes visibles.
      const opacity=underTree(p)?0.32:1;
      canopy.alpha=emblem.alpha=back.alpha=front.alpha=opacity;
    }
    const pulse=0.53+0.14*Math.sin(scene.time.now/820);
    for (const light of lights) if (light.visible) light.alpha=pulse;
  }
  refresh();
  scene.time.addEvent({delay:80,loop:true,callback:refresh});
}
