import { expect, test } from '@playwright/test';
import { enter, expectAccessible } from './helpers';

test('equipar un aspecto en el Camerino se guarda y se ve en la portada', async ({ page }) => {
  await enter(page, '/skins', { favorite: 'eric' });
  await page.getByRole('button', { name: 'ERIC', exact: true }).click();
  await page.getByRole('button', { name: 'Equipar Banano terrorífico' }).click();
  await expect(page.getByRole('button', { name: 'Banano terrorífico: equipado' })).toBeVisible();
  await expectAccessible(page, 'camerino');
  await page.goto('/#/');
  await expect(page.locator('svg.ch-eric.skin-banano').first()).toBeVisible();
  // Persiste tras recargar
  await page.reload();
  await expect(page.locator('svg.ch-eric.skin-banano').first()).toBeVisible();
});

test('volúmenes con nombre accesible y tamaño de texto', async ({ page }) => {
  await enter(page, '/settings');
  for (const name of ['Volumen de efectos', 'Volumen del ambiente', 'Volumen de la música']) {
    await expect(page.getByRole('slider', { name })).toBeAttached();
  }
  await page.getByRole('radio', { name: 'Enorme' }).check();
  const size = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  expect(parseFloat(size)).toBeCloseTo(24, 0);
});

test('texto al 150 % sin desplazamiento horizontal @movil', async ({ page }) => {
  for (const route of ['/', '/skins', '/settings', '/stats', '/board', '/packs', '/multi']) {
    await enter(page, route, { settings: { textSize: 150 } });
    await expect(page.locator('#main h1').first()).toBeVisible();
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, route).toBe(false);
  }
});

test('se elige personaje con un clic desde la portada y se usa al jugar', async ({ page }) => {
  await enter(page, '/', { favorite: 'sergio' });
  const cast = page.getByRole('group', { name: 'Elige tu personaje' });
  await expect(cast.getByRole('button', { name: /^SERGIO, tu personaje/ })).toHaveAttribute('aria-pressed', 'true');
  await cast.getByRole('button', { name: /^NATALIA/ }).click();
  await expect(cast.getByRole('button', { name: /^NATALIA, tu personaje/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(cast.getByRole('button', { name: /^SERGIO:/ })).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(cast.getByRole('button', { name: /^NATALIA, tu personaje/ })).toBeVisible();
  // Ajustes refleja el mismo personaje
  await page.goto('/#/settings');
  await expect(page.locator('.pick-char[aria-pressed="true"]')).toContainText('NATALIA');
});
