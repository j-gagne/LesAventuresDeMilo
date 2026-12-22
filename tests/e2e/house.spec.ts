import type { Page } from '@playwright/test';
import type { Save } from '../../src/domain/inventory';
import { expect, test } from './fixtures';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

function readHome(page: Page) {
  return page.evaluate(() => new Promise<Save>((resolve, reject) => {
    const db = indexedDB.open('aventures-milo');
    db.onerror = () => reject(db.error);
    db.onsuccess = () => {
      const read = db.result.transaction('saves').objectStore('saves').get('local');
      read.onsuccess = () => { db.result.close(); resolve(read.result); };
      read.onerror = () => reject(read.error);
    };
  }));
}

async function enter(page: Page) {
  await page.locator('#go-home').tap();
  await expect(page.locator('#game')).toHaveAttribute('data-map', 'erables.milo', { timeout: 18000 });
  await expect(page.locator('#decorate')).toBeVisible();
}

test('Maison : coffre, décoration, sortie et persistance sur écran tactile', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('./');
  await page.locator('#gather').tap();
  await expect(page.locator('#pickup-feedback')).toContainText('Branches');
  await expect(page.locator('#touch-probe')).toBeHidden();
  await expect(page.locator('#diagnostics-toggle')).toBeHidden();
  await enter(page);
  await page.touchscreen.tap(587, 145);
  const storage = page.locator('#storage');
  await expect(storage).toBeVisible();
  await storage.locator('#deposit button').tap();
  await expect(storage.locator('#withdraw')).toContainText('Branches × 1');
  await expect(storage.locator('#deposit button')).toHaveCount(0);
  await storage.getByText('Fermer').tap();
  await page.locator('#decorate').tap();
  await expect(page.locator('[data-piece="aquarium"]')).toHaveCount(0);
  await page.locator('[data-piece="bed"]').tap();
  await page.getByRole('button', { name: 'Bleu', exact: true }).tap();
  await page.locator('#place').tap();
  await page.locator('[data-piece="chair"]').tap();
  await page.touchscreen.tap(290, 116);
  await expect(page.locator('#place')).toBeDisabled();
  await page.touchscreen.tap(370, 234);
  await expect(page.locator('#place')).toBeEnabled();
  await page.locator('#place').tap();
  await page.locator('[data-piece="chair"]').tap();
  await page.locator('#store-piece').tap();
  await page.locator('[data-piece="bed"]').tap();
  await page.getByRole('button', { name: 'Rose', exact: true }).tap();
  await page.locator('#cancel-piece').tap();
  await page.locator('#finish').tap();
  await page.locator('#leave').tap();
  await expect(page.locator('#game')).toHaveAttribute('data-map', 'erables-village');
  await page.reload();
  await enter(page);
  const save = await readHome(page);
  expect(save.inventory.branches).toBeUndefined();
  const home = save.houses!['erables.milo']!;
  expect(home.storage.branches).toBe(1);
  expect(home.pieces.find(p => p.id === 'bed')?.color).toBe('Bleu');
  expect(home.pieces.find(p => p.id === 'chair')?.at).toBeUndefined();
  await page.touchscreen.tap(587, 145);
  await storage.locator('#withdraw button').tap();
  await expect(storage.locator('#deposit')).toContainText('Branches × 1');
  await expect(storage.locator('#withdraw button')).toHaveCount(0);
  expect((await readHome(page)).inventory.branches).toBe(1);
});

test('Maison : sélectionner, déplacer, ranger et replacer le bouquet', async ({ page }) => {
  await page.goto('./?debug=1');
  await enter(page);
  await page.locator('#decorate').tap();
  const bouquet = page.locator('[data-piece="bouquet"]');
  await bouquet.tap();
  await expect(page.locator('#place')).toBeEnabled();
  await page.touchscreen.tap(370, 234);
  await page.locator('#place').tap();
  await expect(bouquet).toHaveClass(/placed/);
  await page.touchscreen.tap(370, 234);
  await page.locator('#store-piece').tap();
  await expect(bouquet).not.toHaveClass(/placed/);
  await bouquet.tap();
  await page.locator('#place').tap();
  await expect(bouquet).toHaveClass(/placed/);
});

test('Maison : catalogue d’essai réservé au mode debug', async ({ page }) => {
  await page.goto('./?debug=1');
  await expect(page.locator('#touch-probe')).toBeVisible();
  await expect(page.locator('#diagnostics-toggle')).toBeVisible();
  await enter(page);
  await page.locator('#decorate').tap();
  await page.locator('[data-piece="mini-fountain"]').tap();
  await page.touchscreen.tap(366, 236);
  await page.locator('#place').tap();
  await expect(page.locator('[data-piece="mini-fountain"]')).toHaveClass(/placed/);
  expect((await readHome(page)).houses!['erables.milo']!.pieces.some(p => p.id === 'mini-fountain')).toBe(false);
});
