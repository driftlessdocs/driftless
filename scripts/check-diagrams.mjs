// Checks the diagrams that a change touches, between the merge base of --base and HEAD.
// For each changed docs/diagrams/<name>.drawio or .svg, it fails if:
// - half or more of the old cells are gone, so the file looks regenerated and manual edits can be lost;
// - the .drawio file changed and its .svg export did not;
// - the .svg loads anything from another host.
//
// Usage: npm run check:diagrams -- --base origin/main
// It reads git only. It never changes files.
import { execFileSync } from 'node:child_process';
import { root } from './lib/site.mjs';

const args = process.argv.slice(2);
const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : undefined;
if (!base) {
  console.error('Usage: check:diagrams --base <ref>   (for example origin/main)');
  process.exit(2);
}
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }).trim();
const show = (rev, path) => { try { return git('show', `${rev}:${path}`); } catch { return ''; } };
// Paths in git are relative to the repo top, and the site folder can be a subfolder.
const dir = `${git('rev-parse', '--show-prefix')}docs/diagrams/`;
const from = git('merge-base', base, 'HEAD');
const changed = git('diff', '--name-only', from, 'HEAD', '--', dir).split('\n').filter(Boolean);
const names = [...new Set(changed.filter((f) => /\.(drawio|svg)$/.test(f)).map((f) => f.slice(dir.length).replace(/\.(drawio|svg)$/, '')))];
const ids = (xml) => new Set([...xml.matchAll(/<(?:mxCell|object|UserObject)\b[^>]*?\sid="([^"]+)"/g)].map((m) => m[1]));

const problems = [];
for (const name of names) {
  const drawio = `${dir}${name}.drawio`;
  const before = ids(show(from, drawio));
  const after = ids(show('HEAD', drawio));
  const gone = [...before].filter((id) => !after.has(id)).length;
  if (before.size >= 5 && after.size && gone / before.size >= 0.5) {
    problems.push(`${name}: ${gone} of ${before.size} cells are gone. The file looks regenerated, so manual edits can be lost. Edit the diagram in place.`);
  }
  if (changed.includes(drawio) && after.size && !changed.includes(`${dir}${name}.svg`)) {
    problems.push(`${name}: the .drawio file changed but the .svg did not. Run \`npm run diagrams -- ${name}\`.`);
  }
  if (/@import|<link\b|(?:href|src)="https?:|url\(\s*["']?https?:/i.test(show('HEAD', `${dir}${name}.svg`))) {
    problems.push(`${name}: the .svg loads something from another host. Export it again with \`npm run diagrams -- ${name}\`.`);
  }
}

if (!names.length) console.log('No diagrams changed.');
else if (!problems.length) console.log(`Diagrams checked: ${names.join(', ')}. No problems.`);
else console.log(problems.map((p) => `- ${p}`).join('\n'));
process.exit(problems.length ? 1 : 0);
