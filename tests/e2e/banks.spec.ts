import { expect, test } from './fixtures';
import { localProgram, savedGame } from './adventure';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('berges, hache au toucher, défi obligatoire et retour sans gain après abandon', async ({page}, info) => {
  test.setTimeout(90000);
  await localProgram(page);
  await page.goto('./?debug=1');
  const game = page.locator('#game');
  const toggle = page.locator('#diagnostics-toggle');
  await toggle.tap();
  await expect(page.locator('#talk')).toContainText('Za');
  await page.locator('#talk').tap();
  await expect(page.locator('#resident-message')).toContainText('hache');
  await page.locator('#greeting').getByRole('button',{name:'Au revoir !'}).tap();
  await expect(game).toHaveAttribute('data-suspended','false');
  await toggle.tap();
  await page.getByRole('button',{name:'Berges de la rivière'}).tap();
  await expect(game).toHaveAttribute('data-map','berges-riviere',{timeout:15000});
  await expect(game).toHaveAttribute('data-suspended','false');
  await toggle.tap();
  await expect.poll(async () => (await savedGame(page)).adventure!.flags['banks.beach']).toBe(true);
  await info.attach('plage',{body:await page.screenshot(),contentType:'image/png'});
  const position = await game.evaluate(el => ({
    x: 10*32 - Number(el.dataset.cameraX), y: 70*32 - 8 - Number(el.dataset.cameraY),
  }));
  await game.locator('canvas').tap({position});
  const tool = page.locator('#tool');
  await expect(tool).toBeVisible({timeout:10000});
  await expect(game).toHaveAttribute('data-mode','idle');
  await tool.tap();
  await expect(tool).toHaveText('Couper 1/3');
  await tool.tap();
  await expect(tool).toHaveText('Couper 2/3');
  await tool.tap();
  await expect(page.locator('#challenge')).toBeVisible();
  const ticket = (await savedGame(page)).adventure!.pending['banks.beach'];
  expect(ticket).toBeDefined();
  await page.locator('#challenge').getByText('Quitter').tap();
  await expect(tool).toHaveText('Défi');
  await page.reload();
  await expect(game).toHaveAttribute('data-map','berges-riviere',{timeout:15000});
  await expect(tool).toHaveText('Défi');
  await page.getByRole('button',{name:'Retour au village'}).tap();
  await expect(game).toHaveAttribute('data-map','erables-village',{timeout:15000});
  await expect(page.locator('#profile-button')).toBeVisible();
  const save = await savedGame(page);
  expect(save.adventure!.pending['banks.beach']).toEqual(ticket);
  expect(save.inventory.log).toBeUndefined();
});

test('berges, marche vers le quai, le moulin et la cascade animée', async ({page},info) => {
  test.setTimeout(120000);
  await page.goto('./?debug=1');
  const game = page.locator('#game');
  await page.locator('#profile-button').waitFor();
  await page.getByRole('button',{name:'Berges de la rivière'}).tap();
  await expect(game).toHaveAttribute('data-map','berges-riviere',{timeout:15000});
  await expect(game).toHaveAttribute('data-suspended','false');
  await expect.poll(async () => (await savedGame(page)).adventure!.flags['banks.quay']).toBe(true);
  const toggle = page.locator('#diagnostics-toggle');
  for (const [label, x, y] of [['quai ouest',21,76],['moulin à eau',18,49],['grande cascade',45,31]] as const) {
    await page.getByLabel('Sentiers de la zone').selectOption(label);
    await toggle.tap();
    await expect(game).toHaveAttribute('data-player-y',(y*32).toFixed(3),{timeout:30000});
    await expect(game).toHaveAttribute('data-player-x',(x*32).toFixed(3));
    await expect(game).toHaveAttribute('data-mode','idle');
    await info.attach(label,{body:await page.screenshot(),contentType:'image/png'});
    if (label !== 'grande cascade') await toggle.tap();
  }
  const clip = await game.evaluate(el => ({
    x: Math.round(52*32-Number(el.dataset.cameraX))-40,
    y: Math.round(29*32-Number(el.dataset.cameraY))-30, width:80, height:80,
  }));
  const first = await page.screenshot({clip});
  await expect.poll(async () => (await page.screenshot({clip})).equals(first)).toBe(false);
});
