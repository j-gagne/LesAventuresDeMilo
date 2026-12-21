import { test, expect } from './fixtures';
import type { Save } from '../../src/domain/inventory';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('repas, sauvegarde, chaise et lit', async ({ page }, info) => {
  test.setTimeout(70000);
  await page.goto('./');
  await page.locator('#gather').waitFor();
  const house = { version: 1 as const, revision: 1, storage: {}, pieces: [
    { id: 'chair', at: { x: 192, y: 240 } }, { id: 'bed', at: { x: 64, y: 192 } },
    { id: 'chest-closed', at: { x: 400, y: 144 } },
  ] };
  await page.evaluate(seed => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('aventures-milo');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('saves', 'readwrite');
      tx.objectStore('saves').put(seed, 'local');
      tx.oncomplete = () => { open.result.close(); resolve(); };
      tx.onabort = () => reject(tx.error);
    };
  }), { schemaVersion: 2, collected: [], coins: 0, chests: {}, activeMs: 0, inventory: { apple: 2, 'apple-juice': 1, carrot: 1 }, houses: { 'erables.milo': house } } satisfies Save);
  await page.reload();
  const tap = (id: string) => page.locator('#' + id).tap();
  const animation = (name: string) => expect(page.locator('canvas').first()).toHaveAttribute('data-milo-animation', new RegExp('^milo.base.' + name + '[.]'));
  await page.locator('#gather').waitFor();
  await expect(page.locator('#diagnostics-toggle')).toBeHidden();
  await expect(page.locator('#touch-probe')).toBeHidden();
  await tap('bag-open');
  await page.getByRole('button', { name: 'Carotte × 1' }).tap();
  await expect(page.locator('#eat')).toBeDisabled();
  await page.getByRole('button', { name: 'Pomme × 2' }).tap();
  await page.locator('#eat').evaluate((b: HTMLButtonElement) => { b.click(); b.click(); });
  await animation('eat');
  await expect(page.locator('#powers')).toContainText(/1 min 5\d s|2 min 0 s/);
  await animation('idle');
  await page.reload();
  await expect(page.locator('#powers span')).toHaveCount(1);
  await tap('go-home');
  await page.locator('#decorate').waitFor({ timeout: 30000 });
  await page.touchscreen.tap(372, 245);
  await animation('sit');
  await tap('bag-open');
  await expect(page.getByRole('button', { name: 'Pomme × 1', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Jus de pomme × 1' }).tap();
  await tap('eat');
  await animation('sit-drink');
  await animation('sit');
  await page.screenshot({ path: info.outputPath('chair.png') });
  await tap('rise');
  await animation('idle');
  await page.touchscreen.tap(240, 176);
  await animation('lie');
  await expect(page.locator('canvas').first()).toHaveAttribute('data-milo-frame', '4');
  await page.screenshot({ path: info.outputPath('bed.png') });
  await page.keyboard.down('ArrowRight');
  await animation('walk');
  await page.keyboard.up('ArrowRight');
});
