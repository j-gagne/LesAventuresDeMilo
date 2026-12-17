import { test, expect } from './fixtures';

test('démarre le terrain temporaire avec un vrai contexte WebGL et le manifeste local', async ({ page }) => {
  // Capturer exactement la publication de ready, avant qu'une frame ultérieure
  // puisse masquer des coordonnées initiales hors des bornes de la carte.
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const game = document.querySelector<HTMLElement>('#game');
      if (game?.dataset.state !== 'ready') return;
      game.dataset.testReadyCamera = JSON.stringify({
        x: Number(game.dataset.cameraX), y: Number(game.dataset.cameraY),
        width: game.clientWidth, height: game.clientHeight,
      });
      observer.disconnect();
    });
    observer.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state'] });
  });
  const manifestResponse = page.waitForResponse((response) => response.url().endsWith('/assets/manifest.json'));
  await page.goto('./?map=movement-test');
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'ready');
  const initialCamera = JSON.parse((await page.locator('#game').getAttribute('data-test-ready-camera'))!) as { x: number; y: number; width: number; height: number };
  expect(initialCamera.x).toBe(Math.max(0, 320 - initialCamera.width / 2));
  expect(initialCamera.y).toBe(Math.max(0, 320 - initialCamera.height / 2));
  await expect(page.locator('#game')).toHaveAttribute('data-renderer', 'webgl');
  await expect(page.locator('#game canvas')).toHaveCount(1);
  await expect(page.locator('#boot-status')).toHaveText('Le terrain est prêt.');
  await expect(page).toHaveTitle('Les aventures de Milo');
  expect((await manifestResponse).status()).toBe(200);
  expect(await page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    return gl !== null && !gl.isContextLost() && gl.drawingBufferWidth > 0 && gl.drawingBufferHeight > 0;
  })).toBe(true);
});

test('adapte le canvas aux formats et aux rotations sans débordement', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'ready');

  for (const viewport of [
    { width: 667, height: 375 },
    { width: 844, height: 390 },
    { width: 1024, height: 768 },
    { width: 1280, height: 720 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
      const parent = canvas.parentElement;
      return parent !== null && Math.abs(canvas.width - parent.clientWidth) <= 1 && Math.abs(canvas.height - parent.clientHeight) <= 1;
    })).toBe(true);
    await expect(page.locator('#game canvas')).toHaveCount(1);
    await expect(page.locator('.orientation-message')).toBeVisible({ visible: viewport.height > viewport.width });
    expect(await page.evaluate(() => ({
      horizontal: document.documentElement.scrollWidth > window.innerWidth,
      vertical: document.documentElement.scrollHeight > window.innerHeight,
    }))).toEqual({ horizontal: false, vertical: false });
  }
});

test('redémarre proprement après rechargement sans stockage ni service worker', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'ready');
  await page.reload();
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'ready');
  await expect(page.locator('#game canvas')).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  expect(await page.evaluate(async () => {
    return 'serviceWorker' in navigator ? (await navigator.serviceWorker.getRegistrations()).length : 0;
  })).toBe(0);
});
