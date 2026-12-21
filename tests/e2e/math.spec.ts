import type { Page } from '@playwright/test';
import { mathFamilies } from '@j-gagne/milo-learning-engine';
import { test, expect } from './fixtures';
import { schoolCatalog } from '../../src/domain/challenge';
import type School from '../../src/content/school.json';
import { readFileSync } from 'node:fs';
import { savedGame } from './adventure';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });
const program = JSON.parse(readFileSync('src/content/school.json', 'utf8')) as typeof School;
const catalog = schoolCatalog(program);

async function audio(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: {
      cancel() {}, getVoices: () => [], speak(u: SpeechSynthesisUtterance) {
        document.body.dataset.spoken = u.text;
        document.body.dataset.rate = String(u.rate);
      },
    } });
    if (!window.SpeechSynthesisUtterance) Object.defineProperty(window, 'SpeechSynthesisUtterance',
      { value: class { constructor(public text: string) {} } });
  });
}

test('les huit essais tactiles restent hors de la sauvegarde', async ({ page }, info) => {
  test.setTimeout(45000);
  await audio(page);
  const seed = Array.from({ length: 150 }, (_, i) => i * 34567).find(n => catalog.math(n, '', 'COUNT')?.answer === 15)!;
  expect(seed).toBeDefined();
  await page.addInitScript(n => {
    Math.random = () => n / 4294967296;
    const open = indexedDB.open.bind(indexedDB);
    indexedDB.open = (...args) => { document.body.dataset.db = 'opened'; return open(...args); };
  }, seed);
  await page.goto('./?debug=1&math=1');
  const root = page.locator('#math');
  const bank = root.locator('.math-bank');
  const body = page.locator('body');
  for (const family of mathFamilies) {
    const q = catalog.math(seed, '', family)!;
    await page.locator('#math-debug [data-family="' + family + '"]').tap();
    await expect(root).toBeVisible();
    await expect(root).toHaveAttribute('data-family', family);
    expect(Number(await body.getAttribute('data-rate'))).toBeCloseTo(.6);
    const prompt = await body.getAttribute('data-spoken');
    expect(prompt).toBeTruthy();
    await expect.poll(() => root.evaluate(e => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight)).toBe(true);
    if (q.type === 'COUNT') {
      const pieces = root.locator('.math-piece');
      await expect(pieces).toHaveCount(15);
      await pieces.first().tap();
      await expect(body).toHaveAttribute('data-spoken', '1');
      await expect(pieces.first()).toBeDisabled();
      await pieces.last().tap();
      await expect(body).toHaveAttribute('data-spoken', '2');
      await page.screenshot({ path: info.outputPath('count.png') });
      await root.getByText('Recompter').tap();
      await expect(root.locator('.math-piece b')).toHaveCount(0);
    }
    await page.locator('#math-replay').tap();
    expect(await body.getAttribute('data-spoken')).toBe(prompt);
    if (q.type === 'ORDER_NUMBERS') {
      const slots = root.locator('[data-position]');
      for (const [i, value] of q.answer.entries()) {
        const tile = bank.locator('[data-value="' + value + '"]');
        if (i === 0) await tile.dragTo(slots.nth(i));
        else { await tile.tap(); await slots.nth(i).tap(); }
        await expect(slots.nth(i)).toHaveText(String(value));
      }
      await root.getByText('Continuer').tap();
    } else if (q.type === 'COMPARE') {
      await root.locator('.math-group').nth(q.choices.indexOf(q.answer)).tap();
    } else await bank.locator('[data-value="' + q.answer + '"]').tap();
    await expect(root).toBeHidden();
  }
  expect(await body.getAttribute('data-db')).toBeNull();
});

test('défi mathématique de Za, abandon puis gain unique après assistance', async ({ page }) => {
  await audio(page);
  await page.addInitScript(data => {
    localStorage.setItem('aventures-milo.school.v1', JSON.stringify(data));
    const fetch = window.fetch;
    window.fetch = (url, init) => String(url).startsWith('https://raw.githubusercontent.com/j-gagne/MiloApprend-Content/')
      ? Promise.resolve(Response.json(data)) : fetch(url, init);
  }, program);
  await page.goto('./');
  await page.locator('#gather').waitFor();
  const seed = Array.from({ length: 100 }, (_, i) => i * 56789).find(n => catalog.math(n)?.type === 'ADD')!;
  const q = catalog.math(seed)!;
  if (q.type !== 'ADD') throw Error('Addition attendue');
  const s = await savedGame(page);
  s.adventure!.serial = 1;
  s.adventure!.flags['resident.za'] = true;
  s.adventure!.pending['resident.za'] = { serial: 1, seed, guide: 'za', subject: 'math', avoid: '', helped: false };
  await page.evaluate(save => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('aventures-milo');
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put(save, 'local');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => reject(tx.error);
    };
  }), s);
  const root = page.locator('#math');
  const ticket = s.adventure!.pending['resident.za'];
  const bank = root.locator('.math-bank button');
  const expected = q.choices.map(String);
  const equation = q.left + ' + ' + q.right + ' =';
  expect(expected.length).toBeGreaterThan(1);
  async function visit() {
    await page.locator('#talk').tap();
    await expect(page.locator('#resident-name')).toHaveText('Za');
    await page.locator('#paid-challenge').tap();
    // data-family subsiste sur la section masquée entre deux ouvertures.
    await expect(root).toBeVisible();
    await expect(root).toHaveAttribute('data-family', 'ADD');
    await expect(page.locator('#game')).toHaveAttribute('data-suspended', 'true');
    await expect(root.locator('.math-board')).toContainText(equation);
    await expect(bank).toHaveText(expected);
    expect((await savedGame(page)).adventure!.pending['resident.za']).toEqual(ticket);
    return bank.allTextContents();
  }
  const choices = await visit();
  await page.locator('#challenge').getByText('Quitter').tap();
  await expect(page.locator('#greeting')).toBeHidden();
  const abandoned = await savedGame(page);
  expect(abandoned.coins).toBe(0);
  expect(abandoned.journey!.xp).toBe(0);
  expect(abandoned.adventure!.pending['resident.za']).toEqual(ticket);
  expect(await visit()).toEqual(choices);
  await root.locator('[data-value="' + q.choices.find(n => n !== q.answer) + '"]').tap();
  await expect.poll(async () => (await savedGame(page)).adventure!.pending['resident.za'])
    .toEqual({ ...ticket, helped: true });
  expect((await savedGame(page)).coins).toBe(0);
  const answer = root.locator('[data-value="' + q.answer + '"]');
  // Envoyer une deuxième activation dès le relâchement, avant la fermeture du panneau.
  await answer.evaluate((button: HTMLButtonElement) =>
    button.addEventListener('pointerup', () => button.click(), { once: true }));
  await answer.tap();
  await expect(root).toBeHidden();
  await expect(page.locator('#greeting')).toBeHidden();
  const rewarded = await savedGame(page);
  expect(rewarded.coins).toBe(5);
  expect(rewarded.journey!.xp).toBe(10);
  expect(rewarded.adventure!.serial).toBe(ticket.serial);
  expect(rewarded.adventure!.pending['resident.za']).toBeUndefined();
  await page.reload();
  await page.locator('#gather').waitFor();
  expect(await savedGame(page)).toEqual(rewarded);
  const records = await page.evaluate(() => new Promise<unknown[]>((resolve, reject) => {
    const open = indexedDB.open('aventures-milo');
    open.onsuccess = () => {
      const db = open.result;
      const query = db.transaction('saves').objectStore('saves').getAll(IDBKeyRange.bound('education.', 'education/'));
      query.onsuccess = () => resolve(query.result);
      query.onerror = () => reject(query.error);
      db.close();
    };
  }));
  expect(records).toEqual([expect.objectContaining({ type: 'math', skill: 'ADD', contentId: q.id,
    attempts: 2, assisted: 1, independent: 0, errors: 1 })]);
});
