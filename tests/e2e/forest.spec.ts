import { expect, test } from './fixtures';
import { localProgram, savedGame, solve } from './adventure';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('forêt en debug, récolte tactile, reprise et retour au village', async ({ page }, info) => {
  test.setTimeout(90000);
  await localProgram(page);
  await page.goto('./?debug=1');
  const game = page.locator('#game');
  const toggle = page.locator('#diagnostics-toggle');
  const forest = async () => {
    await expect(game).toHaveAttribute('data-map','foret-erables',{timeout:15000});
    await expect(game).toHaveAttribute('data-suspended','false');
    await expect(page.locator('#zone-transition')).toBeHidden();
    await toggle.tap();
  };
  await toggle.tap();
  await expect(page.locator('#talk')).toContainText('Za');
  await page.locator('#talk').tap();
  await expect(page.locator('#resident-message')).toContainText('hache');
  await page.locator('#greeting').getByRole('button',{name:'Au revoir !'}).tap();
  await expect(game).toHaveAttribute('data-suspended','false');
  await toggle.tap();
  await page.getByRole('button',{name:'Forêt des Érables'}).tap();
  await forest();
  await expect.poll(async () => (await savedGame(page)).adventure!.flags['forest.entry-maple']).toBeDefined();
  await info.attach('entrée', {body:await page.screenshot(),contentType:'image/png'});
  const position = await game.evaluate(el => ({
    x: 46*32 - Number(el.dataset.cameraX), y: 94*32 - 8 - Number(el.dataset.cameraY),
  }));
  await game.locator('canvas').tap({position});
  const tool = page.locator('#tool');
  await expect(tool).toBeVisible({timeout:10000});
  await expect(game).toHaveAttribute('data-mode','idle');
  await tool.tap();
  await expect(tool).toHaveText('Couper 1/3');
  await page.reload();
  await forest();
  await expect(tool).toHaveText('Couper 1/3');
  await tool.tap();
  await expect(tool).toHaveText('Couper 2/3');
  const gated = (await savedGame(page)).adventure!.flags['forest.entry-maple'];
  await tool.tap();
  if (gated) await solve(page);
  await expect.poll(async () => (await savedGame(page)).inventory.log).toBe(gated ? 4 : 2);
  await expect(game).toHaveAttribute('data-suspended','false');
  await expect(game.locator('canvas')).toHaveAttribute('data-milo-animation',/idle/);
  await page.locator('#bag-open').tap();
  await expect(page.locator('#bag')).toBeVisible();
  await page.locator('#bag form button').tap();
  await expect(game).toHaveAttribute('data-suspended','false');
  await toggle.tap();
  await page.getByRole('button',{name:'Retour au village'}).tap();
  await expect(game).toHaveAttribute('data-map','erables-village',{timeout:15000});
  await expect(page.locator('#profile-button')).toBeVisible();
  expect((await savedGame(page)).inventory.log).toBe(gated ? 4 : 2);
});
