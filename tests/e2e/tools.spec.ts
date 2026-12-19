import { expect, test } from './fixtures';

test.use({ viewport: { width: 1280, height: 960 }, hasTouch: true });

test('Za offre la hache, approche tactile puis trois coups et ajout au sac', async ({ page }) => {
  await page.goto('./');
  const game = page.locator('#game');
  await expect(game).toHaveAttribute('data-state', 'ready');
  await expect(page.locator('#talk')).toContainText('Za');
  await page.locator('#talk').tap();
  await expect(page.locator('#resident-message')).toContainText('hache');
  await page.locator('#greeting button').tap();
  await expect(game).toHaveAttribute('data-suspended', 'false');
  const point = await game.evaluate(el => {
    const box = el.getBoundingClientRect();
    return { x: box.left + 1676 - Number(el.dataset.cameraX), y: box.top + 1680 - Number(el.dataset.cameraY) };
  });
  await page.touchscreen.tap(point.x, point.y);
  const button = page.locator('#tool');
  await expect(button).toBeVisible({ timeout: 10000 });
  await button.tap();
  await expect(page.locator('canvas')).toHaveAttribute('data-milo-animation', 'milo.base.axe.north');
  await expect(button).toHaveText('Couper 1/3');
  await page.keyboard.press('t');
  await expect(button).toHaveText('Couper 2/3');
  await button.tap();
  await expect(page.locator('#pickup-feedback')).toHaveText('+2 Bûche · +1 Branches');
  await expect(button).toBeHidden();
  await page.reload();
  await page.locator('#gather').waitFor();
  await page.locator('#bag-open').tap();
  for (const name of ['Bûche × 2', 'Branches × 1', 'Hache × 1']) {
    await expect(page.locator('#bag-grid').getByRole('button', { name })).toBeVisible();
  }
});
