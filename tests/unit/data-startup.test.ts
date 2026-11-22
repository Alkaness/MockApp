import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parse, stringify } from 'yaml';
import { register } from '../../instrumentation';

describe('data validation at server startup (FR-007)', () => {
  let root: string | undefined;

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    if (root) rmSync(root, { recursive: true, force: true });
  });

  it('starts with the real curated data without network access', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('offline'));

    await expect(register()).resolves.toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('refuses startup when a real YAML file has invalid rubric weights', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    root = mkdtempSync(path.join(tmpdir(), 'mockup-startup-'));
    cpSync(path.join(process.cwd(), 'data'), path.join(root, 'data'), {
      recursive: true,
    });
    const file = path.join(root, 'data/rubric/default.yaml');
    const rubric = parse(readFileSync(file, 'utf8'));
    rubric.criteria[0].weight = 0.1;
    writeFileSync(file, stringify(rubric));
    vi.spyOn(process, 'cwd').mockReturnValue(root);

    await expect(register()).rejects.toThrow(/weights must sum to 1/);
  });
});
