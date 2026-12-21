import type { Page } from '@playwright/test';
import { expect } from './fixtures';

export async function reachStreet(page: Page) {
  const game = page.locator('#game');
  await expect(game).toHaveAttribute('data-mode', 'idle');
  // Viser la rue à l'ordonnée du monde testée, dans l'espace libre du bandeau.
  const position = await game.evaluate(el => {
    const left = document.querySelector('#purse')!.getBoundingClientRect().right;
    const right = document.querySelector('#bag-open')!.getBoundingClientRect().left;
    const box = el.getBoundingClientRect();
    return { x: left + (right - left) * 0.75 - box.left, y: 1111 - Number(el.dataset.cameraY) };
  });
  await game.locator('canvas').tap({ position });
  await expect(game).toHaveAttribute('data-player-y', '1111.000', { timeout: 10000 });
  await expect.poll(() => game.evaluate(el => Number(el.dataset.cameraY))).toBeLessThan(960);
  await expect(game).toHaveAttribute('data-suspended', 'false');
}

export async function visitResident(page: Page, id: string, name: string) {
  await page.locator('#map-button').tap();
  await page.getByLabel('Destination', { exact: true }).selectOption(id);
  await expect(page.locator('.map-info strong')).toHaveText(name);
  await page.getByRole('button', { name: 'Y aller →' }).tap();
  await expect(page.locator('#greeting')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#resident-name')).toHaveText(name);
}

export async function placeOnFloor(page: Page) {
  // La pièce est centrée dans la zone laissée libre par le panneau de décoration.
  const canvas = page.locator('#game canvas');
  const position = await canvas.evaluate(el => {
    const box = el.getBoundingClientRect();
    const width = document.querySelector('#workshop')!.getBoundingClientRect().left - box.left;
    return { x: width * 0.64, y: box.height * 0.6 };
  });
  await canvas.tap({ position });
  await page.locator('#place').tap();
}
