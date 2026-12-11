import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export interface TestProfile {
  name?: string;
  favorite?: string;
  skins?: Record<string, string>;
  settings?: Record<string, unknown>;
}

/** Entra con un perfil local ya creado (sin pasar por la bienvenida). Sonido apagado por defecto. */
export async function enter(page: Page, route = '/', p: TestProfile = {}) {
  await page.goto('/');
  await page.evaluate(
    (p) =>
      localStorage.setItem(
        'hdp.profile.v1',
        JSON.stringify({ onboarded: true, name: p.name ?? 'E2E', favorite: p.favorite ?? 'sergio', skins: p.skins ?? {}, settings: { sound: false, music: false, reducedMotion: true, ...p.settings } }),
      ),
    p,
  );
  await page.goto(`/#${route}`);
  await page.reload();
}

/**
 * Errores de la página. Se ignora el aviso de CSP del script que Netlify inyecta en sus
 * vistas previas (no es nuestro y la política lo bloquea a propósito).
 */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Content Security Policy/i.test(m.text())) errors.push(m.text());
  });
  return errors;
}

/** Auditoría WCAG 2.2 AA (+ buenas prácticas) sin infracciones. */
export async function expectAccessible(page: Page, label: string) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  const summary = r.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`);
  expect(summary, `axe en ${label}`).toEqual([]);
}
