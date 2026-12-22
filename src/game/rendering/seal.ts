import type Phaser from 'phaser';

export function makeSeal(scene: Phaser.Scene, key: string) {
  const texture = scene.textures.createCanvas(key, 320, 320)!;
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
