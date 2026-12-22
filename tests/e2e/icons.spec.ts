import { expect, test } from '@playwright/test';

test('charge les icônes et lance Milo depuis la base du site', async ({ page, baseURL }) => {
  // Vérifier le HTML statique sans démarrer le jeu.
  await page.route('**/*.js', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.goto('./');
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'Milo');
  const result = await page.evaluate(async () => {
    const link = (rel: string) => document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)!.href;
    const url = link('manifest');
    const manifest = await (await fetch(url)).json();
    const icons: { src: string, sizes: string, purpose: string }[] = manifest.icons;
    const images = await Promise.all([
      { src: link('apple-touch-icon'), purpose: 'apple', sizes: '180x180' },
      { src: link('icon'), purpose: 'favicon', sizes: '192x192' },
      ...icons,
    ].map(async ({ src, sizes, purpose }) => {
      const image = new Image();
      image.src = new URL(src, url).href;
      await image.decode();
      return [purpose, sizes, image.naturalWidth, image.naturalHeight];
    }));
    return {
      name: manifest.name, short: manifest.short_name, images,
      start: new URL(manifest.start_url, url).href, scope: new URL(manifest.scope, url).href,
    };
  });
  expect(result).toEqual({
    name: 'Les aventures de Milo', short: 'Milo', start: baseURL, scope: baseURL,
    images: expect.arrayContaining([
      ['apple', '180x180', 180, 180], ['favicon', '192x192', 192, 192],
      ['any', '192x192', 192, 192], ['any', '512x512', 512, 512], ['maskable', '512x512', 512, 512],
    ]),
  });
});
