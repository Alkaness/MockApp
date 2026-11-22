import { existsSync, readFileSync } from 'node:fs';

/** Fails the e2e run if the app server connected outside the machine (AC-501). */
export default function netTeardown() {
  const log = process.env.NET_GUARD_LOG!;
  if (existsSync(log)) {
    throw new Error(
      `Server connected outside the machine (AC-501):\n${readFileSync(log, 'utf8')}`,
    );
  }
}
