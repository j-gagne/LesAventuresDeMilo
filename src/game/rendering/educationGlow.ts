import type Phaser from 'phaser';
import type { Point } from '../../domain/geometry';

export function educationGlow(scene: Phaser.Scene, { x, y }: Point, height: number) {
  const light = scene.add.graphics().setPosition(x, y - height).setDepth(y + 4).setVisible(false);
  for (const [dx, dy, r] of [[-15, 2, 5], [3, -10, 8], [17, 0, 4]] as const) {
    light.fillStyle(0xffdf57, 0.38).fillCircle(dx, dy, r + 2);
    light.fillStyle(0xfff5a9).fillRect(dx - 2, dy - r, 4, 2 * r).fillRect(dx - r, dy - 2, 2 * r, 4);
    light.fillStyle(0xffffff).fillRect(dx - 2, dy - 2, 4, 4);
  }
  const pulse = scene.tweens.add({ targets: light, alpha: 0.55, y: y - height - 5, duration: 900, yoyo: true, repeat: -1 });
  const camera = scene.cameras.main;
  const update = () => {
    const view = camera.worldView;
    const onScreen = light.visible && x >= view.left - 24 && x <= view.right + 24 &&
      light.y >= view.top - 24 && light.y <= view.bottom + 24;
    if (onScreen === pulse.paused) { if (onScreen) pulse.resume(); else pulse.pause(); }
  };
  scene.events.on('postupdate', update);
  scene.events.once('shutdown', () => scene.events.off('postupdate', update));
  return light;
}
