import { test, expect } from './fixtures';

test('Érables : chargement du kit et trajet derrière le tronc depuis le départ', async ({ page }) => {
  const files = new Set<string>();
  page.on('response', response => {
    if (response.url().includes('/assets/erables/')) files.add(response.url());
  });
  await page.goto('./?map=calibration');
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

test('Village : depuis la place, rejoindre le pont puis traverser au toucher', async ({ page }) => {
  const files = new Set<string>();
  page.on('response', response => {
    if (response.url().includes('/assets/erables/extension/')) files.add(response.url());
  });
  await page.goto('./');
  const game = page.locator('#game');
  await expect(game).toHaveAttribute('data-state', 'ready');
  await expect(game).toHaveAttribute('data-map', 'erables-village');
  expect(files.size).toBe(69);
  const x = async () => Number(await game.getAttribute('data-player-x'));
  await page.keyboard.down('ArrowRight');
  await expect.poll(x, { intervals: [60], timeout: 8500 }).toBeGreaterThan(2470);
  await page.keyboard.up('ArrowRight');
  await expect(game).toHaveAttribute('data-mode', 'idle');
  expect(await x()).toBeLessThan(2528);
  const box = (await game.boundingBox())!;
  const point = { x: box.x + box.width / 2 + 380, y: box.y + box.height / 2 };
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  await expect(game).toHaveAttribute('data-destination', 'found');
  await expect.poll(x).toBeGreaterThan(2752);
  await expect(game).toHaveAttribute('data-mode', 'idle');
  expect(await x()).toBeCloseTo(Number(await game.getAttribute('data-destination-x')), 2);
  await expect(game).toHaveAttribute('data-player-y', '1264.000');
});
