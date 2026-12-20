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
  const state = () => game.evaluate(element => {
    const d = element.dataset, bounds = element.getBoundingClientRect();
    return {
      x: Number(d.playerX), y: Number(d.playerY), mode: d.mode,
      targetX: Number(d.destinationX), targetY: Number(d.destinationY),
      centerX: Number(d.cameraX) + bounds.width / 2, centerY: Number(d.cameraY) + bounds.height / 2,
      bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }, zoom: Number(d.zoom),
    };
  });
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  async function goTo(x: number, y: number) {
    const { bounds, centerX, centerY, zoom } = await state();
    const px = bounds.x + bounds.width / 2 + (x - centerX) * zoom;
    const py = bounds.y + bounds.height / 2 + (y - centerY) * zoom;
    if (touch) await page.touchscreen.tap(px, py);
    else await page.mouse.click(px, py);
    await expect(game).toHaveAttribute('data-mode', 'auto');
    await expect(game).toHaveAttribute('data-destination', 'found');
  }

  // Approcher hors du tablier. La rive arrête Milo même si le clavier est relâché tard.
  await goTo(1920, 1228);
  await expect(game).toHaveAttribute('data-mode', 'idle');
  expect((await state()).y).toBeLessThan(1248);
  await page.keyboard.down('ArrowRight');
  try {
    await expect(game).toHaveAttribute('data-mode', 'manual');
    // Bord ouest à 2528, demi-empreinte de 12.
    await expect.poll(async () => (await state()).x, { intervals: [60], timeout: 8500 }).toBeCloseTo(2516, 2);
    await expect.poll(async () => (await state()).centerX).toBeGreaterThan(2480);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await expect(game).toHaveAttribute('data-mode', 'idle');
  expect((await state()).x).toBeCloseTo(2516, 2);

  // Observer avant le clic pour ne perdre aucun relevé entre deux appels Playwright.
  await game.evaluate(element => {
    const observer = new MutationObserver(() => {
      const { playerX, playerY, mode } = element.dataset;
      const x = Number(playerX), y = Number(playerY);
      if (mode === 'auto' && x > 2528 && x < 2752 && Math.abs(y - 1264) <= 8) {
        element.dataset.testBridgeCrossing = 'true';
        observer.disconnect();
      }
    });
    observer.observe(element, { attributes: true, attributeFilter: ['data-player-x', 'data-player-y', 'data-mode'] });
  });
  await goTo(2816, 1264);
  await expect(game).toHaveAttribute('data-test-bridge-crossing', 'true', { timeout: 8500 });
  await expect(game).toHaveAttribute('data-mode', 'idle');
  const end = await state();
  expect(end.x).toBeGreaterThan(2752);
  expect(end.x).toBeCloseTo(end.targetX, 2);
  expect(end.y).toBeCloseTo(end.targetY, 2);
  expect(Math.abs(end.y - 1264)).toBeLessThanOrEqual(1);
});
