import { localProgram, solve } from './adventure';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import type { Save } from '../../src/domain/inventory';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

async function stored(page: Page, migrate = false): Promise<Save> {
  return page.evaluate(seed => new Promise<Save>((resolve, reject) => {
    const open = indexedDB.open('aventures-milo');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('saves', seed ? 'readwrite' : 'readonly');
      const store = tx.objectStore('saves');
      if (seed) store.put({ schemaVersion: 1, inventory: { apple: 2 }, coins: 7, collected: ['erables.place.bois'] }, 'local');
      const read = store.get('local');
      tx.oncomplete = () => { db.close(); resolve(read.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }), migrate);
}

async function tapWorld(page: Page, x: number, y: number) {
  const game = page.locator('#game');
  await expect(game).toHaveAttribute('data-state', 'ready');
  const point = await game.evaluate(el => {
    const box = el.getBoundingClientRect();
    return { x: box.left - Number(el.dataset.cameraX), y: box.top - Number(el.dataset.cameraY) };
  });
  await page.touchscreen.tap(point.x + x, point.y + y);
}

test('coffre ordinaire au toucher, migration, pause et conservation après rechargement', async ({ page }) => {
  await localProgram(page);
  await page.goto('./');
  await page.locator('#gather').waitFor();
  await stored(page, true);
  await page.reload();
  await expect.poll(async () => (await stored(page)).adventure?.flags['erables.place.ouest']).toBeDefined();
  const gated = (await stored(page)).adventure!.flags['erables.place.ouest'];
  await tapWorld(page, 1520, 1156);
  if (gated) await solve(page);
  const balance = gated ? 15 : 10;
  const panel = page.locator('#treasure');
  await expect(panel).toBeVisible();
  await expect(panel.locator('figcaption')).toHaveText('Coffre en bois');
  await expect(panel.locator('.opened')).toHaveJSProperty('naturalWidth', 52);
  await expect(panel.locator('li')).toHaveCount(2);
  await expect(page.locator('#game')).toHaveAttribute('data-suspended', 'true');
  const save = await stored(page);
  expect(save).toMatchObject({ schemaVersion: 2, coins: balance, inventory: { apple: 4 }, collected: ['erables.place.bois'] });
  expect(save.chests['erables.place.ouest']).toBeGreaterThan(0);
  await panel.getByRole('button', { name: 'Continuer' }).tap();
  await expect(page.locator('#game')).toHaveAttribute('data-suspended', 'false');
  await page.reload();
  await page.locator('#bag-open').tap();
  await expect(page.locator('#balance b')).toHaveText(String(balance));
  await expect(page.locator('#bag-grid button')).toHaveAttribute('aria-label', /× 4/);
  await page.locator('#bag form button').tap();
  await tapWorld(page, 1520, 1238);
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'auto');
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'idle');
  await expect(page.locator('#open-chest')).toBeHidden();
  expect((await stored(page)).coins).toBe(balance);
});

test('coffre doré contextuel, deux onglets concurrents et fermeture sans double gain', async ({ page, context }) => {
  const other = await context.newPage();
  for (const tab of [other, page]) {
    await tab.bringToFront();
    await localProgram(tab);
    await tab.goto('./');
    await tab.locator('#gather').waitFor();
    await tapWorld(tab, 1956, 1238);
    await expect(tab.locator('#open-chest')).toBeVisible();
  }
  const panel = page.locator('#treasure');
  await page.locator('#open-chest').tap();
  await expect(page.locator('#challenge')).toBeVisible();
  await expect(panel).toBeHidden();
  const pending = await stored(page);
  expect(pending.coins).toBe(0);
  expect(pending.chests).toEqual({});
  await page.locator('#challenge').getByText('Quitter', { exact: true }).tap();
  await expect(page.locator('#open-chest')).toBeVisible();
  await page.locator('#open-chest').tap();
  await expect(page.locator('#challenge')).toBeVisible();
  expect((await stored(page)).adventure?.pending).toEqual(pending.adventure?.pending);
  await solve(page);
  await expect(panel).toBeVisible();
  await expect(panel.locator('figcaption')).toHaveText('Coffre doré');
  await expect(panel.locator('.opened')).toHaveJSProperty('naturalWidth', 60);
  await expect(panel.locator('li')).toHaveCount(3);
  await expect(panel.getByRole('button', { name: 'Continuer' })).toBeInViewport();
  await page.close();
  await other.bringToFront();
  await other.locator('#open-chest').tap();
  await expect(other.locator('#open-chest')).toBeHidden();
  await expect(other.locator('#game')).toHaveAttribute('data-suspended', 'false');
  await expect(other.locator('#treasure')).toBeHidden();
  await other.reload();
  await other.locator('#bag-open').tap();
  await expect(other.locator('#balance b')).toHaveText('25');
  expect(await stored(other)).toMatchObject({
    coins: 25, inventory: { emerald: 1, ammonite: 1 }, chests: { 'erables.place.est': null },
  });
  await other.close();
});
