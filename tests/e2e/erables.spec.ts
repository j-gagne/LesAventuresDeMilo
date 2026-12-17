import { test, expect } from './fixtures';

test('Érables : chargement du kit et trajet derrière le tronc depuis le départ', async ({ page }) => {
  const files = new Set<string>();
  page.on('response', response => {
    if (response.url().includes('/assets/erables/')) files.add(response.url());
  });
  await page.goto('./');
  const game = page.locator('#game');
  await expect(game).toHaveAttribute('data-state', 'ready');
  await expect(game).toHaveAttribute('data-map', 'erables');
  await expect(game).toHaveAttribute('data-player-x', '993.000');
  expect(files.size).toBe(11);
  const camera = await game.evaluate(element => ({
    x: Number(element.dataset.cameraX), y: Number(element.dataset.cameraY),
  }));
  await game.click({ position: { x: 725 - camera.x, y: 556 - camera.y } });
  await expect(game).toHaveAttribute('data-destination', 'found');
  await expect(game).toHaveAttribute('data-destination-x', '725.000');
  await expect(game).toHaveAttribute('data-destination-y', '556.000');
  await expect(game).toHaveAttribute('data-player-x', '725.000');
  await expect(game).toHaveAttribute('data-player-y', '556.000');
  await expect(game).toHaveAttribute('data-mode', 'idle');
  await page.keyboard.down('ArrowDown');
  await expect(game).toHaveAttribute('data-player-y', '574.000');
  await page.keyboard.up('ArrowDown');
});
