import { expect, test } from './fixtures';
import { localProgram, savedGame, solve } from './adventure';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('profil, carnet, itinéraire vers Jo et remise de la pioche', async ({ page }, info) => {
  await localProgram(page);
  await page.goto('./');
  await page.locator('#profile-button').waitFor();
  const sizes = await page.locator('#village-hud button').evaluateAll(buttons => buttons.map(b => b.getBoundingClientRect().height));
  expect(sizes).toEqual([52,52,52,52,52]);
  await page.screenshot({ path: info.outputPath('hud.png') });
  await page.locator('#profile-button').tap();
  await expect(page.locator('.level-list > div')).toHaveCount(20);
  await page.screenshot({ path: info.outputPath('profile.png') });
  await page.locator('#village-close').tap();
  await page.locator('#journal-button').tap();
  await page.locator('[data-mission=pickaxe]').tap();
  await page.screenshot({ path: info.outputPath('book.png') });
  await page.getByText('M’y conduire').tap();
  await expect(page.locator('.map-info strong')).toHaveText('Jo');
  await expect(page.locator('#game')).toHaveAttribute('data-suspended', 'true');
  await expect(page.locator('.map-person')).toHaveCount(10);
  await expect(page.locator('.map-plane polyline')).toHaveAttribute('points', /,/);
  await page.screenshot({ path: info.outputPath('map.png') });
  await page.locator('.map-zooms button').first().tap();
  await page.getByText('Y aller →').tap();
  await expect(page.locator('#resident-name')).toHaveText('Jo', { timeout: 10000 });
  await expect.poll(async () => (await savedGame(page)).journey?.completed).toContain('pickaxe');
  expect((await savedGame(page)).journey?.tracking).toBe('');
});

test('niveau obtenu par défi, puis remise unique par Za', async ({ page }, info) => {
  await localProgram(page);
  await page.goto('./');
  await page.locator('#gather').waitFor();
  const save = await savedGame(page);
  save.journey!.xp = 760;
  await page.evaluate(s => new Promise<void>((resolve,reject) => {
    const request = indexedDB.open('aventures-milo');
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('saves','readwrite');
      tx.objectStore('saves').put(s,'local');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => reject(tx.error);
    };
  }), save);
  await page.reload();
  await expect(page.locator('#profile-button b')).toHaveText('7');
  await page.locator('#talk').tap();
  await page.locator('#paid-challenge').tap();
  await solve(page);
  await expect(page.locator('#village-content h1')).toHaveText('Niveau 8 !');
  await page.screenshot({ path: info.outputPath('level.png') });
  await page.locator('#village-content .green').tap();
  await page.locator('#talk').tap();
  await page.locator('#offer-gift').tap();
  await page.getByText('Ouvrir mon cadeau').tap();
  await expect(page.locator('#village-content')).toContainText('Dans ta maison');
  await page.reload();
  await page.locator('#gather').waitFor();
  const after = await savedGame(page);
  expect(after.journey?.claimed).toEqual([8]);
  expect(after.houses!['erables.milo']!.pieces.filter(p => p.id === 'globe')).toHaveLength(1);
});

test('décoration par glissement valide et invalide, retour au village par la carte', async ({ page }, info) => {
  test.setTimeout(50000);
  await page.goto('./');
  await page.locator('#go-home').tap();
  await page.locator('#decorate').waitFor({ timeout: 18000 });
  await page.locator('#decorate').tap();
  await page.locator('[data-piece=chair]').tap();
  await page.touchscreen.tap(370,234);
  await page.locator('#place').tap();
  await page.locator('[data-piece=chair].placed').waitFor();
  const chair = async () => (await savedGame(page)).houses!['erables.milo']!.pieces.find(p => p.id === 'chair')!.at;
  const old = await chair();
  await page.mouse.move(370,234);
  await page.mouse.down();
  await page.mouse.move(295,145, { steps: 5 });
  await expect(page.locator('#hint')).toHaveAttribute('data-valid','false');
  await page.mouse.up();
  expect(await chair()).toEqual(old);
  await page.mouse.move(370,234);
  await page.mouse.down();
  await page.mouse.move(450,284, { steps: 5 });
  await expect(page.locator('#hint')).toHaveAttribute('data-valid','true');
  await page.screenshot({ path: info.outputPath('drag.png') });
  await page.mouse.up();
  await expect.poll(chair).not.toEqual(old);
  await page.locator('#finish').tap();
  await page.locator('#map-button').tap();
  await page.locator('.map-side select').selectOption('jo');
  await page.getByText('Y aller →').tap();
  await expect(page.locator('#game')).toHaveAttribute('data-map','erables-village');
  await expect(page.locator('#resident-name')).toHaveText('Jo', { timeout: 15000 });
});
