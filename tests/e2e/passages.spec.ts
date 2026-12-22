import { test, expect } from './fixtures';
import { savedGame } from './adventure';
import type { Page } from '@playwright/test';

test.use({ viewport:{width:844,height:390},hasTouch:true });
const village='erables-village';
const names:Record<string,string>={
  [village]:'Village des Érables','foret-erables':'Forêt des Érables','berges-riviere':'Berges de la rivière',
  'prairie-sauvage':'Prairie sauvage','ruines-oubliees':'Ruines oubliées','sanctuaire-secret':'Sanctuaire secret',
};
async function ready(page:Page,id:string,x?:number,y?:number) {
  const game=page.locator('#game');
  await expect(game).toHaveAttribute('data-map',id,{timeout:65000});
  await expect(game).toHaveAttribute('data-suspended','false');
  await expect(page.locator('#zone-transition')).not.toBeVisible();
  await expect(page.locator('#map-button')).toBeVisible();
  if (x!==undefined && y!==undefined) {
    await expect(game).toHaveAttribute('data-player-x',(32*x).toFixed(3));
    await expect(game).toHaveAttribute('data-player-y',(32*y).toFixed(3));
  }
}
async function map(page:Page,id:string) {
  await page.locator('#map-button').tap();
  await expect(page.locator('.map-side h2')).toHaveText(names[id]!);
  await expect(page.locator('.map-milo')).toHaveCount(1);
  await expect(page.locator('.map-plane canvas')).toBeVisible();
  const covered=await page.locator('.map-window').evaluate(view=>{
    const rect=view.getBoundingClientRect();
    const face=view.querySelector('.map-face')!.getBoundingClientRect();
    const zoom=view.querySelector('.map-zooms')!.getBoundingClientRect();
    return face.top<rect.top || face.bottom>rect.bottom ||
      (face.left<zoom.right && face.top<zoom.bottom && face.bottom>zoom.top);
  });
  expect(covered).toBe(false);
  await expect(page.locator('.map-person')).toHaveCount(id===village?10:0);
  if (id!==village) await expect(page.locator('[data-pin^="site."]').first()).toBeAttached();
}
async function go(page:Page,id:string) {
  await page.getByLabel('Destination',{exact:true}).selectOption('passage.'+id);
  await expect(page.locator('.map-info strong')).toHaveText(names[id]!);
  await expect(page.locator('.map-plane polyline')).toHaveAttribute('points',/,/);
  await page.getByRole('button',{name:'Y aller →'}).tap();
}

test('cartes locales, quatre allers-retours à pied et reprise des contrôles',async ({page},info)=>{
  test.setTimeout(240000);
  await page.goto('./?debug=1');
  await ready(page,village);
  const before=await savedGame(page);
  const toggle=page.locator('#diagnostics-toggle');
  await page.getByRole('button',{name:'Ouvrir tous les passages'}).tap();
  await toggle.tap();
  await map(page,village);
  const dimensions=await page.locator('.map-plane').boundingBox();
  await page.locator('.map-zooms').getByText('+',{exact:true}).tap();
  expect((await page.locator('.map-plane').boundingBox())!.width).toBeGreaterThan(dimensions!.width);
  for (const [id,x,y,rx,ry] of [
    ['foret-erables',52,94,54.5,9],['berges-riviere',89,52,8,39.5],
    ['prairie-sauvage',132,10,49,72],['ruines-oubliees',7,48,108,39.5],
  ] as const) {
    await expect(page.locator('.map-exit')).toHaveCount(4);
    await go(page,id);
    await ready(page,id,x,y);
    await toggle.tap();
    await map(page,id);
    await info.attach(id,{body:await page.screenshot(),contentType:'image/png'});
    if (id==='foret-erables') {
      await page.locator('#village-close').tap();
      await expect(page.locator('#game')).toHaveAttribute('data-suspended','false');
      const stick=(await page.locator('#joystick').boundingBox())!;
      await page.mouse.move(stick.x+stick.width/2,stick.y+stick.height*0.94);
      await page.mouse.down();
      try { await ready(page,village,rx,ry); } finally { await page.mouse.up(); }
    } else await go(page,village);
    await ready(page,village,rx,ry);
    await toggle.tap();
    await map(page,village);
  }
  const after=await savedGame(page);
  expect(after.inventory).toEqual(before.inventory);
  expect(after.journey).toEqual(before.journey);
  expect(after.adventure!.pending).toEqual(before.adventure!.pending);
  await expect(page.locator('#powers')).toHaveCount(1);
});

test('sanctuaire par la forêt, panneau tactile, reprise et verrouillage hors debug',async ({page},info)=>{
  test.setTimeout(145000);
  await page.goto('./?debug=1');
  await ready(page,village);
  await page.getByRole('button',{name:'Ouvrir tous les passages'}).tap();
  await page.getByRole('button',{name:'Forêt des Érables'}).tap();
  await ready(page,'foret-erables');
  await map(page,'foret-erables');
  await go(page,'sanctuaire-secret');
  await ready(page,'sanctuaire-secret',9,42);
  await page.locator('#diagnostics-toggle').tap();
  await info.attach('arrivée',{body:await page.screenshot(),contentType:'image/png'});
  await map(page,'sanctuaire-secret');
  await info.attach('sanctuaire',{body:await page.screenshot(),contentType:'image/png'});
  await page.reload();
  await ready(page,'sanctuaire-secret',9,42);
  await expect(page.getByRole('button',{name:'Ouvrir tous les passages'})).toHaveAttribute('aria-pressed','false');
  await page.locator('#diagnostics-toggle').tap();
  const game=page.locator('#game');
  const position=await game.evaluate(el=>({x:7*32-Number(el.dataset.cameraX),y:45*32+50-Number(el.dataset.cameraY)}));
  await game.locator('canvas').tap({position});
  await ready(page,'foret-erables',130,52);
  await map(page,'foret-erables');
  await expect(page.locator('.map-exit')).toHaveCount(1);
  await expect(page.locator('.map-side')).not.toContainText('Sanctuaire');
  await page.goto('./');
  await ready(page,village);
  await map(page,village);
  await expect(page.locator('.map-exit')).toHaveCount(0);
  await expect(page.locator('#diagnostics-toggle')).toBeHidden();
});

test('mode normal, ancienne partie avec trois outils sans contrôles de test',async ({page})=>{
  await page.goto('./');
  await ready(page,village);
  await page.evaluate(()=>new Promise<void>((resolve,reject)=>{
    const open=indexedDB.open('aventures-milo');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const tx=open.result.transaction('saves','readwrite');
      const store=tx.objectStore('saves');
      const read=store.get('local');
      read.onsuccess=()=>{
        const game=read.result;
        delete game.journey;
        game.inventory={axe:1,pickaxe:1,'watering-can':1};
        store.put(game,'local');
      };
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(tx.error);
      open.result.close();
    };
  }));
  await page.reload();
  await ready(page,village);
  await expect(page.locator('#diagnostics-ui button:visible')).toHaveCount(0);
  await map(page,village);
  await expect(page.locator('.map-exit')).toHaveCount(4);
  await expect(page.locator('.map-side')).not.toContainText('Sanctuaire');
});
