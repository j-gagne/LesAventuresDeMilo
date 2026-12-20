import { expect, test } from './fixtures';
import { localProgram, savedGame, solve } from './adventure';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('Za conserve le défi après rechargement et récompense la réussite assistée', async ({ page }) => {
  await localProgram(page);
  await page.goto('./');
  const panel = page.locator('#challenge');
  async function visit() {
    await page.locator('#gather').waitFor();
    await expect(page.locator('#talk')).toContainText('Za');
    await page.locator('#talk').tap();
    await page.locator('#paid-challenge').tap();
    await expect(panel.locator('#guide')).toHaveText('Za');
    await expect(page.locator('#game')).toHaveAttribute('data-suspended', 'true');
    return panel.locator('#answers button').allTextContents();
  }
  const tiles = await visit();
  const first = Number(await panel.locator('[data-slot]').first().getAttribute('data-slot'));
  const correct = await panel.locator('[data-mode=complete]').isVisible() ? ['la', 'ma'][first] : 'l';
  const wrong = tiles.find(t => t !== correct)!;
  await panel.locator('#answers').getByText(wrong, { exact: true }).first().tap();
  await expect(panel.locator('#encourage')).toContainText('Essaie encore');
  await expect.poll(async () => (await savedGame(page)).adventure?.pending['resident.za']?.helped).toBe(true);
  expect((await savedGame(page)).coins).toBe(0);
  await page.reload();
  expect(await visit()).toEqual(tiles);
  await solve(page);
  await expect(page.locator('#game')).toHaveAttribute('data-suspended', 'false');
  expect((await savedGame(page)).coins).toBe(5);
  await visit();
  await solve(page);
  expect((await savedGame(page)).coins).toBe(10);
});
