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
  await expect(dialog).toContainText('chasses au trésor');
  await expect(dialog.locator('img')).toHaveJSProperty('naturalWidth', 256);
  await expect(game).toHaveAttribute('data-suspended', 'true');
  await page.keyboard.press('ArrowRight');
  await dialog.getByRole('button').tap();
  await expect(game).toHaveAttribute('data-suspended', 'false');
  await expect(game).toHaveAttribute('data-player-x', '1672.000');
  await game.tap({ position: { x: 160, y: 124 } });
  await expect(dialog).toHaveAccessibleName('Jo');
  await expect(dialog.locator('img')).toHaveAttribute('src', /portraits\/jo\.png$/);
  await expect(dialog).toContainText('trésors');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await page.keyboard.down('ArrowRight');
  await expect(game).toHaveAttribute('data-mode', 'manual');
  await page.keyboard.up('ArrowRight');
});
