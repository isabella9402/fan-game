// The baked street must be the one the sources draw: `python art/build.py --check` compares hashes.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const script = fileURLToPath(new URL('../art/build.py', import.meta.url));
// Windows calls it `python`; `python3` there is often only a shortcut to the store, which fails.
const python = ['python3', 'python'].find((command) => spawnSync(command, ['--version']).status === 0);
const WHY_SKIPPED = 'No Python here, so stale art is not checked: run `python art/build.py --check` where there is one.';

describe('the baked art', () => {
  // The check needs the standard library only, no Pillow or fontTools.
  it('matches the map and the drawing files', (context) => {
    if (!python) {
      console.warn(WHY_SKIPPED);
      context.skip(WHY_SKIPPED);
    }
    const check = spawnSync(python!, [script, '--check'], { encoding: 'utf8' });
    expect(check.status, `${check.stdout}${check.stderr}`).toBe(0);
  });
});
