import { test, expect } from './fixtures';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('habitants : dialogue proche, fermeture, approche au toucher et reprise', async ({ page }) => {
  await page.goto('./');
  const game = page.locator('#game');
  const dialog = page.getByRole('dialog');
  await expect(game).toHaveAttribute('data-state', 'ready');
  const button = page.getByRole('button', { name: 'Parler à Za' });
  await button.tap();
  await expect(dialog).toHaveAccessibleName('Za');
  await expect(dialog.locator('img')).toHaveAttribute('src', /portraits\/za\.png$/);
  await expect(dialog).toContainText(/chasses au trésor/i);
  await expect(dialog.locator('img')).toHaveJSProperty('naturalWidth', 256);
  await expect(game).toHaveAttribute('data-suspended', 'true');
  await page.keyboard.press('ArrowRight');
  await game.evaluate(element => { element.dataset.observeResident = 'jo'; });
  await expect(game).toHaveAttribute('data-resident-position', /.+/);
  await dialog.getByRole('button', { name: 'Au revoir !' }).tap();
  await expect(game).toHaveAttribute('data-suspended', 'false');
  await expect(game).toHaveAttribute('data-player-x', '1672.000');
  const jo = await game.evaluate(element => {
    const d = element.dataset;
    const { x, y }: { x: number; y: number } = JSON.parse(d.residentPosition!);
    const bounds = element.getBoundingClientRect();
    return {
      x: bounds.left + (x - Number(d.cameraX)) * Number(d.zoom),
      y: bounds.top + (y - 32 - Number(d.cameraY)) * Number(d.zoom),
    };
  });
  await page.touchscreen.tap(jo.x, jo.y);
  await expect(game).toHaveAttribute('data-mode', 'auto');
  await expect(dialog).toHaveAccessibleName('Jo');
  await expect(dialog.locator('img')).toHaveAttribute('src', /portraits\/jo\.png$/);
  await expect(dialog.locator('#resident-message')).toHaveText('Voici ta pioche pour trouver des pierres et du fer !');
  const approached = Number(await game.getAttribute('data-player-x'));
  expect(approached).toBeLessThan(1672);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await page.keyboard.down('ArrowRight');
  await expect(game).toHaveAttribute('data-mode', 'manual');
  await expect.poll(async () => Number(await game.getAttribute('data-player-x'))).toBeGreaterThan(approached);
  await page.keyboard.up('ArrowRight');
});
