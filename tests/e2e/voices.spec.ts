import { expect, test } from './fixtures';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

test('voix du panneau de mesures et chargement différé', async ({ page }) => {
  await page.addInitScript(() => {
    const synth = new EventTarget();
    let ready = false;
    let playing = false;
    const voices = [{ name: 'Amélie', lang: 'fr_CA' }, { name: 'Claude', lang: 'fr-CA' }];
    document.addEventListener('click', event => {
      if (!(event.target instanceof HTMLElement) || event.target.textContent !== 'Za') return;
      setTimeout(() => synth.dispatchEvent(new Event('voiceschanged')), 10);
      setTimeout(() => { ready = true; synth.dispatchEvent(new Event('voiceschanged')); }, 75);
    }, true);
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class { constructor(public text: string) {} },
    });
    Object.defineProperty(window, 'speechSynthesis', { value: Object.assign(synth, {
      cancel() { playing = false; },
      getVoices() {
        return ready ? voices : [{ name: 'Samantha', lang: 'en-US' }];
      },
      speak(u: SpeechSynthesisUtterance) {
        if (playing) document.body.dataset.overlap = 'yes';
        playing = true;
        document.body.dataset.language = u.lang;
        document.body.dataset.phrase = u.text;
        document.body.dataset.sample = [u.voice?.name, u.rate, u.pitch].join('/');
      },
    }) });
  });
  await page.goto('./?debug=1');
  const panel = page.locator('#diagnostics details');
  await panel.locator('summary').tap();
  await expect(panel.locator('button')).toHaveCount(12);
  const body = page.locator('body');
  for (const [label, sample] of [['Za', 'Amélie/1/1.14'], ['Jo', 'Claude/1/0.98'],
    ['Éducation 0.60', 'Amélie/0.6/1'], ['Éducation 1.00', 'Amélie/1/1']] as const) {
    await panel.getByRole('button', { name: label, exact: true }).tap();
    await expect(body).toHaveAttribute('data-sample', sample);
    await expect(body).toHaveAttribute('data-language', 'fr-CA');
    await expect(body).toHaveAttribute('data-phrase', label.startsWith('Éducation') ? 'Range les lettres' : /^Bonjour Milo/);
  }
  await expect(panel.locator('p')).toContainText('Amélie (fr-CA), Claude (fr-CA)');
  await expect(panel.locator('output')).toContainText('Amélie (fr-CA) · vitesse 1.00 · tonalité 1.00');
  await expect(panel).toContainText('Claude (fr-CA) · vitesse 1.00 · tonalité 0.98');
  await expect(body).not.toHaveAttribute('data-overlap', 'yes');
  await page.goto('./');
  await expect(panel).toHaveCount(0);
});

test('sans voix française, demande le français natif sans imposer la voix anglaise', async ({ page }) => {
  await page.addInitScript(() => {
    const synth = new EventTarget();
    Object.defineProperty(window, 'speechSynthesis', { value: Object.assign(synth, {
      cancel() {},
      getVoices: () => [{ name: 'Samantha', lang: 'en-US' }],
      speak(u: SpeechSynthesisUtterance) {
        document.body.dataset.native = [u.lang, u.voice?.name ?? 'auto', u.text].join('/');
      },
    }) });
  });
  await page.goto('./?debug=1');
  const panel = page.locator('#diagnostics details');
  await panel.locator('summary').tap();
  await panel.getByRole('button', { name: 'Éducation 1.00' }).tap();
  await expect(page.locator('body')).toHaveAttribute('data-native', 'fr-CA/auto/Range les lettres');
  await expect(panel).toContainText('Choix natif (fr-CA)');
});
