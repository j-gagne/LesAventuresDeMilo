import { expect, test } from './fixtures';
import { savedGame } from './adventure';
import { chambers, ruinPlaces } from '../../src/content/maps/ruins';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('ruines, pont, place, escalier et passage secret au toucher avec reprise', async ({page},info) => {
  test.setTimeout(150000);
  const game = page.locator('#game');
  const toggle = page.locator('#diagnostics-toggle');
  await page.goto('./?debug=1');
  await page.locator('#profile-button').waitFor();
  await page.getByRole('button',{name:'Ruines oubliées'}).tap();
  await expect(game).toHaveAttribute('data-map','ruines-oubliees',{timeout:15000});
  await expect(game).toHaveAttribute('data-suspended','false');
  await expect.poll(async () => (await savedGame(page)).adventure!.flags['ruins.gate']).toBe(true);
  for (const label of ['pont sud','place des symboles','grand escalier','passage souterrain'] as const) {
    const {x,y} = ruinPlaces[label];
    await page.getByLabel('Sentiers de la zone').selectOption(label);
    await toggle.tap();
    await expect(game).toHaveAttribute('data-player-y',y.toFixed(3),{timeout:32000});
    await expect(game).toHaveAttribute('data-player-x',x.toFixed(3));
    await expect(game).toHaveAttribute('data-mode','idle');
    await info.attach(label,{body:await page.screenshot(),contentType:'image/png'});
    if (label !== 'passage souterrain') await toggle.tap();
  }
  const entrance = chambers[0]!.entrance;
  const position = await game.evaluate((el,p) => ({
    x:p.x-Number(el.dataset.cameraX), y:p.y-40-Number(el.dataset.cameraY),
  }), entrance);
  await game.locator('canvas').tap({position});
  const inside = async () => expect.poll(async () =>
    Number(await game.getAttribute('data-player-y'))).toBeLessThan(entrance.y-30);
  await inside();
  await expect(game).toHaveAttribute('data-mode','idle');
  await page.reload();
  await expect(game).toHaveAttribute('data-map','ruines-oubliees',{timeout:15000});
  await inside();
  await page.getByRole('button',{name:'Retour au village'}).tap();
  await expect(game).toHaveAttribute('data-map','erables-village',{timeout:15000});
});
