import { test as base, expect } from '@playwright/test';

export { expect };
export const test = base.extend<{ runtimeGuard: void }>({
  runtimeGuard: [async ({ page, baseURL }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    page.on('requestfailed', (request) => errors.push(`Échec réseau : ${request.url()}`));
    page.on('request', (request) => {
      if (request.url().startsWith('http') && new URL(request.url()).origin !== new URL(baseURL ?? '').origin) errors.push(`Requête externe : ${request.url()}`);
    });
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});
