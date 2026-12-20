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
  }, school);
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
  await expect(game).toHaveAttribute('data-suspended', 'false');
});
