import { defineConfig, devices } from '@playwright/test';

// ─────────────────────────────────────────────────────────────
// Pruebas de extremo a extremo.
//  · Sin E2E_BASE_URL: compila el cliente y arranca un servidor local con PGlite en memoria
//    (base de datos desechable). Se ejecuta TODO.
//  · Con E2E_BASE_URL (p. ej. la vista previa de Netlify): esa vista previa comparte la base de
//    datos de producción, así que se excluyen las pruebas @mutante (partidas que entrarían en las
//    clasificaciones reales). Solo navegación, accesibilidad y salas multijugador efímeras.
// ─────────────────────────────────────────────────────────────

const remote = process.env.E2E_BASE_URL;
const PORT = 8788;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 60_000,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  grepInvert: remote ? /@mutante/ : undefined,
  use: {
    baseURL: remote ?? `http://localhost:${PORT}`,
    trace: 'off',
    screenshot: 'only-on-failure',
    ...(process.env.PW_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } } : {}),
  },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'móvil', use: { ...devices['Pixel 7'] }, grep: /@movil/ },
  ],
  webServer: remote
    ? undefined
    : {
        command: 'npm run build -w client && npm run start',
        url: `http://localhost:${PORT}/api/config`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env: { PORT: String(PORT), PGLITE_PATH: 'memory', DATABASE_URL: '', ANTHROPIC_API_KEY: '', ADMIN_PASSWORD: '', REGISTER_PER_MINUTE: '600' },
      },
});
