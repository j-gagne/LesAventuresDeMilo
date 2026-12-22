import Phaser from 'phaser';

// Décors statiques uniquement. Le suivi a déjà appliqué les bornes et le zoom.
export function cullScenery(camera: Phaser.Cameras.Scene2D.Camera, images: Phaser.GameObjects.Image[]) {
  let lastX = NaN, lastY = NaN, lastWidth = 0, lastHeight = 0;
  camera.on(Phaser.Cameras.Scene2D.Events.FOLLOW_UPDATE, () => {
    const { left, top, right, bottom, width, height } = camera.worldView;
    if (left === lastX && top === lastY && width === lastWidth && height === lastHeight) return;
    lastX = left;
    lastY = top;
    lastWidth = width;
    lastHeight = height;
    for (const image of images) {
      const x = image.x - image.displayOriginX * image.scaleX, y = image.y - image.displayOriginY * image.scaleY;
      image.visible = x < right && x + image.displayWidth > left && y < bottom && y + image.displayHeight > top;
    }
  });
}
