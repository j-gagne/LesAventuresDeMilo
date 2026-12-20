import { expect, test } from './fixtures';
import { school } from '../school-fixture';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('Émilie, défi tactile et retour au village', async ({ page }, info) => {
  test.setTimeout(65000);
  await page.addInitScript(program => {
    localStorage.setItem('aventures-milo.school.v1', JSON.stringify(program));
    const request = window.fetch;
    window.fetch = (url, init) => String(url) === 'https://raw.githubusercontent.com/j-gagne/MiloApprend-Content/refs/heads/main/program.json'
      ? Promise.resolve(Response.json(program)) : request(url, init);
    Object.defineProperty(window, 'speechSynthesis', { value: {
      cancel() {}, getVoices: () => [],
      speak(u: SpeechSynthesisUtterance) {
        const d = document.body.dataset;
        d.played = String(Number(d.played ?? 0) + 1);
        d.rate = String(u.rate);
        d.spoken = u.text;
        setTimeout(() => u.onend?.(new Event('end') as SpeechSynthesisEvent), 400);
      },
    } });
    if (!window.SpeechSynthesisUtterance) Object.defineProperty(window, 'SpeechSynthesisUtterance',
      { value: class { constructor(public text: string) {} } });
  }, { ...school, weeks: [{ ...school.weeks[0]!, sentences: [{ id: 'sentence-lama', display: 'Le lama.' }] }],
    readingExercises: [
      { id: 'reading:whole:word-lama', targetId: 'word-lama',
        displayedUnits: [{ unitId: 'word-lama', segmentUnitIds: ['syllable-la', 'syllable-ma'] }] },
      { id: 'reading-sentence', targetId: 'sentence-lama' },
    ] });
  await page.goto('./');
  const game = page.locator('#game');
  await page.locator('#gather').waitFor();
  await game.evaluate(el => { el.dataset.observeResident = 'emilie'; });
  await page.keyboard.down('ArrowRight');
  await expect.poll(() => game.evaluate(el => Number(el.dataset.playerX)),
    { timeout: 20000, intervals: [80] }).toBeGreaterThan(2990);
  await page.keyboard.up('ArrowRight');
  await page.touchscreen.tap(422, 42);
  await expect.poll(() => game.evaluate(el => Number(el.dataset.cameraY))).toBeLessThan(960);
  const visit = async () => {
    const p = await game.evaluate(el => {
      const point = JSON.parse(el.dataset.residentPosition!) as { x: number; y: number };
      return { x: point.x - Number(el.dataset.cameraX), y: point.y - 24 - Number(el.dataset.cameraY) };
    });
    await page.touchscreen.tap(p.x, p.y);
    await expect(page.locator('#resident-name')).toHaveText('Émilie');
    await page.locator('#offer-challenge').tap();
    await expect(game).toHaveAttribute('data-suspended', 'true');
  };
  await visit();
  const panel = page.locator('#challenge');
  const body = page.locator('body');
  await expect(body).toHaveAttribute('data-played', '1');
  expect(Number(await body.getAttribute('data-rate'))).toBeCloseTo(0.6);
  await panel.locator('#listen').tap();
  await expect(body).toHaveAttribute('data-played', '2');
  await panel.getByText('Je lis').tap();
  const reading = panel.locator('#reading');
  const stats = () => page.evaluate(() => new Promise<unknown[]>((resolve, reject) => {
    const open = indexedDB.open('aventures-milo');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const query = db.transaction('saves').objectStore('saves').getAll(IDBKeyRange.bound('education.', 'education/'));
      query.onsuccess = () => resolve(query.result);
      query.onerror = () => reject(query.error);
      db.close();
    };
  }));
  for (let i = 0; i < 2; i++) {
    await expect(reading).toBeVisible();
    const sentence = await reading.locator('.sentence').count();
    await reading.getByText('Aide').tap();
    await expect(reading.locator('.hint')).toHaveCount(1);
    await reading.getByText('Réécouter').tap();
    await expect(body).toHaveAttribute('data-spoken', sentence ? 'Le lama.' : 'la, mâ');
    expect(await stats()).toHaveLength(i);
    await page.screenshot({ path: info.outputPath('lecture-' + i + '.png') });
    const rails = reading.getByRole('slider');
    await expect(rails).toHaveCount(sentence ? 1 : 2);
    const bounds = (await rails.first().boundingBox())!;
    await page.mouse.move(bounds.x + 22, bounds.y + 22);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width - 16, bounds.y + 22, { steps: 5 });
    await page.mouse.up();
    await expect(rails.first()).toHaveClass(/reached/);
    if (!sentence) await rails.last().press('End');
    await rails.first().press('Home');
    await rails.first().press('End');
    await expect.poll(stats).toHaveLength(i + 1);
    if (!i) await reading.getByLabel('Exercice suivant').tap();
  }
  await expect(reading.getByLabel('Terminer')).toBeEnabled();
  await panel.getByText('Quitter').tap();
  await expect(game).toHaveAttribute('data-suspended', 'false');
  await visit();
  await panel.getByText('Épelle').tap();
  await expect(body).toHaveAttribute('data-spoken', 'lama');
  const answer = (text: string) => panel.locator('#answers').getByText(text, { exact: true }).first();
  const slot = (index: number) => panel.locator('[data-slot="' + index + '"]');
  await answer('i').tap();
  await expect(panel.locator('#encourage')).toContainText('Essaie encore');
  await expect(panel.locator('#answers button')).toHaveCount(6);
  await page.screenshot({ path: info.outputPath('spell.png') });
  await answer('l').dragTo(slot(0));
  await expect(slot(0)).toHaveText('l');
  await answer('a').tap();
  await expect(slot(1)).toHaveText('a');
  await slot(1).tap();
  await expect(slot(1)).toHaveText('');
  for (const letter of ['a', 'm', 'a']) await answer(letter).tap();
  await expect(panel.locator('#encourage')).toHaveText('Bravo Milo !');
  await expect(panel).toBeHidden();
  const results = await stats();
  expect(results).toHaveLength(3);
  expect(results).toEqual(expect.arrayContaining([
    expect.objectContaining({ type: 'spell', errors: 1, assisted: 1, independent: 0, attempts: 2 }),
    ...['lecture-phrase', 'lecture-orale'].map(skill => expect.objectContaining({
      skill, guided: 1, attempts: 1, independent: 0, assisted: 0,
    })),
  ]));
  await expect(game).toHaveAttribute('data-suspended', 'false');
});
