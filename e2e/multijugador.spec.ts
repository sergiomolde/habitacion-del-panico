import { expect, test, type Browser } from '@playwright/test';
import { enter, expectAccessible } from './helpers';

// Salas efímeras: no entran en ninguna clasificación y se purgan solas. Se puede ejecutar contra
// la vista previa. Los dos jugadores salen al final.
async function player(browser: Browser, name: string, favorite: string, skins: Record<string, string>) {
  const page = await (await browser.newContext()).newPage();
  await enter(page, '/multi', { name, favorite, skins });
  return page;
}

test('sala de dos: aspectos sincronizados, ronda completa y foco en el revelado', async ({ browser }) => {
  test.setTimeout(90_000);
  const ana = await player(browser, 'E2E Ana', 'natalia', { natalia: 'nebelung' });
  const beto = await player(browser, 'E2E Beto', 'eric', { eric: 'banano' });
  try {
    await ana.getByRole('button', { name: /crear y obtener código/i }).click();
    const code = (await ana.locator('.code-big').innerText()).trim();
    expect(code).toMatch(/^[A-Z0-9]{5}$/);
    await beto.getByLabel(/código/i).fill(code);
    await beto.getByRole('button', { name: /^entrar$/i }).click();

    // Cada uno ve el aspecto del otro
    await expect(ana.locator('svg.ch-eric.skin-banano').first()).toBeVisible({ timeout: 15_000 });
    await expect(beto.locator('svg.ch-natalia.skin-nebelung').first()).toBeVisible({ timeout: 15_000 });
    await expectAccessible(ana, 'sala de espera');

    await ana.getByRole('button', { name: /empezar|cerrar la puerta|comenzar/i }).first().click();
    for (const [p, text] of [[ana, 'un calcetín desparejado'], [beto, 'una lámpara de lava']] as const) {
      await p.locator('#manswer').fill(text);
      await p.locator('#manswer').press('Enter');
    }
    const heading = ana.getByRole('heading', { name: /declaraciones · pregunta 1/i });
    await expect(heading).toBeVisible({ timeout: 45_000 });
    await expect(heading).toBeFocused();
    await expect(ana.getByText('una lámpara de lava')).toBeVisible();
    await expectAccessible(ana, 'revelado');
  } finally {
    for (const p of [ana, beto]) await p.getByRole('button', { name: /salir/i }).first().click().catch(() => {});
  }
});
