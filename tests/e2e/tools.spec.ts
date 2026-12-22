import { localProgram, savedGame, solve } from './adventure';
import { expect, test } from './fixtures';

test.use({ viewport: { width: 1280, height: 960 }, hasTouch: true });

test('Za offre la hache, approche tactile puis trois coups et ajout au sac', async ({ page }) => {
  // Deux chargements WebGL et trois animations complètes sur les runners sans GPU.
  test.setTimeout(60_000);
  await localProgram(page);
  await page.goto('./');
  const game = page.locator('#game');
  await expect(game).toHaveAttribute('data-state', 'ready');
  await expect(page.locator('#talk')).toContainText('Za');
  await page.locator('#talk').tap();
  await expect(page.locator('#resident-message')).toContainText('hache');
  await page.locator('#greeting').getByRole('button', { name: 'Au revoir !' }).tap();
  await expect(game).toHaveAttribute('data-suspended', 'false');
  const point = await game.evaluate(el => {
    const box = el.getBoundingClientRect();
    return { x: box.left + 1676 - Number(el.dataset.cameraX), y: box.top + 1680 - Number(el.dataset.cameraY) };
  });
  await page.touchscreen.tap(point.x, point.y);
  const button = page.locator('#tool');
  await expect(button).toBeVisible({ timeout: 10000 });
  await expect(game).toHaveAttribute('data-player-y', '1714.000');
  await expect(game).toHaveAttribute('data-mode', 'idle');
  const canvas = page.locator('canvas');
  // Garder la première orientation affichée, même si tap() rend la main après le coup.
  await canvas.evaluate(element => {
    const observer = new MutationObserver(() => {
      const animation = element.dataset.miloAnimation;
      if (!animation?.startsWith('milo.base.axe.')) return;
      element.dataset.testFirstAxe = animation;
      observer.disconnect();
    });
    observer.observe(element, { attributes: true, attributeFilter: ['data-milo-animation'] });
  });
  await button.tap();
  await expect(canvas).toHaveAttribute('data-test-first-axe', 'milo.base.axe.north');
  await expect(button).toHaveText('Couper 1/3');
  await page.keyboard.press('t');
  await expect(button).toHaveText('Couper 2/3');
  const gated = (await savedGame(page)).adventure!.flags['erables.maple.1676.1690'];
  await button.tap();
  if (gated) {
    await expect(page.locator('#challenge')).toBeVisible();
    expect((await savedGame(page)).inventory.log).toBeUndefined();
    await page.locator('#challenge').getByText('Quitter').tap();
    await expect(button).toHaveText('Défi');
    await button.tap();
    await solve(page);
    expect((await savedGame(page)).coins).toBe(3);
  } else await expect(page.locator('#pickup-feedback')).toHaveText('+2 Bûche · +1 Branches');
  await expect(button).toBeHidden();
  await page.reload();
  await page.locator('#gather').waitFor();
  await page.locator('#bag-open').tap();
  for (const name of [gated ? 'Bûche × 4' : 'Bûche × 2', gated ? 'Branches × 2' : 'Branches × 1', 'Hache × 1']) {
    await expect(page.locator('#bag-grid').getByRole('button', { name })).toBeVisible();
  }
});
