import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

async function boot(page: Page, debug = false) {
  await page.goto(debug ? './?map=movement-test&debug=1' : './?map=movement-test');
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'ready');
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'idle');
}
async function viewport(page: Page) {
  return page.evaluate(() => ({
    scale: visualViewport?.scale ?? 1, x: scrollX, y: scrollY,
    offsetX: visualViewport?.offsetLeft ?? 0, offsetY: visualViewport?.offsetTop ?? 0,
    cameraZoom: document.querySelector<HTMLElement>('#game')!.dataset.zoom,
  }));
}
async function pinch(page: Page, start: { x: number; y: number }[]) {
  const session = await page.context().newCDPSession(page);
  try {
    const points = start.map((point, id) => ({ ...point, id }));
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
    for (let step = 1; step <= 6; step++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: points.map((point, index) => ({ ...point, x: point.x + (index ? 1 : -1) * step * 14 })),
      });
      await page.waitForTimeout(30);
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(200);
  } finally { await session.detach(); }
}

test('viewport accessible et protection CSS couvrant marges, titre et portrait', async ({ page }) => {
  await boot(page);
  const content = await page.locator('meta[name="viewport"]').getAttribute('content');
  expect(content).toContain('width=device-width');
  expect(content).toContain('initial-scale=1');
  expect(content).not.toMatch(/user-scalable\s*=\s*no|maximum-scale|minimum-scale/);
  expect(await page.locator('#app').evaluate((element) => ({
    touch: getComputedStyle(element).touchAction,
    select: getComputedStyle(element).userSelect,
  }))).toEqual({ touch: 'none', select: 'none' });
  const overscroll = await page.locator('#app').evaluate((element) => ({
    supported: CSS.supports('overscroll-behavior', 'none'),
    value: getComputedStyle(element).getPropertyValue('overscroll-behavior'),
  }));
  // Le port WebKit Windows n'expose pas cette propriété : la protection tactile
  // non passive est également testée et ne dépend pas de sa disponibilité.
  if (overscroll.supported) expect(overscroll.value).toBe('none');
  expect(await page.locator('#diagnostics').evaluate((element) => ({
    insideGame: !!element.closest('#app'), touch: getComputedStyle(element).touchAction,
  }))).toEqual({ insideGame: false, touch: 'auto' });
  expect(await page.locator('body').evaluate((element) => getComputedStyle(element).touchAction)).toBe('auto');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.orientation-message')).toBeVisible();
  expect(await page.locator('.orientation-message').evaluate((element) => !!element.closest('#app'))).toBe(true);
});

test('annule les événements Safari du jeu sans bloquer propagation, UI ni contenu extérieur', async ({ page }) => {
  await boot(page, true);
  const result = await page.evaluate(() => {
    const app = document.querySelector<HTMLElement>('#app')!;
    const outside = document.createElement('p');
    outside.textContent = 'Texte accessible hors du jeu';
    document.body.append(outside);
    const events = ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart', 'dragstart', 'wheel'];
    const dispatch = (target: EventTarget, name: string, cancelable = true) => {
      const event = new Event(name, { bubbles: true, cancelable });
      if (name.startsWith('touch')) Object.defineProperties(event, { touches: { value: [] }, changedTouches: { value: [{ target }] } });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    let propagated = false;
    app.addEventListener('touchmove', () => { propagated = true; }, { once: true });
    const game = events.map((name) => dispatch(app, name));
    const external = events.map((name) => dispatch(outside, name));
    const nonCancelable = dispatch(app, 'touchmove', false);
    const selection = getComputedStyle(outside).userSelect;
    const button = document.querySelector<HTMLButtonElement>('#diagnostics-toggle')!;
    const uiTouch = dispatch(button, 'touchstart');
    outside.remove();
    return { game, external, propagated, nonCancelable, selection, uiTouch };
  });
  expect(result.game.every(Boolean)).toBe(true);
  expect(result.external.some(Boolean)).toBe(false);
  expect(result.propagated).toBe(true);
  expect(result.nonCancelable).toBe(false);
  expect(result.selection).not.toBe('none');
  expect(result.uiTouch).toBe(false);
});

test('les gestes Safari adressés au document restent protégés pendant un contact mixte', async ({ page }) => {
  await boot(page);
  const result = await page.evaluate(() => {
    const game = document.querySelector('#joystick')!;
    const ui = document.querySelector('#touch-probe')!;
    const touch = (target: Element, name: string, active: Element[], changed: Element[]) => {
      const event = new Event(name, { bubbles: true, cancelable: true });
      Object.defineProperties(event, {
        touches: { value: active.map((item) => ({ target: item })) },
        changedTouches: { value: changed.map((item) => ({ target: item })) },
      });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const gesture = (name: string) => {
      const event = new Event(name, { bubbles: true, cancelable: true });
      document.dispatchEvent(event);
      return event.defaultPrevented;
    };
    return [
      touch(game, 'touchstart', [game], [game]),
      touch(ui, 'touchstart', [game, ui], [ui]),
      gesture('gesturestart'),
      touch(game, 'touchmove', [game, ui], [game]),
      gesture('gesturechange'),
      touch(game, 'touchend', [ui], [game]),
      gesture('gestureend'),
      touch(ui, 'touchend', [], [ui]),
      gesture('gesturestart'), gesture('gestureend'),
    ];
  });
  expect(result).toEqual([true, true, true, true, true, true, true, false, false, false]);
});

test('doubles taps natifs sans zoom et boutons du diagnostic toujours accessibles', async ({ page }) => {
  await boot(page, true);
  await page.touchscreen.tap(785, 34); // Le bouton conserve un vrai clic tactile.
  await expect(page.locator('#diagnostics')).toBeHidden();
  const cameraY = Number(await page.locator('#game').getAttribute('data-camera-y'));
  await page.touchscreen.tap(400, 320 - cameraY);
  await expect(page.locator('#game')).toHaveAttribute('data-destination', 'found');
  await expect.poll(async () => Number(await page.locator('#game').getAttribute('data-player-x'))).toBeCloseTo(400, 0);
  const initial = await viewport(page);
  // Marge, titre, terrain et joystick : aucun trou dans la protection du conteneur.
  await page.locator('#app').evaluate((element) => { element.style.padding = '8px'; });
  for (const point of [{ x: 3, y: 200 }, { x: 230, y: 30 }, { x: 370, y: 180 }, { x: 88, y: 302 }]) {
    for (let i = 0; i < 3; i++) await page.touchscreen.tap(point.x, point.y);
  }
  await expect.poll(() => viewport(page)).toEqual(initial);
  const joystick = (await page.locator('#joystick').boundingBox())!;
  await page.touchscreen.tap(joystick.x + joystick.width / 2, joystick.y + joystick.height / 2);
  await expect(page.locator('#game')).toHaveAttribute('data-mode', 'idle');
  await page.touchscreen.tap(785, 34);
  await expect(page.locator('#diagnostics')).toBeVisible();
  await expect(page.locator('#performance-values')).toContainText('Zoom page : 1.00× · caméra : 1.00×');
});

test.describe('défilement par molette', () => {
// Playwright ne sait injecter la molette WebKit qu'en mode ordinateur.
test.use({ isMobile: false });
test('défilement du jeu bloqué et panneau de diagnostic défilable', async ({ page, browserName }) => {
  await boot(page, true);
  await page.locator('#diagnostics-toggle').click();
  const initial = await viewport(page);
  if (browserName === 'chromium') {
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: 250, id: 1 }] });
      for (let step = 1; step <= 5; step++) {
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 300, y: 250 - step * 25, id: 1 }] });
        await page.waitForTimeout(30);
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally { await session.detach(); }
  }
  await page.mouse.move(300, 180);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(150);
  expect(await viewport(page)).toEqual(initial);
  await page.locator('#diagnostics-toggle').click();
  await page.locator('#diagnostics').evaluate((element) => { element.style.maxHeight = '150px'; });
  const panel = (await page.locator('#diagnostics').boundingBox())!;
  await page.mouse.move(panel.x + 50, panel.y + 90);
  await page.mouse.wheel(0, 250);
  await expect.poll(() => page.locator('#diagnostics').evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect((await viewport(page)).y).toBe(0);
});
});

test('pincement de jeu bloqué et zoom extérieur conservé : Chromium natif, WebKit synthétique', async ({ page, browserName }) => {
  await boot(page);
  if (browserName === 'chromium') {
    const initial = await viewport(page);
    await pinch(page, [{ x: 280, y: 180 }, { x: 400, y: 180 }]);
    expect(await viewport(page)).toEqual(initial);
    await pinch(page, [{ x: 88, y: 302 }, { x: 300, y: 260 }]);
    expect(await viewport(page)).toEqual(initial);
    await expect(page.locator('#joystick')).toHaveAttribute('data-active', 'false');
    // Témoin positif : le même geste doit effectivement zoomer hors du jeu.
    await page.evaluate(() => {
      const external = document.createElement('div');
      external.style.cssText = 'position:fixed;inset:0;z-index:100;background:white;touch-action:auto';
      document.body.append(external);
    });
    await pinch(page, [{ x: 280, y: 180 }, { x: 400, y: 180 }]);
    await expect.poll(async () => (await viewport(page)).scale).toBeGreaterThan(1.1);
  } else {
    // Playwright WebKit ne simule pas le pincement natif iOS : vérification du garde-fou.
    expect(await page.locator('#app').evaluate((element) => {
      const event = new Event('gesturechange', { bubbles: true, cancelable: true });
      element.dispatchEvent(event);
      return event.defaultPrevented;
    })).toBe(true);
    expect(await page.locator('#diagnostics').evaluate((element) => {
      const event = new Event('gesturechange', { bubbles: true, cancelable: true });
      element.dispatchEvent(event);
      return event.defaultPrevented;
    })).toBe(false);
  }
});
