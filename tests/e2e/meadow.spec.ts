import { expect, test } from './fixtures';
import { localProgram, savedGame, solve } from './adventure';

test.use({ viewport: {width:844,height:390}, hasTouch:true });

test('prairie, cueillette tactile, défi repris après abandon et gain unique au village', async ({page},info) => {
  test.setTimeout(90000);
  await localProgram(page);
  await page.goto('./?debug=1');
  const game = page.locator('#game');
  const toggle = page.locator('#diagnostics-toggle');
  const tool = page.locator('#tool');
  await page.locator('#profile-button').waitFor();
  await page.getByRole('button',{name:'Prairie sauvage'}).tap();
  await expect(game).toHaveAttribute('data-map','prairie-sauvage',{timeout:15000});
  await expect(game).toHaveAttribute('data-suspended','false');
  await toggle.tap();
  await expect.poll(async () => (await savedGame(page)).adventure!.flags['meadow.orchard-east']).toBe(true);
  await info.attach('verger',{body:await page.screenshot(),contentType:'image/png'});
  const position = await game.evaluate(el => ({
    x:20*32-Number(el.dataset.cameraX), y:55*32-90-Number(el.dataset.cameraY),
  }));
  await game.locator('canvas').tap({position});
  await expect(tool).toHaveText('Cueillir',{timeout:10000});
  await expect(game).toHaveAttribute('data-mode','idle');
  await tool.tap();
  await expect(page.locator('#challenge')).toBeVisible();
  const ticket = (await savedGame(page)).adventure!.pending['meadow.orchard-east'];
  expect(ticket).toBeDefined();
  await page.locator('#challenge').getByText('Quitter').tap();
  await expect(tool).toHaveText('Défi');
  expect((await savedGame(page)).inventory.apple).toBeUndefined();
  await page.reload();
  await expect(game).toHaveAttribute('data-map','prairie-sauvage',{timeout:15000});
  await toggle.tap();
  await expect(tool).toHaveText('Défi');
  await tool.tap();
  await expect(page.locator('#challenge')).toBeVisible();
  expect((await savedGame(page)).adventure!.pending['meadow.orchard-east']).toEqual(ticket);
  await solve(page);
  await expect.poll(async () => (await savedGame(page)).inventory.apple).toBe(2);
  await expect(tool).toBeHidden();
  await expect(game).toHaveAttribute('data-suspended','false');
  await toggle.tap();
  await page.getByRole('button',{name:'Retour au village'}).tap();
  await expect(game).toHaveAttribute('data-map','erables-village',{timeout:15000});
  await expect(page.locator('#profile-button')).toBeVisible();
  expect((await savedGame(page)).inventory.apple).toBe(2);
});

test('prairie, marche vers le moulin et rotation des ailes', async ({page},info) => {
  test.setTimeout(60000);
  await page.goto('./?debug=1');
  await page.locator('#profile-button').waitFor();
  const game = page.locator('#game');
  await page.getByRole('button',{name:'Prairie sauvage'}).tap();
  await expect(game).toHaveAttribute('data-map','prairie-sauvage',{timeout:15000});
  await expect(game).toHaveAttribute('data-suspended','false');
  await expect.poll(async () => (await savedGame(page)).adventure!.flags['meadow.mill']).toBe(true);
  await page.getByLabel('Sentiers de la zone').selectOption('moulin à vent');
  await page.locator('#diagnostics-toggle').tap();
  await expect(game).toHaveAttribute('data-player-y','976.000',{timeout:25000});
  await expect(game).toHaveAttribute('data-mode','idle');
  await info.attach('moulin',{body:await page.screenshot(),contentType:'image/png'});
  const clip = await game.evaluate(el => ({
    x:Math.round(22*32-Number(el.dataset.cameraX))+36,
    y:Math.round(39*32-275-Number(el.dataset.cameraY))-120,width:130,height:200,
  }));
  const first = await page.screenshot({clip});
  await expect.poll(async () => (await page.screenshot({clip})).equals(first)).toBe(false);
});
