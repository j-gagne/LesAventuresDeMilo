import { expect, test } from './fixtures';
import type { Save } from '../../src/domain/inventory';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('Pierre compare les matériaux et ajoute chaque meuble une seule fois à la maison', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('./');
  const game = page.locator('#game');
  await page.locator('#gather').waitFor();
  await page.evaluate(seed => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('aventures-milo');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put(seed, 'local');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }), { schemaVersion: 2, activeMs: 0, chests: {}, coins: 0, collected: [], inventory: { log: 8, stone: 10 } } satisfies Save);
  await game.evaluate(el => { el.dataset.observeResident = 'pierre'; });
  await page.touchscreen.tap(422, 42);
  await expect(game).toHaveAttribute('data-player-y', '1111.000');
  await expect.poll(() => game.evaluate(el => Number(el.dataset.cameraY))).toBeLessThan(960);
  const pierre = await game.evaluate(el => {
    const p = JSON.parse(el.dataset.residentPosition!) as { x: number; y: number };
    return { x: p.x - Number(el.dataset.cameraX), y: p.y - 28 - Number(el.dataset.cameraY) };
  });
  await page.touchscreen.tap(pierre.x, pierre.y);
  await expect(page.locator('#resident-message')).toContainText('bois tout frais');
  await page.getByRole('button', { name: 'Fabriquer un objet' }).tap();
  const dialog = page.locator('#craft');
  await expect(game).toHaveAttribute('data-suspended', 'true');
  await expect(dialog.locator('#recipes button')).toHaveCount(12);
  const make = dialog.locator('#make');
  const amounts = dialog.locator('td strong');
  await dialog.locator('[data-recipe="mini-fountain"]').tap();
  await expect(amounts).toHaveText(['12', '10']);
  await expect(dialog.locator('#craft-status')).toHaveText('Il te manque 2 pierres.');
  await expect(make).toBeDisabled();
  const boxes = await amounts.evaluateAll(nodes => nodes.map(n => {
    const rect = n.getBoundingClientRect();
    return { y: rect.y, x: rect.x, font: parseFloat(getComputedStyle(n).fontSize) };
  }));
  expect(boxes[0]!.y).toBeCloseTo(boxes[1]!.y, 1);
  expect(boxes[1]!.x).toBeGreaterThan(boxes[0]!.x);
  expect(boxes.every(box => box.font >= 30)).toBe(true);
  expect(await dialog.evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
  await dialog.locator('[data-recipe="chair"]').tap();
  await expect(make).toBeEnabled();
  await expect(amounts).toHaveText(['4', '8']);
  await make.tap();
  await expect(dialog.locator('#craft-success')).toBeVisible();
  await make.tap();
  await expect(dialog.locator('#craft-success')).toBeHidden();
  await expect(amounts).toHaveText(['4', '4']);
  await make.tap();
  await expect(amounts).toHaveText(['4', '0']);
  await expect(make).toBeDisabled();
  await dialog.getByText('Retour').tap();
  await page.getByText('Au revoir !').tap();
  await expect(game).toHaveAttribute('data-suspended', 'false');
  await page.reload();
  await page.locator('#go-home').tap();
  await page.locator('#decorate').waitFor({ timeout: 18000 });
  await page.locator('#decorate').tap();
  const chairs = page.locator('[data-piece="chair"]');
  await expect(chairs).toHaveCount(3);
  await chairs.nth(1).tap();
  await page.touchscreen.tap(370, 234);
  await page.locator('#place').tap();
  await expect(page.locator('[data-piece="chair"].placed')).toHaveCount(1);
});
