import Phaser from 'phaser';
import { meadowFrame, meadowObjects, meadowWorld, mill } from '../../content/maps/meadow';
import { tileSize } from '../../content/maps/erables';
import { drawGround, drawScenery } from './villageView';

// Une seule variante partagée entre les pommiers pendant la repousse.
function greenApples(scene: Phaser.Scene) {
  const source = scene.textures.get('ext.apple-tree.ripe').getSourceImage() as HTMLImageElement;
  const canvas = scene.textures.createCanvas('meadow.green-apples', source.width, source.height)!;
  const ctx = canvas.context;
  ctx.drawImage(source,0,0);
  const pixels = ctx.getImageData(0,0,source.width,source.height);
  for (let i=0; i<pixels.data.length; i+=4) {
    const r = pixels.data[i]!, g = pixels.data[i+1]!, b = pixels.data[i+2]!;
    if (r > g*2 && b > g*0.55 && r > 65) {
      pixels.data[i] = r*0.7;
      pixels.data[i+1] = r*0.85;
    }
  }
  ctx.putImageData(pixels,0,0);
  canvas.refresh();
  canvas.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

export function drawMeadow(scene: Phaser.Scene) {
  greenApples(scene);
  drawGround(scene,'meadow.tiles',meadowWorld.width/tileSize,meadowWorld.height/tileSize,meadowFrame);
  drawScenery(scene,meadowObjects);
  // Axe sur la façade en (256,205), centre peint du moyeu en (256,252).
  const rotor = scene.add.image(mill.x,mill.y-480+205,'meadow.rotor')
    .setOrigin(256/512,252/512).setDepth(mill.y+1);
  rotor.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  const camera = scene.cameras.main;
  const spin = (_time: number, delta: number) => {
    const {left,right,top,bottom} = camera.worldView;
    rotor.visible = rotor.x+300>left && rotor.x-300<right && rotor.y+300>top && rotor.y-300<bottom;
    if (rotor.visible) rotor.angle += Math.min(delta,100)*0.024;
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, spin);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, spin));
}
