// Finds the folder of an installed npm package, the way Node looks for it from this framework:
// in its own node_modules first, then in each parent node_modules. It works when a package's
// "exports" hide package.json, which require.resolve cannot read then.
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);

export function packageDir(name) {
  const dir = (require.resolve.paths(name) ?? []).map((p) => join(p, name)).find((p) => existsSync(join(p, 'package.json')));
  if (!dir) throw new Error(`Package ${name} is not installed. Run npm install.`);
  return dir;
}
