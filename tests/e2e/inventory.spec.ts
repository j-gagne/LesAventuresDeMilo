import { test, expect } from './fixtures';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('sac tactile, pause, filtre et sauvegarde après fermeture de la page', async ({ page, context }) => {
  await page.goto('./');
  const game = page.locator('#game');
  await page.locator('#gather').tap();
  await expect(page.locator('#pickup-feedback')).toHaveText('+1 · Branches');
  await expect(page.locator('#gather')).toBeHidden();
  await page.locator('#bag-open').tap();
  const bag = page.getByRole('dialog', { name: 'Mon sac' });
  await expect(bag.getByRole('button', { name: 'Branches × 1' })).toBeVisible();
  await bag.getByText('Nourriture', { exact: true }).tap();
  await expect(bag.locator('#bag-grid button')).toHaveCount(0);
  await bag.getByText('Tout', { exact: true }).tap();
  await bag.getByRole('button', { name: 'Branches × 1' }).tap();
  await expect(bag.locator('#bag-detail p')).toContainText('fagot');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(250);
  await page.keyboard.up('ArrowRight');
  await expect(game).toHaveAttribute('data-player-x', '1672.000');
  await bag.getByRole('button', { name: 'Fermer le sac' }).tap();
  await expect(bag).toBeHidden();
  await game.tap({ position: { x: 734, y: 195 } });
  await expect(page.locator('#pickup-feedback')).toHaveText('+1 · Pièce d’érable');
  await page.close();

  const reopened = await context.newPage();
  await reopened.goto('./');
  await reopened.locator('#bag-open').tap();
  await expect(reopened.locator('#balance b')).toHaveText('1');
  await expect(reopened.getByRole('button', { name: 'Branches × 1' })).toBeVisible();
  await reopened.locator('#bag form button').tap();
  await expect(reopened.locator('#gather')).toBeHidden();
  await reopened.close();
});

test('une sauvegarde plus récente reste intacte et la collecte est indisponible', async ({ page }) => {
  await page.goto('./');
  await page.locator('#gather').waitFor();
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('aventures-milo');
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put({ schemaVersion: 77, coins: 12 }, 'local');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => reject(tx.error);
    };
  }));
  await page.reload();
  await expect(page.locator('#pickup-feedback')).toContainText('Sauvegarde inaccessible');
  await expect(page.locator('#gather')).toBeHidden();
  await page.reload();
  await expect(page.locator('#pickup-feedback')).toContainText('Sauvegarde inaccessible');
});
