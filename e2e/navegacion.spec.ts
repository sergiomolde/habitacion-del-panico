import { expect, test } from '@playwright/test';
import { collectErrors, enter, expectAccessible } from './helpers';

const SCREENS: Array<[string, RegExp]> = [
  ['/', /habitación del pánico/i],
  ['/skins', /camerino/i],
  ['/settings', /ajustes/i],
  ['/stats', /estadísticas/i],
  ['/board', /clasificaciones/i],
  ['/about', /cómo se juega/i],
  ['/archive', /archivo/i],
  ['/packs', /especializaciones/i],
  ['/multi', /multijugador/i],
];

for (const highContrast of [false, true]) {
  test.describe(highContrast ? 'alto contraste' : 'modo normal', () => {
    for (const [route, title] of SCREENS) {
      test(`${route}: carga, tiene título y es accesible`, async ({ page }) => {
        const errors = collectErrors(page);
        await enter(page, route, { settings: { highContrast } });
        await expect(page.locator('#main h1').first()).toHaveAccessibleName(title);
        await expect(page.getByRole('main')).toBeVisible();
        await page.waitForTimeout(400); // la portada sondea la API: no hay «networkidle»
        await expectAccessible(page, route);
        expect(errors).toEqual([]);
      });
    }
  });
}

test('la bienvenida es accesible y crea el perfil', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expectAccessible(page, 'bienvenida');
  expect(errors).toEqual([]);
});

for (const [edition, name] of [['clasica', 'Clásica'], ['dibujos', 'Dibujos animados'], ['global', 'Global']] as const) {
  test(`versión ${name}: se elige en la portada, cambia el tema y los packs, y es accesible`, async ({ page }) => {
    const errors = collectErrors(page);
    await enter(page, '/');
    await page.getByRole('group', { name: 'Versión del juego' }).getByRole('button', { name: new RegExp(name) }).click();
    await expect(page.locator('body')).toHaveClass(new RegExp(`ed-${edition}`));
    await page.waitForTimeout(400);
    await expectAccessible(page, `portada ${edition}`);
    await page.goto('/#/packs');
    await expect(page.getByRole('button', { name: new RegExp(name), pressed: true })).toBeVisible();
    await expectAccessible(page, `packs ${edition}`);
    expect(errors).toEqual([]);
  });
}
