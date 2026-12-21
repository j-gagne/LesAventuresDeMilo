import Phaser from 'phaser';
import { colors, furnishing, houseCatalog, room } from '../../content/house';
import { bounds, pieceKey, supportAt, type Piece } from '../../domain/house';
import { tintTextile } from '../../domain/textile';
import { assetUrl } from '../../platform/assetUrl';

export const originX = 6000;
export const houseImages = houseCatalog.flatMap(a => [a.file, a.colorMask].flatMap(file =>
  file ? [['house.' + a.id + (file === a.colorMask ? '.mask' : ''), 'assets/maison/' + file] as const] : []));
export function picture(id: string): string {
  return assetUrl('assets/maison/' + furnishing.get(id)!.file, import.meta.env.BASE_URL);
}

export class HouseView {
  private readonly background: Phaser.GameObjects.GameObject[] = [];
  private readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly door: Phaser.GameObjects.Image;
  private readonly grid: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene) {
    const add = scene.add;
    this.background.push(add.rectangle(originX + 240, 168, 4096, 2048, 0x382333).setDepth(-10),
      add.rectangle(originX + 240, 168, 510, 356, 0x562e20).setDepth(-9),
      add.rectangle(originX + 240, 168, room.width, room.height, 0xb26835).setDepth(-8));
    const draw = (id: string, x: number, y: number) => {
      const image = this.image(id, x, y).setDepth(-6);
      this.background.push(image);
      return image;
    };
    for (let i = 0; i < 15; i++) for (let j = 0; j < 8; j++) {
      // Les deux variantes sombres forment l'ombre le long des murs.
      const tile = i === 0 || i === 14 || j === 0 ? 5 + (i + j) % 2 : 1 + (i + j * 3 + i * j) % 4;
      draw('floor-' + tile, i * 32 + 16, room.wall + (j + 1) * 32);
    }
    for (let x = 48; x < room.width; x += 96) draw('wall-panel-b', x, 40);
    for (const x of [0, 192, 288, 480]) draw('beam-wide', x, 40);
    for (const x of [-9, 489]) for (let y = 42; y < room.height; y += 84) {
      draw('side-wall', x, y).setDisplaySize(24, 86).setFlipX(x < 0);
    }
    for (let x = 60; x < room.width; x += 120) draw('front-wall', x, 345).setDisplaySize(124, 24).setDepth(400);
    draw('window', room.window, 40);
    draw('threshold', room.door.x, 84);
    this.door = draw('door-closed', room.door.x, 40);
    this.grid = add.graphics().setPosition(originX, 0).setDepth(410);
    this.background.push(this.grid);
  }

  private image(id: string, x: number, y: number, texture = 'house.' + id) {
    const { anchor, width, height } = furnishing.get(id)!;
    const img = this.scene.add.image(originX + x, y, texture);
    img.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    return img.setOrigin(anchor.x / width, anchor.y / height);
  }

  private texture(piece: Piece): string {
    const key = 'house.' + piece.id;
    const textures = this.scene.textures;
    if (!piece.color) return key;
    const variant = key + '.' + piece.color;
    if (textures.exists(variant)) return variant;
    const { width, height } = furnishing.get(piece.id)!;
    const canvas = textures.createCanvas(variant, width, height)!;
    const context = canvas.context;
    const read = (name: string) => {
      context.clearRect(0, 0, width, height);
      context.drawImage(textures.get(name).getSourceImage() as HTMLImageElement, 0, 0);
      return context.getImageData(0, 0, width, height);
    };
    const image = read(key);
    tintTextile(piece.id, image.data, read(key + '.mask').data, width, colors[piece.color]);
    context.putImageData(image, 0, 0);
    canvas.refresh();
    return variant;
  }

  fit(panelWidth: number): void {
    const camera = this.scene.cameras.main;
    const zoom = Math.min((camera.width - panelWidth) / 540, camera.height / 378, 2);
    camera.stopFollow().removeBounds().setZoom(zoom);
    camera.centerOn(originX + room.width / 2 + panelWidth / (2 * zoom), room.height / 2);
  }

  openDoor(open: boolean): void {
    this.door.setTexture(open ? 'house.door-open' : 'house.door-closed');
  }

  render(pieces: Piece[], editing: boolean, preview?: Piece, valid = false, opened?: Piece): void {
    this.objects.splice(0).forEach(o => o.destroy());
    this.grid.clear();
    if (editing) {
      this.grid.lineStyle(1, 0xfff6ce, 0.32);
      for (let x = 0; x <= room.width; x += room.step) this.grid.lineBetween(x, room.wall, x, room.height);
      for (let y = room.wall; y <= room.height; y += room.step) this.grid.lineBetween(0, y, room.width, y);
      this.grid.fillStyle(0x64341b, 0.3).fillRect(192, 80, 96, 80);
    }
    for (const original of pieces) {
      const piece = preview && pieceKey(original) === pieceKey(preview) ? preview : original;
      if (!piece.at) continue;
      const { x, y } = piece.at;
      const type = furnishing.get(piece.id)!.placement;
      const img = opened === piece ? this.image('chest-open', x, y) :
        this.image(piece.id, x, y, this.texture(piece));
      const top = type === 'surface' ? supportAt(pieces, piece.at)?.at : undefined;
      img.setDepth(type === 'tile' ? -4 : type === 'wall' ? -3 : top ? top.y + 0.1 : y);
      this.objects.push(img);
      if (piece === preview) {
        const rect = bounds(piece);
        img.setAlpha(0.85).setDepth(409);
        const color = valid ? 0xabff79 : 0xff5348;
        this.grid.lineStyle(3, color).strokeRect(rect.x, rect.y, rect.width, rect.height);
        const cx = rect.x + rect.width, cy = rect.y;
        this.grid.fillStyle(color).fillCircle(cx, cy, 11).lineStyle(3, 0x302508);
        if (valid) this.grid.lineBetween(cx - 6, cy, cx - 1, cy + 5).lineBetween(cx - 1, cy + 5, cx + 6, cy - 5);
        else this.grid.lineBetween(cx - 5, cy - 5, cx + 5, cy + 5).lineBetween(cx - 5, cy + 5, cx + 5, cy - 5);
      }
    }
  }

  destroy(): void {
    for (const o of [...this.background, ...this.objects]) o.destroy();
  }
}
