import { expect, test } from '@playwright/test';
import { collectErrors, enter, expectAccessible } from './helpers';

// @mutante: estas partidas entran en las clasificaciones. Solo contra el servidor local
// (PGlite en memoria), nunca contra una vista previa que comparte la base de producción.

test('@mutante desafío diario completo con teclado, resultados y tarjeta para compartir', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = collectErrors(page);
  await enter(page, '/play/daily', { favorite: 'eric', skins: { eric: 'banano' } });
  const answers = ['una tostadora', 'mi abuela', 'un fantasma con gripe', 'el cartero', 'una vela', 'el sótano', 'nada'];
  for (const [i, a] of answers.entries()) {
    const box = page.locator('#answer:not([disabled])');
    await expect(box).toBeFocused({ timeout: 20_000 });
    if (i === 0) await expectAccessible(page, 'pregunta');
    await page.keyboard.type(a);
    await page.keyboard.press('Enter');
    // El veredicto llega y el foco pasa al botón de continuar
    const next = page.locator('.verdict-actions .btn');
    await expect(next).toBeFocused({ timeout: 20_000 });
    if (i === 0) await expectAccessible(page, 'veredicto');
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.results')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expectAccessible(page, 'resultados');

  // La tarjeta se genera con el aspecto equipado (PNG 1080×1350)
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /compartir/i }).first().click();
  const file = await (await download).path();
  const png = (await import('node:fs')).readFileSync(file!);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBe(1350);
  expect(errors).toEqual([]);

  // Una segunda diaria no puntúa: el servidor lo impide
  await page.goto('/#/');
  await expect(page.getByRole('button', { name: /ver clasificación de hoy/i })).toBeVisible({ timeout: 10_000 });
});
