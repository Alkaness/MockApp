import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Runner for the E1 script only (npm run e1); no mock env override, the provider comes from .env.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) },
  },
  test: { environment: 'node', include: ['scripts/e1/run.e1.ts'] },
});
