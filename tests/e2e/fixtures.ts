import { test as base, expect } from '@playwright/test';

export { expect };
export const test = base.extend<{ runtimeGuard: void }>({
  runtimeGuard: [async ({ page, baseURL }, use, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    page.on('requestfailed', (request) => errors.push(`Échec réseau : ${request.url()}`));
    page.on('request', (request) => {
      if (request.url().startsWith('http') && new URL(request.url()).origin !== new URL(baseURL ?? '').origin) errors.push(`Requête externe : ${request.url()}`);
    });
    await use();
    if (testInfo.status !== testInfo.expectedStatus && !page.isClosed()) {
      const diagnostics = await page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        const gl = canvas?.getContext('webgl2') ?? canvas?.getContext('webgl');
        const renderer = gl?.getExtension('WEBGL_debug_renderer_info');
        return {
          game: { ...document.querySelector<HTMLElement>('#game')?.dataset },
          measurements: document.querySelector('#performance-values')?.textContent,
          renderer: gl && renderer ? gl.getParameter(renderer.UNMASKED_RENDERER_WEBGL) as string : null,
        };
      });
      await testInfo.attach('runtime-diagnostics', { body: JSON.stringify(diagnostics, null, 2), contentType: 'application/json' });
    }
    expect(errors).toEqual([]);
  }, { auto: true }],
});
