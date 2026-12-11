import { defineConfig } from 'vitest/config';
import os from 'node:os';
import path from 'node:path';

// Base de datos en memoria (PGlite) y secreto temporal: los tests nunca tocan data/ ni llaman a la API de Claude.
const tmp = path.join(os.tmpdir(), `hdp-test-${process.pid}-${Date.now()}`);

export default defineConfig({
  test: {
    env: { DATA_DIR: tmp, PGLITE_PATH: 'memory', DATABASE_URL: '', JUDGE_DISABLED: '1', SERVER_SECRET: 'test-secret-test-secret-test-secret' },
    pool: 'forks',
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
