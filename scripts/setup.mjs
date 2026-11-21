import { constants } from 'node:fs';
import { access, copyFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

async function exists(name) {
  try {
    await access(new URL(`../${name}`, import.meta.url));
    return true;
  } catch {
    return false;
  }
}

function run(args) {
  const result = spawnSync(npm, args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
  });
  if (result.error) {
    console.error(result.error.message);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (!(await exists('.env'))) {
  await copyFile(
    new URL('../.env.example', import.meta.url),
    new URL('../.env', import.meta.url),
    constants.COPYFILE_EXCL,
  );
  console.log('Created .env with mock mode enabled.');
}

run([(await exists('package-lock.json')) ? 'ci' : 'install']);
if (!process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
  run(['exec', '--no', '--', 'playwright', 'install', 'chromium']);
}

console.log('Dependencies and browser are ready. Run npm run dev.');
console.log('Run npm run setup:repo once to initialize Git and agent tooling.');
