import { test,expect } from './fixtures';
import { localProgram,savedGame,solve } from './adventure';

test.use({viewport:{width:844,height:390},hasTouch:true});
test('dernier fragment, défi repris, assemblage tactile interrompu et conclusion unique',async ({page},info)=>{
  test.setTimeout(95000);
  await localProgram(page);
  await page.goto('./');
  await page.locator('#journal-button').waitFor();
  const s=await savedGame(page);
  s.inventory={axe:1,pickaxe:1,'watering-can':1};
  s.journey={xp:30,completed:['axe','pickaxe','watering-can','erables.intro'],claimed:[],tracking:'torn-map',seen:[],
    steps:['za.tools','za.map','za.forest','map.za','map.orchard','map.river']};
  s.adventure!.flags['map.garden']=true;
  s.adventure!.pending['map.garden']={serial:++s.adventure!.serial,subject:'fr',seed:12,guide:'za',avoid:'',helped:false};
  await page.evaluate(save=>new Promise<void>((resolve,reject)=>{
    const db=indexedDB.open('aventures-milo');
    db.onsuccess=()=>{
      const tx=db.result.transaction('saves','readwrite');
      tx.objectStore('saves').put(save,'local');
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(tx.error);
      db.result.close();
    };
  }),s);
  await page.reload();
  await page.locator('#journal-button').tap();
  await expect(page.locator('.mission-detail')).toContainText('3/4');
  await page.getByText('M’y conduire').tap();
  await expect(page.locator('.map-info strong')).toContainText('Jardin');
  await page.getByText('Y aller →').tap();
  await expect(page.locator('#challenge')).toBeVisible({timeout:30000});
  await solve(page);
  const drag=async (i:number)=>{
    const piece=page.locator('[data-piece="'+i+'"]');
    const dest=page.locator('.piece-cell').nth(i);
    await piece.dragTo(dest);
    await expect(dest.locator('.placed')).toBeVisible();
    expect(await piece.boundingBox()).toEqual(await dest.boundingBox());
  };
  await page.locator('.assembly').waitFor();
  await info.attach('puzzle',{body:await page.screenshot(),contentType:'image/png'});
  await drag(2);
  await page.reload();
  await page.locator('#journal-button').tap();
  await page.getByText('Assembler',{exact:true}).tap();
  await expect(page.locator('.placed')).toHaveCount(1);
  for(const i of [1,3,0]) await drag(i);
  await info.attach('symbole',{body:await page.screenshot(),contentType:'image/png'});
  await page.getByText('Retourner jouer').tap();
  await page.locator('#journal-button').tap();
  await page.getByText('M’y conduire').tap();
  await page.getByText('Y aller →').tap();
  await expect(page.locator('#resident-message')).toContainText('Flo',{timeout:30000});
  await page.locator('#resident-next').tap();
  await expect.poll(async ()=>(await savedGame(page)).journey!.xp).toBe(90);
});

test('Za reprend le premier défi sans donner le morceau à l’abandon',async ({page},info)=>{
  test.setTimeout(60000);
  await localProgram(page);
  await page.goto('./');
  await page.locator('#journal-button').waitFor();
  const s=await savedGame(page);
  s.inventory={axe:1,pickaxe:1,'watering-can':1};
  s.journey={xp:0,completed:['axe','pickaxe','watering-can','erables.intro'],claimed:[],tracking:'',seen:[],
    steps:['za.tools','za.map','za.forest']};
  s.adventure!.flags['map.za']=true;
  s.adventure!.pending['map.za']={serial:++s.adventure!.serial,subject:'fr',seed:12,guide:'za',avoid:'',helped:false};
  await page.evaluate(save=>new Promise<void>((resolve,reject)=>{
    const db=indexedDB.open('aventures-milo');
    db.onsuccess=()=>{
      const tx=db.result.transaction('saves','readwrite');
      tx.objectStore('saves').put(save,'local');
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(tx.error);
      db.result.close();
    };
  }),s);
  await page.reload();
  const talk=page.locator('#talk');
  await talk.tap();
  await page.getByRole('button',{name:'Défi de la carte'}).tap();
  await page.locator('#challenge').getByText('Quitter').tap();
  await expect(page.locator('#greeting')).toBeHidden();
  expect((await savedGame(page)).journey!.steps).not.toContain('map.za');
  await talk.tap();
  await page.getByRole('button',{name:'Défi de la carte'}).tap();
  await solve(page);
  await expect(page.locator('#greeting')).toBeHidden();
  await expect.poll(async ()=>(await savedGame(page)).journey!.steps).toContain('map.za');
  await info.attach('guidage',{body:await page.screenshot(),contentType:'image/png'});
  await page.locator('#journal-button').tap();
  await expect(page.locator('.mission-detail')).toContainText('1/4');
});
