// Keeps the upstream plugins in step: drawio-design and ste80-humanizer.
//
// Usage: npm run upstream:check    report the pinned and the latest upstream versions, and check the diagram palette
//        npm run upstream:sync     also move the pins to the latest versions and refresh vendor/
//
// Pins live in upstream.json and in .claude-plugin/marketplace.json. Each upstream is tracked by:
//   "tag"     the newest semver tag (for upstreams that publish releases)
//   "branch"  the head of `ref` (for upstreams with no tags)
// The script writes a Markdown summary to $UPSTREAM_REPORT (default .upstream-report.md) for the pull request body.
// It needs git and network access to GitHub. It never pushes or opens pull requests itself.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import config from '../driftless.config.ts';

const update = process.argv.includes('--update');
const LOCK = 'upstream.json';
const MARKETPLACE = '.claude-plugin/marketplace.json';
const PLUGIN = 'plugin/.claude-plugin/plugin.json';
const reportPath = process.env.UPSTREAM_REPORT ?? '.upstream-report.md';

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const writeJson = (p, data) => writeFileSync(p, `${JSON.stringify(data, null, 2)}\n`);
const short = (sha) => sha.slice(0, 7);

// Reads refs with `git ls-remote`, so no GitHub token is needed for public repos.
function remoteRefs(repo, pattern) {
  const out = execFileSync('git', ['ls-remote', `https://github.com/${repo}.git`, pattern], { encoding: 'utf8' });
  return out.trim().split('\n').filter(Boolean).map((line) => {
    const [sha, ref] = line.split('\t');
    return { sha, ref };
  });
}

const semver = (tag) => tag.replace(/^v/, '').split(/[.-]/).slice(0, 3).map((n) => Number.parseInt(n, 10));
const newer = (a, b) => {
  const [x, y] = [semver(a), semver(b)];
  for (let i = 0; i < 3; i += 1) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};

function latest(entry) {
  if (entry.track === 'tag') {
    const refs = remoteRefs(entry.repo, 'refs/tags/*');
    // An annotated tag lists its commit as "<tag>^{}". Prefer that commit.
    const tags = new Map();
    for (const { sha, ref } of refs) {
      const name = ref.replace('refs/tags/', '');
      if (name.endsWith('^{}')) tags.set(name.slice(0, -3), sha);
      else if (!tags.has(name)) tags.set(name, sha);
    }
    const names = [...tags.keys()].filter((t) => /^v?\d+\.\d+\.\d+$/.test(t));
    if (!names.length) throw new Error(`${entry.repo} has no semver tags. Set "track": "branch" in ${LOCK}.`);
    const ref = names.reduce((best, t) => (newer(t, best) ? t : best));
    return { ref, sha: tags.get(ref) };
  }
  const [head] = remoteRefs(entry.repo, `refs/heads/${entry.ref}`);
  if (!head) throw new Error(`${entry.repo} has no branch ${entry.ref}`);
  return { ref: entry.ref, sha: head.sha };
}

async function raw(repo, sha, path) {
  const res = await fetch(`https://raw.githubusercontent.com/${repo}/${sha}/${path}`);
  if (!res.ok) throw new Error(`Could not read ${path} from ${repo}@${short(sha)}: HTTP ${res.status}`);
  return res.text();
}

async function pluginVersion(repo, sha) {
  try {
    return JSON.parse(await raw(repo, sha, '.claude-plugin/plugin.json')).version ?? null;
  } catch {
    return null;
  }
}

// Light-mode hex values of the semantic colour roles in drawio-design's style guide.
// Each must be in diagrams.palette, or diagrams drawn with that colour will not follow the theme.
async function paletteGaps(entry, sha) {
  const guide = await raw(entry.repo, sha, entry.styleGuide);
  const roles = new Map();
  for (const line of guide.split('\n')) {
    const m = line.match(/^\|\s*`([a-z0-9-]+)`\s*\|[^|]*\|\s*`(#[0-9a-fA-F]{6})`/);
    if (m && !m[1].startsWith('terminal') && !m[1].startsWith('series')) roles.set(m[1], m[2].toLowerCase());
  }
  const palette = new Set(Object.keys(config.diagrams.palette).map((k) => k.toLowerCase()));
  return [...roles].filter(([, hex]) => !palette.has(hex)).map(([role, hex]) => `\`${role}\` ${hex}`);
}

const lock = readJson(LOCK);
const marketplace = readJson(MARKETPLACE);
const lines = [];
const changes = [];
let problems = 0;

for (const [name, entry] of Object.entries(lock.upstreams)) {
  const next = latest(entry);
  const moved = next.sha !== entry.sha;
  const version = moved ? await pluginVersion(entry.repo, next.sha) : entry.version;
  const from = `${entry.version ?? '?'} (${entry.track === 'tag' ? entry.ref : short(entry.sha)})`;
  const to = `${version ?? '?'} (${entry.track === 'tag' ? next.ref : short(next.sha)})`;
  const compare = `https://github.com/${entry.repo}/compare/${entry.sha}...${next.sha}`;
  console.log(moved ? `${name}: ${from} → ${to}` : `${name}: ${from}, up to date`);
  if (moved) {
    lines.push(`- **${name}**: ${from} → ${to}. [Changes](${compare})`);
    changes.push(name);
  }

  const sha = update ? next.sha : entry.sha;
  if (entry.styleGuide) {
    const gaps = await paletteGaps(entry, sha);
    if (gaps.length) {
      problems += 1;
      const msg = `${name} colours missing from diagrams.palette in driftless.config.ts: ${gaps.join(', ')}. Add them, with matching --d-* tokens in src/styles/tokens.css.`;
      console.warn(`WARNING ${msg}`);
      lines.push(`- ⚠️ ${msg}`);
    }
  }

  if (!update || !moved) continue;
  entry.sha = next.sha;
  entry.ref = next.ref;
  entry.version = version;
  const listing = marketplace.plugins.find((p) => p.name === name);
  if (!listing || typeof listing.source !== 'object') throw new Error(`${MARKETPLACE} has no github source for ${name}`);
  listing.source.ref = next.ref;
  listing.source.sha = next.sha;
  if (entry.vendor) {
    mkdirSync(entry.vendor.dir, { recursive: true });
    for (const file of entry.vendor.files) {
      writeFileSync(join(entry.vendor.dir, basename(file)), await raw(entry.repo, next.sha, file));
    }
    lines.push(`  - Refreshed \`${entry.vendor.dir}\` from ${short(next.sha)}.`);
  }
}

if (update && changes.length) {
  writeJson(LOCK, lock);
  writeJson(MARKETPLACE, marketplace);
  // Bump the driftless plugin's patch version, so `claude plugin update driftless` picks up the new pins.
  const plugin = readJson(PLUGIN);
  const [major, minor, patch] = plugin.version.split('.').map(Number);
  plugin.version = `${major}.${minor}.${patch + 1}`;
  writeJson(PLUGIN, plugin);
  lines.push(`- Bumped the driftless plugin to ${plugin.version}.`);
}

const title = changes.length ? `Upstream sync: ${changes.join(', ')}` : 'Upstream sync: no changes';
writeFileSync(reportPath, `${[title, '', ...(lines.length ? lines : ['All upstream plugins are up to date.'])].join('\n')}\n`);
if (!update && problems) process.exitCode = 1;
