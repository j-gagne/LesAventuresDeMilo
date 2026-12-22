import { expect, test } from './fixtures';
import { savedGame } from './adventure';
import type { ZonePosition } from '../../src/domain/zonePosition';

const villageWorld = { id: 'erables-village', spawn: { x: 1672, y: 1264 } };
const clearingWorld = { id: 'test-clearing', spawn: { x: 1024, y: 704 } };

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('sous-bois technique, collision, trajet tactile, reprise locale et retour au village', async ({ page }, info) => {
  test.setTimeout(75000);
  const game = page.locator('#game');
  const measures = page.locator('#performance-values');
  const toggle = page.locator('#diagnostics-toggle');
  const location = () => game.evaluate(el => ({ x: Number(el.dataset.playerX), y: Number(el.dataset.playerY) }));
  const zone = async (id: string) => {
    await expect(game).toHaveAttribute('data-map', id, { timeout: 15000 });
    await expect(game).toHaveAttribute('data-suspended', 'false');
    await expect(page.locator('#zone-transition')).not.toBeVisible();
    await expect(measures).toContainText('Zone : ' + id);
  };
  const checkpoint = () => page.evaluate(() => new Promise<ZonePosition>((resolve, reject) => {
    const db = indexedDB.open('aventures-milo');
    db.onsuccess = () => {
      const read = db.result.transaction('saves').objectStore('saves').get('zone.v1');
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
      db.result.close();
    };
    db.onerror = () => reject(db.error);
  }));
  const textures = async () => Number((await measures.innerText()).match(/Textures : (\d+)/)![1]);
  const requests: string[] = [];
  page.on('request', req => { if (req.url().endsWith('/sous-bois.png')) requests.push(req.url()); });
  await page.goto('./?debug=1');
  await zone(villageWorld.id);
  await page.locator('#profile-button').waitFor();
  const before = await savedGame(page);
  const initialCount = await textures();
  expect(requests).toHaveLength(0);
  await page.keyboard.down('ArrowDown');
  try { await expect.poll(async () => (await location()).y).toBeGreaterThan(villageWorld.spawn.y + 30); }
  finally { await page.keyboard.up('ArrowDown'); }
  await expect(game).toHaveAttribute('data-mode', 'idle');
  const departure = await location();
  await page.getByRole('button', { name: 'Tester le sous-bois' }).tap();
  await zone(clearingWorld.id);
  await expect(measures).toHaveText(/transition : [1-9]\d* ms/);
  expect(requests).toHaveLength(1);
  expect(await textures()).toBeLessThan(initialCount);
  expect(await location()).toEqual(clearingWorld.spawn);
  await expect(page.locator('#village-hud')).toBeHidden();
  await toggle.tap();
  await info.attach('clairière', { body: await page.screenshot(), contentType: 'image/png' });

  const stick = (await page.locator('#joystick').boundingBox())!;
  await page.mouse.move(stick.x + stick.width / 2, stick.y + stick.height * 0.9);
  await page.mouse.down();
  try {
    await expect(game).toHaveAttribute('data-mode', 'manual');
    await expect.poll(async () => (await location()).y).toBeCloseTo(796, 2);
  } finally { await page.mouse.up(); }
  await expect(game).toHaveAttribute('data-mode', 'idle');
  const cameraX = await game.evaluate(el => Number(el.dataset.cameraX));
  const target = await game.evaluate(el => ({ x: 1248 - Number(el.dataset.cameraX), y: 704 - Number(el.dataset.cameraY) }));
  await game.locator('canvas').tap({ position: target });
  await expect(game).toHaveAttribute('data-destination', 'found');
  await expect(game).toHaveAttribute('data-player-x', '1248.000', { timeout: 10000 });
  await expect(game).toHaveAttribute('data-mode', 'idle');
  await expect.poll(() => game.evaluate(el => Number(el.dataset.cameraX))).toBeGreaterThan(cameraX + 100);
  const arrival = await location();
  await expect.poll(async () => (await checkpoint()).point.x).toBe(arrival.x);
  await page.reload();
  await zone(clearingWorld.id);
  expect(await location()).toEqual(arrival);
  await page.getByRole('button', { name: 'Retour au village' }).tap();
  await zone(villageWorld.id);
  await page.locator('#profile-button').waitFor();
  expect(await location()).toEqual(departure);
  expect(await textures()).toBe(initialCount);
  expect(await savedGame(page)).toEqual(before);
  await expect(page.locator('#powers')).toHaveCount(1);
  await page.locator('#journal-button').tap();
  await expect(page.locator('#village-panel')).toBeVisible();

  await page.goto('./?map=test-clearing');
  await expect(game).toHaveAttribute('data-state', 'ready');
  await expect(game).toHaveAttribute('data-map', villageWorld.id);
  await expect(page.locator('#zone-switch')).toBeHidden();
  await expect(toggle).toBeHidden();
});
