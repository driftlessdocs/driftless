// The "Edit this page" link: the page's .mdx file in GitHub's web editor. Framework code: set editLink in driftless.config.ts.
import { execFileSync } from 'node:child_process';
import config from '@site/driftless.config';

const options = config.editLink === false ? null : (config.editLink ?? {});
const repo = options?.repo ?? config.docsRepo;

// The site folder's path inside its git repo, such as "docs-site/". Empty at the repo root, or when git is not available.
const gitPrefix = () => {
  try {
    return execFileSync('git', ['-C', process.env.DRIFTLESS_ROOT ?? '.', 'rev-parse', '--show-prefix'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};
const folder = options?.path !== undefined ? options.path.replace(/^\/+|\/+$/g, '') : gitPrefix().replace(/\/+$/, '');
const prefix = folder ? `${folder}/` : '';

/** The GitHub edit URL for a page, or undefined when editLink is false or no repo is set. */
export const editHref = (slug: string) =>
  options && repo ? `https://github.com/${repo}/edit/${options.branch ?? 'main'}/${prefix}docs/pages/${slug}.mdx` : undefined;
