// All client behaviour for the docs shell. Pages stay readable if this does not load.

type Doc = { title: string; href: string; tab: string; group: string; description: string; headings: string[]; text: string };
type Sample = { question: string; answer: string[]; sources: { title: string; href: string }[] };

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
};
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* storage may be blocked */ } },
  remove(k: string) { try { localStorage.removeItem(k); } catch { /* storage may be blocked */ } },
};
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
$$('[data-mod-key]').forEach((k) => { if (isMac) k.textContent = `⌘${k.dataset.modKey}`; });

/* Theme */
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const themeButtons = $$('[data-theme-mode]');
const setTheme = (mode: string) => {
  if (mode === 'system') store.remove('driftless-theme');
  else store.set('driftless-theme', mode);
  showTheme(mode);
};
const showTheme = (mode: string) => {
  document.documentElement.dataset.theme = mode === 'system' ? (systemDark.matches ? 'dark' : 'light') : mode;
  themeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeMode === mode)));
};
showTheme(store.get('driftless-theme') ?? 'system');
themeButtons.forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.themeMode!)));
// The header toggle (ThemeToggle) saves the theme itself. Keep the sidebar buttons in step with it.
document.addEventListener('driftless-theme-change', (e) => showTheme((e as CustomEvent<string>).detail));
systemDark.addEventListener('change', () => {
  if (!store.get('driftless-theme')) showTheme('system');
});

/* Dropdown menus */
const closeMenus = (except?: Element) => $$('[data-menu]').forEach((m) => {
  if (m === except) return;
  $('[data-menu-panel]', m)!.hidden = true;
  $('[aria-expanded]', m)?.setAttribute('aria-expanded', 'false');
});
$$('[data-menu]').forEach((m) => {
  const btn = $('[aria-expanded]', m)!;
  const panel = $('[data-menu-panel]', m)!;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeMenus(m);
    panel.hidden = !panel.hidden;
    btn.setAttribute('aria-expanded', String(!panel.hidden));
  });
});
document.addEventListener('click', () => closeMenus());

/* Mobile navigation */
const sidebar = $('#sidebar')!;
const backdrop = $('.nav-backdrop')!;
const navBtn = $('[data-nav-open]')!;
const setNav = (open: boolean) => {
  sidebar.classList.toggle('is-open', open);
  backdrop.hidden = !open;
  navBtn.setAttribute('aria-expanded', String(open));
};
navBtn.addEventListener('click', () => setNav(!sidebar.classList.contains('is-open')));
backdrop.addEventListener('click', () => setNav(false));

/* Keep the sidebar position between pages */
try {
  const saved = sessionStorage.getItem('driftless-nav');
  if (saved) sidebar.scrollTop = Number(saved);
  addEventListener('pagehide', () => sessionStorage.setItem('driftless-nav', String(sidebar.scrollTop)));
} catch { /* storage may be blocked */ }
const activeLink = $('.nav-link.is-active', sidebar);
if (activeLink) {
  const a = activeLink.getBoundingClientRect();
  const s = sidebar.getBoundingClientRect();
  if (a.top < s.top || a.bottom > s.bottom) activeLink.scrollIntoView({ block: 'center' });
}

/* Code blocks: copy button */
const flash = (btn: HTMLElement, label: string, done: string) => {
  btn.textContent = done;
  setTimeout(() => { btn.textContent = label; }, 1500);
};
$$('pre.astro-code').forEach((pre) => {
  const wrap = el('div', 'code');
  pre.replaceWith(wrap);
  wrap.append(pre);
  pre.tabIndex = 0;
  const btn = el('button', 'code-copy', 'Copy');
  btn.type = 'button';
  btn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(pre.innerText); flash(btn, 'Copy', 'Copied'); }
    catch { flash(btn, 'Copy', 'Failed'); }
  });
  wrap.append(btn);
});

/* Tabs */
$$('[data-tabs]').forEach((box) => {
  const buttons = $$<HTMLButtonElement>(':scope > .tab-list > button', box);
  const panels = [...$('[data-panels]', box)!.children] as HTMLElement[];
  const show = (i: number) => {
    buttons.forEach((b, n) => { b.setAttribute('aria-selected', String(n === i)); b.tabIndex = n === i ? 0 : -1; });
    panels.forEach((p, n) => { p.hidden = n !== i; });
  };
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => show(i));
    b.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      const next = (i + step + buttons.length) % buttons.length;
      show(next);
      buttons[next].focus();
    });
  });
  show(0);
  box.dataset.ready = '';
});

/* Copy page */
$$('[data-copy-page]').forEach((btn) => btn.addEventListener('click', async () => {
  const label = $('.split-main span')!;
  try {
    const res = await fetch(`${location.pathname.replace(/\/$/, '')}.md`);
    if (!res.ok) throw new Error(String(res.status));
    await navigator.clipboard.writeText(await res.text());
    flash(label, 'Copy page', 'Copied');
  } catch {
    flash(label, 'Copy page', 'Copy failed');
  }
}));

/* On this page */
const tocLinks = $$<HTMLAnchorElement>('[data-toc-link]');
if (tocLinks.length) {
  const heads = tocLinks.map((a) => document.getElementById(a.dataset.tocLink!)).filter(Boolean) as HTMLElement[];
  const update = () => {
    let current = heads[0];
    for (const h of heads) if (h.getBoundingClientRect().top <= 130) current = h;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = heads[heads.length - 1];
    tocLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.tocLink === current.id));
  };
  addEventListener('scroll', update, { passive: true });
  update();
}

/* Search index, shared by search and Ask */
let index: Promise<Doc[]> | null = null;
const loadIndex = () => (index ??= fetch('/search.json').then((r) => r.json()).catch(() => { index = null; return []; }));
const stopWords = new Set(['how', 'do', 'does', 'the', 'what', 'which', 'can', 'to', 'in', 'of', 'for', 'is', 'are', 'my', 'an', 'and', 'about']);
const terms = (query: string) => query.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter((w) => w.length > 1 && !stopWords.has(w));
const highlight = (target: HTMLElement, text: string, query: string) => {
  const words = terms(query).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  target.textContent = '';
  if (!words.length) { target.textContent = text; return; }
  text.split(new RegExp(`(${words.join('|')})`, 'gi')).forEach((part, i) => target.append(i % 2 ? el('mark', '', part) : part));
};
const searchDocs = (docs: Doc[], query: string) => {
  const words = terms(query);
  if (!words.length) return [];
  return docs
    .map((d) => {
      const title = d.title.toLowerCase();
      const heads = d.headings.join(' ').toLowerCase();
      const desc = `${d.description} ${d.group}`.toLowerCase();
      const text = d.text.toLowerCase();
      let score = 0;
      let matched = 0;
      for (const w of words) {
        const s = (title.includes(w) ? 10 : 0) + (heads.includes(w) ? 4 : 0) + (desc.includes(w) ? 3 : 0) + (text.includes(w) ? 1 : 0);
        if (s) matched++;
        score += s;
      }
      return { d, score, matched };
    })
    .filter((r) => r.matched >= Math.ceil(words.length * 0.5))
    .sort((a, b) => b.matched - a.matched || b.score - a.score)
    .map((r) => r.d);
};

/* Search dialog */
const dialog = $<HTMLDialogElement>('#search-dialog')!;
const input = $<HTMLInputElement>('#search-input')!;
const results = $('#search-results')!;
let active = 0;
const setActive = (i: number) => {
  const rows = $$('.search-row', results);
  if (!rows.length) return;
  active = (i + rows.length) % rows.length;
  rows.forEach((r, n) => { r.classList.toggle('is-active', n === active); r.setAttribute('aria-selected', String(n === active)); });
  rows[active].scrollIntoView({ block: 'nearest' });
};
const row = (cls: string, title: string, meta: string) => {
  const r = el('a', `search-row ${cls}`);
  r.setAttribute('role', 'option');
  r.append(el('strong', '', title), el('small', '', meta));
  return r;
};
const renderSearch = async () => {
  const q = input.value.trim();
  const docs = await loadIndex();
  if (q !== input.value.trim()) return;
  results.replaceChildren();
  if (!q) {
    results.append(el('p', 'search-empty', 'Enter a word to search the docs.'));
    return;
  }
  const hits = searchDocs(docs, q).slice(0, 6);
  hits.forEach((d) => {
    const r = row('', d.title, [d.tab, d.group].filter(Boolean).join(' › '));
    highlight($('strong', r)!, d.title, q);
    r.href = d.href;
    results.append(r);
  });
  if (!hits.length) results.append(el('p', 'search-empty', 'No pages match. Try another word.'));
  results.append(el('p', 'search-label', 'Ask'));
  const ask = row('search-ask', `Can you tell me about ${q}?`, '');
  highlight($('strong', ask)!, `Can you tell me about ${q}?`, q);
  ask.href = '#';
  ask.addEventListener('click', (e) => { e.preventDefault(); dialog.close(); void askQuestion(q); });
  results.append(ask);
  setActive(0);
};
const openSearch = () => {
  if (dialog.open) return;
  dialog.showModal();
  input.select();
  void renderSearch();
};
$$('[data-search-open]').forEach((b) => b.addEventListener('click', openSearch));
input.addEventListener('input', () => void renderSearch());
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
  if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
  if (e.key === 'Enter') { e.preventDefault(); $$('.search-row', results)[active]?.click(); }
});
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

/* Ask. With ask.endpoint set in driftless.config.ts, questions go to that endpoint. Without it, Ask shows samples and search matches. */
const panel = $('#ask-panel')!;
const log = $('[data-ask-log]', panel)!;
const askData: { endpoint: string; samples: Sample[] } = JSON.parse($('#ask-data')!.textContent || '{}');
const samples = askData.samples ?? [];
const panelInput = $<HTMLInputElement>('#ask-panel-input')!;
const setAsk = (open: boolean) => {
  panel.hidden = !open;
  document.body.classList.toggle('ask-open', open);
  if (open) panelInput.focus();
};
const sourceList = (items: { title: string; href: string }[]) => {
  const list = el('div', 'ask-sources');
  items.forEach((s) => { const a = el('a', '', s.title); a.href = s.href; list.append(a); });
  return list;
};
async function askQuestion(question: string) {
  setAsk(true);
  $('[data-ask-empty]', log)?.remove();
  log.append(el('p', 'ask-q', question));
  const reply = el('div', 'ask-a');
  log.append(reply);
  const sample = samples.find((s) => s.question.toLowerCase() === question.toLowerCase());
  if (askData.endpoint) {
    reply.append(el('p', 'ask-note', 'Thinking'));
    try {
      // The endpoint receives { question, page } and returns { answer: string[], sources: { title, href }[] }.
      const res = await fetch(askData.endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question, page: location.pathname }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data: Omit<Sample, 'question'> = await res.json();
      reply.replaceChildren();
      (data.answer ?? []).forEach((p) => reply.append(el('p', '', p)));
      if (data.sources?.length) reply.append(sourceList(data.sources));
    } catch {
      reply.replaceChildren(el('p', 'ask-note', 'Ask could not answer. Try again, or search the docs.'));
    }
  } else if (sample) {
    reply.append(el('p', 'ask-note', 'Sample answer'));
    sample.answer.forEach((p) => reply.append(el('p', '', p)));
    reply.append(sourceList(sample.sources));
  } else {
    const hits = searchDocs(await loadIndex(), question).slice(0, 4);
    reply.append(el('p', 'ask-note', 'Not connected yet'));
    reply.append(el('p', '', hits.length ? 'Ask cannot answer yet. These pages match your question.' : 'Ask cannot answer yet. No pages match your question.'));
    if (hits.length) reply.append(sourceList(hits.map((h) => ({ title: h.title, href: h.href }))));
  }
  log.scrollTop = log.scrollHeight;
}
$$('[data-ask-open]').forEach((b) => b.addEventListener('click', () => setAsk(Boolean(panel.hidden))));
$('[data-ask-close]')!.addEventListener('click', () => setAsk(false));
$$('[data-ask-sample]').forEach((b) => b.addEventListener('click', () => void askQuestion(b.dataset.askSample!)));
$$('[data-ask-page]').forEach((b) => b.addEventListener('click', () => {
  setAsk(true);
  panelInput.value = `About "${b.dataset.askPage}": `;
}));
$$<HTMLFormElement>('[data-ask-form]').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault();
  const field = $<HTMLInputElement>('input', f)!;
  const q = field.value.trim();
  if (!q) return;
  field.value = '';
  void askQuestion(q);
}));

/* Keyboard */
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeMenus();
    setNav(false);
    if (!dialog.open && !panel.hidden) setAsk(false);
  }
  if (!(e.metaKey || e.ctrlKey)) return;
  const key = e.key.toLowerCase();
  if (key === 'k') { e.preventDefault(); openSearch(); }
  if (key === 'i') { e.preventDefault(); setAsk(Boolean(panel.hidden)); }
});
