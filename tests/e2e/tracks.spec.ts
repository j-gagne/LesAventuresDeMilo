import { test,expect } from './fixtures';
import { localProgram,savedGame,solve } from './adventure';

test.use({viewport:{width:844,height:390},hasTouch:true});
test('piste de Flo aux berges, défi et repère suivant',async ({page})=>{
  test.setTimeout(95000);
  await localProgram(page);
  await page.goto('./');
  await page.locator('#journal-button').waitFor();
  const s=await savedGame(page);
  s.inventory={axe:1,pickaxe:1,'watering-can':1};
  s.journey={xp:90,completed:['axe','pickaxe','watering-can','erables.intro','torn-map'],claimed:[],tracking:'tracks',seen:[],
    steps:['za.tools','za.map','za.forest','map.za','map.orchard','map.river','map.garden','piece.map.za','piece.map.garden','piece.map.orchard','piece.map.river','map.end','tracks.start']};
  s.adventure!.flags['tracks.1']=true;
  s.adventure!.pending['tracks.1']={serial:++s.adventure!.serial,subject:'fr',seed:12,guide:'flo',avoid:'',helped:false};
  await page.evaluate(save=>new Promise<void>((resolve,reject)=>{
    const db=indexedDB.open('aventures-milo');
    db.onsuccess=()=>{
      const tx=db.result.transaction('saves','readwrite');
      tx.objectStore('saves').put(save,'local');
      tx.objectStore('saves').put({zone:'berges-riviere',point:{x:74*32,y:41*32},facing:'down'},'zone.v1');
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(tx.error);
      db.result.close();
    };
  }),s);
  await page.reload();
  await page.locator('#journal-button').tap();
  await expect(page.locator('.mission-detail')).toContainText('0/5');
  await page.getByText('M’y conduire').tap();
  await expect(page.locator('.map-info strong')).toContainText('Empreintes 1');
  await page.getByText('Y aller →').tap();
  await expect(page.locator('#challenge')).toBeVisible({timeout:30000});
  await solve(page);
  await page.locator('#journal-button').tap();
  await expect(page.locator('.mission-detail')).toContainText('1/5');
  await page.getByText('M’y conduire').tap();
  await expect(page.locator('.map-info strong')).toContainText('Empreintes 2');
  await page.getByText('Y aller →').tap();
  await expect(page.locator('#village-content')).toContainText('Les traces tournent',{timeout:25000});
  expect((await savedGame(page)).journey?.steps?.slice(-2)).toEqual(['tracks.1','tracks.2']);
});
