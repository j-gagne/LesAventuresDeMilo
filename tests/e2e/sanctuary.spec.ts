import { expect, test } from './fixtures';
import { savedGame } from './adventure';
import { sanctuaryPlaces, sanctuaryWorld } from '../../src/content/maps/sanctuary';

test.use({ viewport: { width:844, height:390 }, hasTouch:true });

test('sanctuaire, bassin, racines au toucher, canopée, reprise et retour au village',async ({page},info)=>{
  test.setTimeout(150000);
  const game=page.locator('#game');
  const toggle=page.locator('#diagnostics-toggle');
  const enter=page.getByRole('button',{name:'Sanctuaire secret'});
  const active=async () => {
    await expect(game).toHaveAttribute('data-map',sanctuaryWorld.id,{timeout:15000});
    await expect(game).toHaveAttribute('data-suspended','false');
  };
  await page.goto('./?debug=1');
  await page.locator('#profile-button').waitFor();
  await enter.tap();
  await active();
  await expect.poll(async ()=>(await savedGame(page)).adventure!.flags['sanctuary.entrance']).toBe(true);
  const walk=async (label:keyof typeof sanctuaryPlaces)=>{
    const destination=sanctuaryPlaces[label];
    if (label==='entre les racines') {
      const position=await game.evaluate((el,p)=>({
        x:p.x-Number(el.dataset.cameraX),y:p.y-Number(el.dataset.cameraY),
      }),destination);
      await game.locator('canvas').tap({position});
      // Le toucher est arrondi au pixel CSS, la caméra se déplace en sous-pixels.
      await expect.poll(async ()=>game.evaluate((el,p)=>Math.hypot(
        Number(el.dataset.playerX)-p.x,Number(el.dataset.playerY)-p.y,
      ),destination)).toBeLessThan(2);
    } else {
      await page.getByLabel('Sentiers de la zone').selectOption(label);
      await toggle.tap();
      await expect(game).toHaveAttribute('data-player-y',destination.y.toFixed(3),{timeout:35000});
      await expect(game).toHaveAttribute('data-player-x',destination.x.toFixed(3));
    }
    await expect(game).toHaveAttribute('data-mode','idle');
    await info.attach(label,{body:await page.screenshot(),contentType:'image/png'});
    if (label!=='arbre ancestral') await toggle.tap();
  };
  await walk('cascades');
  await walk('feuillage rose');
  await walk('arbre ancestral');
  await walk('entre les racines');
  await walk('sous la canopée');
  await page.reload();
  await active();
  await expect(game).toHaveAttribute('data-player-y',sanctuaryPlaces['sous la canopée'].y.toFixed(3));
  await walk('cercle de pierres');
  await walk('bassin cristallin');
  await page.getByRole('button',{name:'Retour au village'}).tap();
  await expect(game).toHaveAttribute('data-map','erables-village',{timeout:15000});
  await expect(enter).toBeVisible();
});
