import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const root = fileURLToPath(new URL('../', import.meta.url));
const env = {
  ...process.env,
  LLM_PROVIDER: 'mock',
  LLM_API_KEY: '',
  NEXT_TELEMETRY_DISABLED: '1',
};

for (const script of ['build', 'start']) {
  const result = spawnSync(npm, ['run', script], {
    cwd: root,
    env,
    stdio: 'inherit',
  });
  if (result.error) {
    console.error(result.error.message);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
