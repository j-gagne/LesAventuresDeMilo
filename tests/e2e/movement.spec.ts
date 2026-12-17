import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

async function state(page: Page) {
  return page.locator('#game').evaluate((element) => ({
    x: Number(element.dataset.playerX), y: Number(element.dataset.playerY),
    cameraX: Number(element.dataset.cameraX), cameraY: Number(element.dataset.cameraY),
    zoom: Number(element.dataset.zoom), mode: element.dataset.mode,
  }));
}
async function tapWorld(page: Page, x: number, y: number) {
  const current = await state(page);
  const box = (await page.locator('#game').boundingBox())!;
  await page.mouse.click(box.x + (x - current.cameraX) * current.zoom, box.y + (y - current.cameraY) * current.zoom);
}
async function boot(page: Page, debug = false) {
  await page.goto(debug ? './?map=movement-test&debug=1' : './?map=movement-test');
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'ready');
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'idle');
}
async function stationary(page: Page) {
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'idle');
  const before = await state(page);
  await page.waitForTimeout(300);
  const after = await state(page);
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(0.01);
}

test('clavier, collisions et glissement le long du mur', async ({ page }) => {
  await boot(page);
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await state(page)).x).toBeGreaterThan(500);
  await page.waitForTimeout(200);
  expect((await state(page)).x).toBeLessThanOrEqual(508);
  await page.keyboard.down('ArrowDown');
  await expect.poll(async () => (await state(page)).y).toBeGreaterThan(370);
  expect((await state(page)).x).toBeLessThanOrEqual(508);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('ArrowDown');
  await stationary(page);
  expect(await page.evaluate(() => ({ x: scrollX, y: scrollY }))).toEqual({ x: 0, y: 0 });
});

test('tap contourne un mur puis atteint précisément la destination', async ({ page }) => {
  await boot(page);
  await tapWorld(page, 640, 320);
  await expect(page.locator('#game')).toHaveAttribute('data-destination', 'found');
  await expect(page.locator('#game')).toHaveAttribute('data-destination-x', '640.000');
  await expect(page.locator('#game')).toHaveAttribute('data-destination-y', '320.000');
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'auto');
  await expect.poll(async () => {
    const current = await state(page);
    return Math.hypot(current.x - 640, current.y - 320);
  }, { timeout: 10000 }).toBeLessThan(1);
  await stationary(page);
});

test('contact au centre du joystick annule immédiatement le trajet', async ({ page }) => {
  await boot(page);
  await tapWorld(page, 640, 320);
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'auto');
  const box = (await page.locator('#joystick').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await stationary(page);
  await page.mouse.move(box.x + box.width + 60, box.y + box.height / 2);
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'manual');
  await page.mouse.up();
  await stationary(page);
});

test('touchers simultanés conservent le propriétaire du joystick', async ({ page, browserName }) => {
  await boot(page, true);
  // Fermer le panneau conserve le bouton technique du second contact.
  await page.locator('#diagnostics-toggle').click();
  const stick = (await page.locator('#joystick').boundingBox())!;
  const button = (await page.locator('#touch-probe').boundingBox())!;
  const first = { x: stick.x + stick.width - 15, y: stick.y + stick.height / 2, id: 1 };
  const second = { x: button.x + 20, y: button.y + 20, id: 2 };
  if (browserName === 'chromium') {
    // Deux contacts tactiles natifs via CDP, pas deux clics successifs.
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] });
    await expect(page.locator('#game')).toHaveAttribute('data-mode', 'manual');
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first, second] });
    await expect(page.locator('#touch-probe')).toHaveText('Touchers : 1');
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [second] });
    await expect(page.locator('#joystick')).toHaveAttribute('data-active', 'true');
    await expect(page.locator('#game')).toHaveAttribute('data-mode', 'manual');
    const competing = { x: stick.x + 15, y: first.y, id: 3 };
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first, competing] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [competing] });
    await expect(page.locator('#joystick')).toHaveAttribute('data-active', 'true');
    await expect(page.locator('#game')).toHaveAttribute('data-facing', 'east');
    await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await session.detach();
  } else {
    // WebKit Playwright ne fournit pas d'injection multitouch native : propriétaire
    // réel et événements du second contact. L'essai physique reste obligatoire.
    await page.mouse.move(first.x, first.y);
    await page.mouse.down();
    await expect(page.locator('#game')).toHaveAttribute('data-mode', 'manual');
    await page.locator('#joystick').dispatchEvent('pointerdown', { pointerId: 99, button: 0, clientX: first.x - 80, clientY: first.y });
    await page.locator('#touch-probe').dispatchEvent('pointerdown', { pointerId: 99, pointerType: 'touch' });
    await page.locator('#joystick').dispatchEvent('pointerup', { pointerId: 99 });
    await expect(page.locator('#touch-probe')).toHaveText('Touchers : 1');
    await expect(page.locator('#joystick')).toHaveAttribute('data-active', 'true');
    await expect(page.locator('#game')).toHaveAttribute('data-mode', 'manual');
    await page.mouse.up();
  }
  await stationary(page);
  expect(await page.evaluate(() => visualViewport?.scale)).toBe(1);
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('');
});

test('focus, répétition clavier et rotation ne relancent pas le déplacement', async ({ page }) => {
  await boot(page);
  await page.keyboard.down('KeyD');
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'manual');
  await page.evaluate(() => { window.dispatchEvent(new Event('blur')); window.dispatchEvent(new Event('focus')); });
  await page.keyboard.down('KeyD'); // répétition d'une touche encore physiquement tenue
  await stationary(page);
  await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyS');
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'manual');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#game')).toHaveAttribute('data-suspended', 'true');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator('#game')).toHaveAttribute('data-suspended', 'false');
  await page.keyboard.up('KeyS');
  await stationary(page);
});

test('caméra suit le personnage et reste bornée après redimensionnement', async ({ page }) => {
  await boot(page);
  // Un trajet vertical libre, assez long pour dépasser la hauteur de l'écran.
  await tapWorld(page, 435, 320);
  await expect.poll(async () => (await state(page)).x).toBeGreaterThan(434);
  await stationary(page);
  await page.keyboard.down('KeyS');
  await expect.poll(async () => (await state(page)).y, { timeout: 7000 }).toBeGreaterThan(1000);
  await page.keyboard.up('KeyS');
  await expect.poll(async () => (await state(page)).cameraY).toBeGreaterThan(100);
  await page.setViewportSize({ width: 900, height: 500 });
  await stationary(page);
  const current = await state(page);
  expect(current.cameraX).toBeGreaterThanOrEqual(0);
  expect(current.cameraY).toBeGreaterThanOrEqual(0);
  expect(current.y - current.cameraY).toBeGreaterThan(0);
  expect(current.y - current.cameraY).toBeLessThan(500);
});

test('diagnostic lisible, cible ajustée et remise à zéro sans stockage', async ({ page }) => {
  await boot(page, true);
  await expect(page.locator('#performance-values')).toContainText('FPS récents');
  await page.locator('#diagnostics-toggle').click();
  await tapWorld(page, 535, 320);
  await expect(page.locator('#game')).toHaveAttribute('data-destination', 'adjusted');
  await expect(page.locator('#destination-feedback')).toHaveText('Je peux aller ici.');
  await page.keyboard.press('Escape');
  await page.locator('#diagnostics-toggle').click();
  await expect(page.locator('#performance-values')).toContainText('Recherches : 1');
  await page.locator('#reset-metrics').click();
  await expect(page.locator('#performance-values')).toContainText('Recherches : 0');
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('un glissement sur le terrain ne devient pas une destination', async ({ page }) => {
  await boot(page);
  await page.mouse.move(300, 200);
  await page.mouse.down();
  await page.mouse.move(400, 210, { steps: 4 });
  await page.mouse.up();
  await stationary(page);
  expect((await state(page)).x).toBe(320);
});

test('les touches WASD et ZQSD commandent toutes les directions attendues', async ({ page }) => {
  await boot(page);
  for (const [key, axis, sign] of [['KeyW', 'y', -1], ['KeyZ', 'y', -1], ['KeyS', 'y', 1], ['KeyA', 'x', -1], ['KeyQ', 'x', -1], ['KeyD', 'x', 1]] as const) {
    const before = await state(page);
    await page.keyboard.down(key);
    await expect.poll(async () => ((await state(page))[axis] - before[axis]) * sign, { intervals: [50] }).toBeGreaterThan(12);
    await page.keyboard.up(key);
    await expect(page.locator('#game')).toHaveAttribute('data-mode', 'idle');
  }
});

test('perte de capture et cycle pagehide/pageshow annulent les commandes', async ({ page }) => {
  await boot(page);
  await page.locator('#joystick').evaluate((element) => {
    element.addEventListener('pointerdown', (event) => { element.dataset.testPointer = String((event as PointerEvent).pointerId); }, { once: true });
    element.addEventListener('gotpointercapture', () => { element.dataset.testCapture = 'got'; }, { once: true });
  });
  const box = (await page.locator('#joystick').boundingBox())!;
  await page.mouse.move(box.x + box.width - 15, box.y + box.height / 2);
  await page.mouse.down();
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'manual');
  await page.mouse.move(box.x + box.width - 12, box.y + box.height / 2);
  await expect(page.locator('#joystick')).toHaveAttribute('data-test-capture', 'got');
  await page.locator('#joystick').evaluate((element) => element.releasePointerCapture(Number(element.dataset.testPointer)));
  // Un mouvement natif déclenche la livraison de lostpointercapture.
  await page.mouse.move(box.x + box.width - 10, box.y + box.height / 2);
  await stationary(page);
  await page.mouse.up();
  await tapWorld(page, 640, 320);
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'auto');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await expect(page.locator('#game')).toHaveAttribute('data-suspended', 'true');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await stationary(page);
});

test('une nouvelle destination remplace le trajet précédent', async ({ page }) => {
  await boot(page);
  await tapWorld(page, 640, 320);
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'auto');
  await tapWorld(page, 400, 280);
  // La caméra continue de suivre pendant le geste : la cible exacte est celle
  // enregistrée au pointerdown, pas une ancienne observation du scroll.
  const destination = await page.locator('#game').evaluate((element) => ({ x: Number(element.dataset.destinationX), y: Number(element.dataset.destinationY) }));
  expect(Math.hypot(destination.x - 400, destination.y - 280)).toBeLessThan(25);
  await expect.poll(async () => {
    const current = await state(page);
    return Math.hypot(current.x - destination.x, current.y - destination.y);
  }).toBeLessThan(1);
  await stationary(page);
});

test('une destination isolée donne un retour simple sans mouvement', async ({ page }) => {
  await boot(page);
  await tapWorld(page, 435, 140);
  await expect.poll(async () => (await state(page)).y).toBeLessThan(141);
  await stationary(page);
  await page.keyboard.down('KeyD');
  await expect.poll(async () => (await state(page)).x, { timeout: 8000, intervals: [50] }).toBeGreaterThan(1290);
  await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyS');
  await expect.poll(async () => (await state(page)).y, { timeout: 4000, intervals: [50] }).toBeGreaterThan(415);
  await page.keyboard.up('KeyS');
  await stationary(page);
  await tapWorld(page, 1660, 420);
  await expect(page.locator('#game')).toHaveAttribute('data-destination', 'unreachable');
  await expect(page.locator('#destination-feedback')).toHaveText('Essaie un autre endroit.');
  await stationary(page);
});

test('un blocage de frame annule la commande sans rattrapage incontrôlé', async ({ page }) => {
  await boot(page);
  await page.keyboard.down('KeyD');
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'manual');
  await page.evaluate(() => {
    const end = performance.now() + 350;
    while (performance.now() < end) { /* Interruption volontaire du thread principal. */ }
  });
  await stationary(page);
  await page.keyboard.down('KeyD');
  await stationary(page);
  await page.keyboard.up('KeyD');
});

test('une notification de reprise sans interruption ne supprime pas une nouvelle commande', async ({ page }) => {
  await boot(page);
  await page.keyboard.down('KeyD');
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'manual');
  await page.evaluate(() => {
    window.dispatchEvent(new Event('focus'));
    window.dispatchEvent(new PageTransitionEvent('pageshow'));
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(async () => (await state(page)).x).toBeGreaterThan(400);
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'manual');
  await page.keyboard.up('KeyD');
  await stationary(page);
});
