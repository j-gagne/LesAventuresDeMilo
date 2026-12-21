import { readFile, readdir } from 'node:fs/promises';
import { test, expect } from './fixtures';

test('ressources Milo : cellules, alpha, alignement et correspondance de la planche', async ({ page }, testInfo) => {
  const root = 'art/source/milo/';
  const meta = JSON.parse(await readFile(root + 'manifest.json', 'utf8'));
  expect(meta.cellWidth).toBe(80); expect(meta.cellHeight).toBe(80);
  expect(meta.anchor).toEqual([40, 72]);
  expect(meta.rows).toEqual(['south', 'east', 'north', 'west']);
  expect(meta.columns).toEqual(['idle.00', 'idle.01', 'walk.00', 'walk.01', 'walk.02', 'walk.03', 'walk.04', 'walk.05', 'walk.06', 'walk.07']);
  expect(meta.walkFps).toBe(10);
  const names = (await readdir(root)).filter(name => name.startsWith('milo.base.')).sort();
  expect(names).toHaveLength(40);
  expect((await readFile('public/assets/characters/milo/milo-idle-original.png')).equals(await readFile('art/incoming/milo/milo-spritesheet.png'))).toBe(true);
  const files = await Promise.all(names.map(async name => ({ name, data: (await readFile(root + name)).toString('base64') })));
  const sheet = await readFile('public/assets/characters/milo/milo-spritesheet.png');
  expect(sheet.equals(await readFile(root + 'milo-spritesheet.png'))).toBe(true);
  const report = await page.evaluate(async ({ files, sheet }) => {
    async function decode(data: string) {
      const image = new Image(); image.src = 'data:image/png;base64,' + data; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
      const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0);
      return { width: image.width, height: image.height, pixels: ctx.getImageData(0, 0, image.width, image.height).data };
    }
    const atlas = await decode(sheet);
    const frames = [];
    for (const file of files) {
      const image = await decode(file.data);
      const [, , action, facing, index] = file.name.split('.');
      const row = ['south', 'east', 'north', 'west'].indexOf(facing!);
      const col = Number(index) + (action === 'walk' ? 2 : 0);
      let top = 80, bottom = -1, left = 80, right = -1, partial = 0, mismatch = 0;
      const occupied = new Set<number>();
      for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) {
        const i = (y * 80 + x) * 4, j = ((row * 80 + y) * atlas.width + col * 80 + x) * 4;
        for (let c = 0; c < 4; c++) if (image.pixels[i + c] !== atlas.pixels[j + c]) mismatch++;
        const alpha = image.pixels[i + 3]!;
        if (alpha > 0) { occupied.add(y * 80 + x); top = Math.min(top, y); bottom = Math.max(bottom, y); left = Math.min(left, x); right = Math.max(right, x); }
        if (alpha > 0 && alpha < 255) partial++;
      }
      const components = [];
      while (occupied.size) {
        const stack = [occupied.values().next().value!]; occupied.delete(stack[0]!); let count = 0;
        while (stack.length) {
          const p = stack.pop()!; count++;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const x = p % 80 + dx, y = Math.floor(p / 80) + dy, n = y * 80 + x;
            if (x >= 0 && x < 80 && y >= 0 && y < 80 && occupied.delete(n)) stack.push(n);
          }
        }
        components.push(count);
      }
      frames.push({ name: file.name, width: image.width, height: image.height, top, bottom, left, right, partial, mismatch, components });
    }
    return { width: atlas.width, height: atlas.height, frames };
  }, { files, sheet: sheet.toString('base64') });
  expect([report.width, report.height]).toEqual([800, 320]);
  for (const frame of report.frames) {
    expect([frame.width, frame.height]).toEqual([80, 80]);
    // Les poses de marche v2 ont des hauteurs variables selon l'appui.
    if (frame.name.includes('.idle.')) expect([frame.top, frame.bottom]).toEqual([8, 71]);
    else {
      expect(frame.top).toBeGreaterThanOrEqual(7);
      expect(frame.bottom).toBeLessThanOrEqual(72);
      expect(frame.bottom - frame.top + 1).toBeGreaterThanOrEqual(59);
    }
    expect(frame.left).toBeGreaterThan(0); expect(frame.right).toBeLessThan(79);
    expect(frame.partial).toBe(0); expect(frame.mismatch).toBe(0);
  }
  await testInfo.attach('milo-pixel-audit', { body: JSON.stringify(report, null, 2), contentType: 'application/json' });
});

test('Milo anime attente et marche dans les quatre orientations', async ({ page }) => {
  // Éviter qu'un banc du village interrompe la marche avant la deuxième image.
  await page.goto('./?map=movement-test');
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'ready');
  // La marche v2 et l’attente originale utilisent deux textures distinctes.
  const columns = async (name: string) => {
    const png = await readFile('public/assets/characters/milo/' + name);
    return png.readUInt32BE(16) / 80; // Largeur IHDR en cellules de 80 px.
  };
  const walkColumns = await columns('milo-spritesheet.png');
  const idleColumns = await columns('milo-idle-original.png');
  expect([walkColumns, idleColumns]).toEqual([10, 8]);
  // Lire les deux attributs dans la même image rendue. Un retour à l'attente
  // ne doit jamais compter comme une deuxième image de marche.
  async function twoFrames(key: string, action: 'walk' | 'idle', facing: string, first: number, last: number) {
    // Installer l'observation avant la commande, même si le rendu logiciel est lent.
    const observation = await page.locator('#game canvas').evaluateHandle((canvas, animation) => ({
      frames: new Promise<number[]>((resolve, reject) => {
        const seen = new Set<number>();
        const deadline = performance.now() + 5000;
        function observe() {
          if (canvas.dataset.miloAnimation === animation) {
            seen.add(Number(canvas.dataset.miloFrame));
            if (seen.size === 2) return resolve([...seen]);
          }
          if (performance.now() >= deadline) return reject(Error(animation + ' · images observées ' + [...seen]));
          requestAnimationFrame(observe);
        }
        observe();
      }),
    }), `milo.base.${action}.${facing}`);
    if (action === 'walk') await page.keyboard.down(key);
    else await page.keyboard.up(key);
    const frames = await observation.evaluate(state => state.frames);
    await observation.dispose();
    expect(frames).toHaveLength(2);
    for (const frame of frames) {
      expect(Number.isInteger(frame)).toBe(true);
      expect(frame).toBeGreaterThanOrEqual(first);
      expect(frame).toBeLessThanOrEqual(last);
    }
  }
  for (const [key, facing] of [['ArrowRight', 'east'], ['ArrowDown', 'south'], ['ArrowLeft', 'west'], ['ArrowUp', 'north']] as const) {
    const row = ['south', 'east', 'north', 'west'].indexOf(facing);
    await twoFrames(key, 'walk', facing, row * walkColumns + 2, row * walkColumns + 9);
    await twoFrames(key, 'idle', facing, row * idleColumns, row * idleColumns + 1);
  }
});
