// Creates the same demo workspace on every run, for screenshots and clips.
// Run it once on a fresh stack (see compose.yml): node examples/open-webui/demo/seed.mjs
//
// The demo account is in account.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { demoAdmin } from './account.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const base = (process.env.APP_URL ?? 'http://127.0.0.1:8080').replace(/\/$/, '');

let token = '';
async function api(method, path, body, { form } = {}) {
  const headers = token ? { authorization: `Bearer ${token}` } : {};
  if (body && !form) headers['content-type'] = 'application/json';
  const res = await fetch(`${base}${path}`, { method, headers, body: form ?? (body ? JSON.stringify(body) : undefined) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path}: HTTP ${res.status} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

for (let i = 0; i < 60; i += 1) {
  try { if ((await fetch(`${base}/health`)).ok) break; } catch { /* not up yet */ }
  await new Promise((r) => setTimeout(r, 2000));
}

// 1. The first account becomes the admin.
try {
  token = (await api('POST', '/api/v1/auths/signup', demoAdmin)).token;
  console.log('Created the admin account');
} catch {
  token = (await api('POST', '/api/v1/auths/signin', { email: demoAdmin.email, password: demoAdmin.password })).token;
  console.log('Signed in to the existing admin account. The stack is already seeded: run "docker compose down -v" for a clean seed.');
  process.exit(0);
}

// 2. A second user and a group.
const sam = await api('POST', '/api/v1/auths/add', { name: 'Sam Lee', email: 'sam@example.com', password: demoAdmin.password, role: 'user' });
await api('POST', '/api/v1/auths/add', { name: 'Priya Shah', email: 'priya@example.com', password: demoAdmin.password, role: 'pending' });
const group = await api('POST', '/api/v1/groups/create', { name: 'Support team', description: 'People who answer customer questions' });
await api('POST', `/api/v1/groups/id/${group.id}/users/add`, { user_ids: [sam.id] });
console.log('Added users and the Support team group');

// 3. A knowledge base with two documents.
const kb = await api('POST', '/api/v1/knowledge/create', { name: 'Team handbook', description: 'How our team works: onboarding, support hours and tools' });
for (const name of ['onboarding.md', 'support-hours.md']) {
  const form = new FormData();
  form.append('file', new Blob([readFileSync(join(here, 'content', name))], { type: 'text/markdown' }), name);
  const file = await api('POST', '/api/v1/files/?process=true', null, { form });
  await api('POST', `/api/v1/knowledge/${kb.id}/file/add`, { file_id: file.id });
}
console.log('Created the Team handbook knowledge base');

// 4. A prompt, a custom model and a folder.
await api('POST', '/api/v1/prompts/create', {
  command: 'summarize',
  name: 'Summarize',
  content: 'Summarize the text below in three short bullet points.\n\n{{CLIPBOARD}}',
  tags: ['writing'],
});
await api('POST', '/api/v1/models/create', {
  id: 'handbook-helper',
  base_model_id: 'demo-assistant',
  name: 'Handbook helper',
  meta: {
    description: 'Answers questions from the Team handbook',
    capabilities: { file_upload: true, citations: true },
    knowledge: [{ ...kb, type: 'collection' }],
    suggestion_prompts: [{ content: 'How does onboarding work?' }, { content: 'When is support open?' }],
  },
  params: { system: 'You answer questions about how our team works. Use the Team handbook and cite it.' },
});
await api('POST', '/api/v1/folders/', { name: 'Onboarding' });
// Mark this version's "What's new" dialog as seen, so it does not cover screenshots.
const { version } = await api('GET', '/api/version');
await api('POST', '/api/v1/users/user/settings/update', { ui: { version } });
console.log('Created the Summarize prompt, the Handbook helper model and the Onboarding folder');

writeFileSync(join(here, '.seeded'), new Date().toISOString());
console.log(`Done. Sign in at ${base} as ${demoAdmin.email}.`);
