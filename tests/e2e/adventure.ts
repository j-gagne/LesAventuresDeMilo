import type { Page } from '@playwright/test';
import { expect } from './fixtures';
import { school } from '../school-fixture';
import type { Save } from '../../src/domain/inventory';

export async function localProgram(page: Page) {
  await page.addInitScript(program => {
    localStorage.setItem('aventures-milo.school.v1', JSON.stringify(program));
    const request = window.fetch;
    window.fetch = (url, init) => String(url).startsWith('https://raw.githubusercontent.com/j-gagne/MiloApprend-Content/')
      ? Promise.resolve(Response.json(program)) : request(url, init);
    Object.defineProperty(window, 'speechSynthesis', { value: {
      cancel() {}, getVoices: () => [], speak(u: SpeechSynthesisUtterance) {
        setTimeout(() => u.onend?.(new Event('end') as SpeechSynthesisEvent), 200);
      },
    } });
    if (!window.SpeechSynthesisUtterance) Object.defineProperty(window, 'SpeechSynthesisUtterance',
      { value: class { constructor(public text: string) {} } });
  }, school);
}

export function savedGame(page: Page) {
  return page.evaluate(() => new Promise<Save>((resolve, reject) => {
    const open = indexedDB.open('aventures-milo');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction('saves').objectStore('saves').get('local');
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
      db.close();
    };
  }));
}

export async function solve(page: Page) {
  const panel = page.locator('#challenge');
  await expect(panel).toBeVisible();
  await expect(panel.locator('[data-mode=read]')).toBeHidden();
  await expect(panel.locator('[data-mode]:visible')).toHaveCount(1);
  const spelling = await panel.locator('[data-mode=spell]').isVisible();
  const segments = spelling ? ['l', 'a', 'm', 'a'] : ['la', 'ma'];
  const slots = await panel.locator('[data-slot]').evaluateAll(nodes => nodes.map(n => Number(n.getAttribute('data-slot'))));
  for (const slot of slots) {
    const text = segments[slot]!;
    await panel.locator('#answers').getByText(text, { exact: true }).first().tap();
  }
  await expect(panel).toBeHidden({ timeout: 8000 });
}
