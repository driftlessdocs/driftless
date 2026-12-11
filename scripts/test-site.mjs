// Builds the CI test site in test/fixture, then checks the output with check-fixture.mjs.
// It sets DRIFTLESS_ROOT in Node, not in the npm script, so it runs the same in every shell, cmd.exe included.
import { spawnSync } from 'node:child_process';

const env = { ...process.env, DRIFTLESS_ROOT: 'test/fixture' };
const run = (cmd) => spawnSync(cmd, { stdio: 'inherit', env, shell: true }).status ?? 1;
process.exit(run('npm run build') || run('node scripts/check-fixture.mjs'));
