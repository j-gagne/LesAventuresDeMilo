import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import type { Save } from '../../src/domain/inventory';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

async function visit(page: Page) {
  const game = page.locator('#game');
  await page.locator('#gather').waitFor();
  await game.evaluate(el => { el.dataset.observeResident = 'mathi'; });
  await page.touchscreen.tap(600, 42);
  await expect(game).toHaveAttribute('data-player-y', '1111.000', { timeout: 10000 });
  await expect.poll(() => game.evaluate(el => Number(el.dataset.cameraY))).toBeLessThan(960);
  const point = await game.evaluate(el => {
    const p = JSON.parse(el.dataset.residentPosition!) as { x: number; y: number };
    return { x: p.x - Number(el.dataset.cameraX), y: p.y - 28 - Number(el.dataset.cameraY) };
  });
  await page.touchscreen.tap(point.x, point.y);
  await expect(page.locator('#resident-message')).toContainText('Bienvenue au magasin', { timeout: 10000 });
  await page.locator('#offer-shop').tap();
  await expect(game).toHaveAttribute('data-suspended', 'true');
  await expect(page.locator('#goods button')).toHaveCount(28);
}

test('Mathi, du sac à la maison puis retour au magasin', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.goto('./');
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
  }), { schemaVersion: 2, activeMs: 0, chests: {}, coins: 40, collected: [], inventory: { axe: 1, ruby: 1 } } satisfies Save);
  await visit(page);
  const tap = (id: string) => page.locator('#' + id).tap();
  const select = (id: string) => page.locator('[data-good="' + id + '"]').tap();
  const wallet = page.locator('#wallet');
  await select('floor-lamp');
  await expect(page.locator('#after')).toContainText('manque 5 pièces');
  await expect(page.locator('#order')).toBeDisabled();
  await select('apple');
  await tap('plus');
  await tap('plus');
  await expect(page.locator('.comparison strong')).toHaveText(['15', '40']);
  await expect(page.locator('#after')).toContainText('25 pièces');
  for (const width of [667, 844]) {
    await page.setViewportSize({ width, height: width === 667 ? 320 : 390 });
    await page.screenshot({ path: info.outputPath('shop-' + width + '.png') });
    const size = await page.locator('#shop').evaluate(el => {
      const panel = el.querySelector('section')!;
      const [left, right] = [...el.querySelectorAll('.comparison strong')].map(n => n.getBoundingClientRect());
      return panel.scrollHeight <= panel.clientHeight && el.scrollWidth <= el.clientWidth &&
        left!.top === right!.top && left!.right <= right!.left &&
        parseFloat(getComputedStyle(el.querySelector('.comparison strong')!).fontSize) >= 30 &&
        [...el.querySelectorAll('button')].every(b => b.getBoundingClientRect().height >= 44) &&
        [...el.querySelectorAll('#goods button')].every(b => b.scrollHeight <= b.clientHeight);
    });
    expect(size).toBe(true);
  }
  await tap('order');
  await expect(page.locator('#question')).toHaveText('Acheter 3 pommes pour 15 pièces ?');
  await page.getByRole('button', { name: 'Annuler', exact: true }).tap();
  await expect(wallet).toHaveText('40');
  await expect(page.locator('#unit')).toContainText('sac 0');
  await tap('order');
  await page.locator('#confirm-trade').evaluate((b: HTMLButtonElement) => { b.click(); b.click(); });
  await expect(wallet).toHaveText('25');
  await expect(page.locator('#shop-status')).toContainText('Mathi');
  await tap('sell');
  await expect(page.locator('[data-good="axe"], [data-good="ruby"], [data-good="chair"]')).toHaveCount(0);
  await select('apple');
  await expect(page.locator('#quantity')).toHaveText('1');
  await tap('plus');
  await tap('plus');
  await expect(page.locator('#plus')).toBeDisabled();
  await tap('order');
  await tap('confirm-trade');
  await expect(wallet).toHaveText('31');
  await expect(page.locator('[data-good="apple"]')).toHaveCount(0);
  await tap('buy');
  await select('plant');
  await tap('order');
  await tap('confirm-trade');
  await expect(wallet).toHaveText('11');
  await page.locator('#shop').getByText('Retour').tap();
  await page.getByText('Au revoir !').tap();
  await expect(page.locator('#game')).toHaveAttribute('data-suspended', 'false');
  await page.reload();
  await tap('go-home');
  await page.locator('#decorate').waitFor({ timeout: 18000 });
  await tap('decorate');
  const plant = page.locator('[data-piece="plant"]');
  await plant.tap();
  await page.touchscreen.tap(370, 234);
  await tap('place');
  await expect(plant).toHaveClass(/placed/);
  await plant.tap();
  await tap('store-piece');
  await expect(plant).not.toHaveClass(/placed/);
  await tap('finish');
  await tap('leave');
  await expect(page.locator('#game')).toHaveAttribute('data-map', 'erables-village');
  await page.reload();
  await visit(page);
  await expect(wallet).toHaveText('11');
  await tap('sell');
  await select('plant');
  await tap('order');
  await tap('confirm-trade');
  await expect(wallet).toHaveText('21');
  await expect(page.locator('[data-good="plant"]')).toHaveCount(0);
});
