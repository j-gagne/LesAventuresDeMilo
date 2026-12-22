import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { savedGame } from './adventure';
import { visitResident } from './villageTravel';
import { practiceKey, recordPractice } from '../../src/domain/practice';
import type { Archive } from '../../src/domain/portableSave';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function settings(page: Page) {
  await page.locator('#profile-button').tap();
  await page.getByRole('button', { name: /Paramètres/ }).tap();
  await expect(button(page, 'Exporter ma partie')).toBeVisible();
}
async function approve(page: Page, name: string, reload = true) {
  const label = page.locator('.save-settings label');
  const [, a, b] = (await label.innerText()).match(/(\d) × (\d)/)!;
  await expect(button(page, name)).toBeDisabled();
  await label.locator('input').fill(String(Number(a) * Number(b)));
  const ready = reload ? page.waitForEvent('domcontentloaded') : undefined;
  await button(page, name).tap();
  await ready;
  if (reload) await page.locator('#profile-button').waitFor();
}
async function history(page: Page) {
  return page.evaluate(() => new Promise<unknown[]>((resolve, reject) => {
    const open = indexedDB.open('aventures-milo');
    open.onsuccess = () => {
      const db = open.result;
      const req = db.transaction('saves').objectStore('saves').getAll(IDBKeyRange.bound('education.', 'education/'));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      db.close();
    };
  }));
}

test('partage annulé, fichier incompatible et annulation avant remplacement', async ({ page }) => {
  await page.goto('./');
  await settings(page);
  const before = await savedGame(page);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', { value: async ({ files }: ShareData) => {
      document.body.dataset.file = await files![0]!.text();
      throw new DOMException('Cancel', 'AbortError');
    } });
  });
  await button(page, 'Exporter ma partie').tap();
  await expect(page.locator('.save-settings')).toContainText('Partage annulé');
  const file = await page.evaluate(() => document.body.dataset.file!);
  const select = (value: string) => page.locator('input[type=file]').setInputFiles({
    name: 'Milo.json', mimeType: 'application/json', buffer: Buffer.from(value),
  });
  await select('{');
  await expect(page.locator('.save-settings')).toContainText('Fichier invalide');
  await select(JSON.stringify({ ...JSON.parse(file), schemaVersion: 20 }));
  await expect(page.locator('.save-settings')).toContainText('Version de sauvegarde non prise en charge');
  await select(file);
  await expect(page.locator('.save-settings table')).toContainText('Missions terminées');
  await button(page, 'Annuler').tap();
  expect(await savedGame(page)).toEqual(before);
});

test('fichier entre origines, panne atomique, nouvelle partie et secours', async ({ page, context }, info) => {
  // Cinq chargements WebGL successifs sur le rendu logiciel du poste.
  test.setTimeout(120000);
  await page.goto('./');
  await page.locator('#profile-button').waitFor();
  const stat = recordPractice(undefined, { type: 'spell', skill: 'orthographe', contentId: 'word-lama' },
    'assisted', new Date().toISOString());
  const game = await savedGame(page);
  game.coins = 73;
  game.journey!.xp = 50;
  await page.evaluate(({ game, stat, key }) => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('aventures-milo');
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put(game, 'local');
      tx.objectStore('saves').put(stat, key);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  }), { game, stat, key: practiceKey(stat) });
  await page.reload();
  await page.locator('#profile-button').waitFor();
  await page.keyboard.down('ArrowRight');
  await expect(page.locator('#game')).not.toHaveAttribute('data-player-x', '1672.000');
  await page.keyboard.up('ArrowRight');
  await settings(page);
  await page.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: () => false }) && true);
  const downloading = page.waitForEvent('download');
  await button(page, 'Exporter ma partie').tap();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^Milo-\d{4}-\d\d-\d\d-\d{6}\.json$/);
  const file = await readFile(await download.path());
  const { data }: Archive = JSON.parse(file.toString());
  expect(data.practice).toEqual([stat]);
  expect(data.game).toEqual(game);
  const other = await context.newPage();
  const url = new URL(page.url()).port === '4173' ? 'http://127.0.0.1:4174/LesAventuresDeMilo/' : 'http://127.0.0.1:4173/';
  await page.goto('about:blank');
  await other.goto(url);
  await settings(other);
  expect(await history(other)).toEqual([]);
  await other.locator('input[type=file]').setInputFiles({
    name: download.suggestedFilename(), mimeType: 'application/json', buffer: file,
  });
  await expect(other.locator('.save-settings table')).toContainText('73');
  await other.screenshot({ path: info.outputPath('comparatif.png') });
  await button(other, 'Continuer').tap();
  await approve(other, 'Remplacer ma partie');
  expect(await savedGame(other)).toEqual(game);
  expect(await history(other)).toEqual([stat]);
  await expect(other.locator('#game')).toHaveAttribute('data-player-x', data.position.outside.x.toFixed(3));
  await settings(other);
  await other.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(value, key) {
      const request = put.call(this, value, key);
      if (key === 'local') {
        IDBObjectStore.prototype.put = put;
        throw new DOMException('Quota', 'QuotaExceededError');
      }
      return request;
    };
  });
  await button(other, 'Nouvelle partie').tap();
  await button(other, 'Oui, recommencer').tap();
  await approve(other, 'Effacer et recommencer', false);
  await expect(other.locator('.save-settings')).toContainText('Partie conservée');
  expect(await savedGame(other)).toEqual(game);
  expect(await history(other)).toEqual([stat]);
  await other.locator('#village-close').tap();
  await settings(other);
  await button(other, 'Restaurer la copie de secours').tap();
  await expect(other.locator('.save-settings tbody tr').nth(3).locator('td').last()).toHaveText('0');
  await button(other, 'Annuler').tap();
  await button(other, 'Nouvelle partie').tap();
  await button(other, 'Oui, recommencer').tap();
  await approve(other, 'Effacer et recommencer');
  expect((await savedGame(other)).coins).toBe(0);
  expect(await history(other)).toEqual([]);
  await settings(other);
  await button(other, 'Restaurer la copie de secours').tap();
  await button(other, 'Continuer').tap();
  await approve(other, 'Remplacer ma partie');
  expect(await savedGame(other)).toEqual(game);
  expect(await history(other)).toEqual([stat]);
  await other.close();
});

test('un ancien onglet ne peut pas réécrire la partie après remplacement', async ({ page, context }) => {
  test.setTimeout(90000);
  await page.goto('./');
  await settings(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await settings(other);
  await button(other, 'Nouvelle partie').tap();
  await button(other, 'Oui, recommencer').tap();
  await approve(other, 'Effacer et recommencer');
  const fresh = await savedGame(other);
  await page.bringToFront();
  await page.locator('#village-close').tap();
  // L'ouverture du carnet essaie d'enregistrer les missions vues depuis l'ancienne session.
  await page.locator('#journal-button').tap();
  await expect(page.locator('#village-content')).toContainText('Sauvegarde impossible');
  expect(await savedGame(page)).toEqual(fresh);
  await other.close();
});

test('prologue de Za, voix, reprise, nouvelle partie, import et secours', async ({ page }, info) => {
  test.setTimeout(120000);
  await page.addInitScript(() => {
    if (!window.SpeechSynthesisUtterance) Object.defineProperty(window, 'SpeechSynthesisUtterance',
      { value: class { constructor(public text: string) {} } });
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices: () => [],
      cancel() { delete document.body.dataset.speaking; },
      speak(u: SpeechSynthesisUtterance) {
        const d = document.body.dataset;
        if (d.speaking) throw Error('Deux voix simultanées');
        d.speaking = u.text;
        d.rate = String(u.rate);
        d.count = String(1 + Number(d.count ?? 0));
      },
    } });
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', { value: async ({ files }: ShareData) => {
      document.body.dataset.archive = await files![0]!.text();
    } });
  });
  await page.goto('./');
  await page.locator('#profile-button').waitFor();
  // Partie antérieure au carnet, avec deux outils. Za remet le dernier.
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('aventures-milo');
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put({ schemaVersion: 2, coins: 37, inventory: { pickaxe: 1, 'watering-can': 1 },
        activeMs: 0, chests: {}, collected: [] }, 'local');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  }));
  await page.reload();
  const body = page.locator('body');
  const next = page.locator('#resident-next');
  const message = page.locator('#resident-message');
  async function heard(part: string) {
    await expect(message).toContainText(part);
    await expect(body).toHaveAttribute('data-speaking', await message.innerText());
    // SpeechSynthesisUtterance.rate est exposé en simple précision.
    expect(Math.fround(Number(await body.getAttribute('data-rate')))).toBe(Math.fround(0.6));
  }
  await page.locator('#talk').tap();
  await heard('hache');
  await next.tap();
  await heard('trois outils');
  const count = Number(await body.getAttribute('data-count'));
  await page.locator('#resident-replay').tap();
  await heard('trois outils');
  await expect(body).toHaveAttribute('data-count', String(count + 1));
  await next.tap();
  await heard('vieille carte');
  await page.screenshot({ path: info.outputPath('za.png') });
  await button(page, 'Au revoir !').tap();
  await expect(body).not.toHaveAttribute('data-speaking', /.+/);
  const partial = await savedGame(page);
  expect(partial.journey?.steps).toEqual(['za.tools']);
  expect(partial.inventory).toEqual({ axe: 1, pickaxe: 1, 'watering-can': 1 });
  await page.reload();
  await page.locator('#talk').tap();
  await heard('vieille carte');
  await next.tap();
  await heard('forêt');
  await button(page, 'Terminer').tap();
  await heard('Retrouve les trois autres');
  await expect(next).toBeHidden();
  await button(page, 'Au revoir !').tap();
  await page.locator('#journal-button').tap();
  await expect(page.locator('.mission-header')).toContainText('Le mystère des Érables');
  await expect(page.locator('.mission-detail')).toContainText('0/4');
  await page.getByText('Missions secondaires').tap();
  const text = await page.locator('.mission-detail strong').innerText();
  await expect(body).toHaveAttribute('data-speaking', text);
  const reads = Number(await body.getAttribute('data-count'));
  await page.locator('.mission-actions').getByText('Écouter', { exact: false }).tap();
  await expect(body).toHaveAttribute('data-count', String(reads + 1));
  await expect(body).toHaveAttribute('data-speaking', text);
  await page.locator('#village-close').tap();
  await settings(page);
  await button(page, 'Exporter ma partie').tap();
  await expect(body).toHaveAttribute('data-archive', /erables.intro/);
  const file = await body.getAttribute('data-archive');
  const done = await savedGame(page);
  expect(done.coins).toBe(37);
  expect(done.journey?.completed.filter(id => id === 'erables.intro')).toHaveLength(1);
  await button(page, 'Nouvelle partie').tap();
  await button(page, 'Oui, recommencer').tap();
  await approve(page, 'Effacer et recommencer');
  expect((await savedGame(page)).journey?.completed).toEqual([]);
  await settings(page);
  await button(page, 'Restaurer la copie de secours').tap();
  await button(page, 'Continuer').tap();
  await approve(page, 'Remplacer ma partie');
  expect(await savedGame(page)).toEqual(done);
  await settings(page);
  await button(page, 'Restaurer la copie de secours').tap();
  await button(page, 'Continuer').tap();
  await approve(page, 'Remplacer ma partie');
  expect((await savedGame(page)).journey?.completed).toEqual([]);
  await settings(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'Milo.json', mimeType: 'application/json', buffer: Buffer.from(file!),
  });
  await button(page, 'Continuer').tap();
  await approve(page, 'Remplacer ma partie');
  await visitResident(page, 'za', 'Za');
  await heard('Retrouve les trois autres');
  await expect(next).toBeHidden();
  expect(await savedGame(page)).toEqual(done);
});
