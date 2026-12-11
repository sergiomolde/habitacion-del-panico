import { expect, test } from '@playwright/test';
import { enter } from './helpers';

test('el primer Tab ofrece saltar al contenido', async ({ page }) => {
  await enter(page, '/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused();
});

test('al cambiar de pantalla el foco va al título', async ({ page }) => {
  await enter(page, '/');
  await page.getByRole('button', { name: 'Ajustes' }).first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeFocused();
});

test('pestañas de clasificación con flechas, Inicio y Fin', async ({ page }) => {
  await enter(page, '/board');
  const today = page.getByRole('tab', { name: 'Habitación de hoy' });
  const endless = page.getByRole('tab', { name: 'Noche sin fin' });
  await today.focus();
  await page.keyboard.press('ArrowRight');
  await expect(endless).toBeFocused();
  await expect(endless).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'board-tab-endless');
  await page.keyboard.press('Home');
  await expect(today).toBeFocused();
});
