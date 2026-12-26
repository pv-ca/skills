#!/usr/bin/env node
/* Opens a screen in a real browser and measures what a script can judge, so the reviewer spends attention on use.
   CLI:    node probe.cjs <url|file.html> [--from DIR_WITH_PLAYWRIGHT] [--out DIR]
           node probe.cjs --pending DIR   lists the lines of DIR/checks.md without a result, one per kind of thing measured included
   Module: const { run, open, look, back, later, failStorage, spoilStorage } = require('.../probe.cjs')
           await run(url, [['name', 'desktop' | 'phone', async (page, look) => { ...; await look('step 2'); ...; return result; }], ...], { from })
   run() looks at the state each attack ends in, and look('name') at any state on the way: measurements, a picture (<name>.png)
   and the words on the screen (texts.txt) go to the folder of the script that called it (or { out }), each new fact once.
   Contrast over images or gradients is not judged (reported as skipped). */
const { createRequire } = require('module');
const path = require('path');
const fs = require('fs');

function playwright(from) {
  for (const dir of [from, process.env.PLAYWRIGHT_FROM, process.cwd(), __dirname].filter(Boolean)) {
    for (const name of ['playwright', '@playwright/test', 'playwright-core']) {
      try { return createRequire(path.join(path.resolve(dir), 'package.json'))(name); } catch { /* try the next one */ }
    }
  }
  throw new Error('Playwright not found: pass --from DIR (a project that has it in node_modules)');
}

const toUrl = (t) => (/^[a-z]+:\/\//i.test(t) ? t : 'file://' + path.resolve(t));
const SIZES = {
  desktop: { viewport: { width: 1366, height: 768 } },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};

const launch = (from) => { const { chromium } = playwright(from); return chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch()); };

/* Runs inside the page: notices a button that changes nothing, and focus that falls to nowhere. */
function watch() {
  if (window !== top) return; // the buttons of an embedded frame are not judged from here
  let scrolled = 0;
  addEventListener('scroll', () => { scrolled = Date.now(); }, true);
  const state = () => document.documentElement.outerHTML + location.href + [...document.querySelectorAll('*')].map((e) => (e.shadowRoot?.innerHTML || '') + (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) ? e.value + e.checked : '')).join('');
  // the words in front of the person: those of the panel over most of the screen, or of the page
  const front = () => {
    let e = document.elementFromPoint(innerWidth / 2, innerHeight / 2), top = document.body;
    for (; e && e !== document.body; e = e.parentElement) if (/fixed|absolute/.test(getComputedStyle(e).position) && e.offsetWidth * e.offsetHeight > innerWidth * innerHeight * 0.5) top = e;
    return new Set(top.innerText.split('\n').map((l) => l.trim()).filter((l) => l.length > 2));
  };
  addEventListener('click', (e) => {
    const el = e.target.closest?.('button,[role=button],a[href],input[type=submit],input[type=button]');
    if (!el || el.disabled) return;
    const name = (el.getAttribute('aria-label') || el.innerText || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 40), before = state(), at = Date.now(), entries = history.length, words = front();
    setTimeout(() => {
      const fact = (kind) => console.debug('[probe]', kind, '|', name), was = window.__probe || {};
      if (state() === before) { if (!el.matches('a') && scrolled < at && !document.querySelector('canvas,video')) fact('click that changed nothing on the screen (fine if it copies, prints or downloads)'); return; }
      if ((!document.activeElement || document.activeElement === document.body) && !(el.isConnected && el.checkVisibility())) fact('keyboard focus lost to the top of the page after');
      const now = front(), kept = [...now].filter((l) => words.has(l)).length, stays = now.size > 3 && kept < now.size * 0.4 && history.length === entries;
      if (stays && !was.stays) fact("opens another view, and the browser's Back leaves the page instead of closing it");
      window.__probe = { changed: true, stays: was.stays || stays, spoke: was.spoke || !!document.querySelector('[aria-live]:not([aria-live=off]),[role=status],[role=alert],[role=log],output') };
    }, 500);
  }, true);
}

async function visit(browser, target, size, context) {
  if (!SIZES[size]) throw new Error(`size must be desktop or phone, not "${size}"`);
  const page = await browser.newPage({ ...SIZES[size], ...context });
  const log = [], facts = []; // facts: what watch() notices, as [kind, control]
  const writes = new Map();
  page.on('pageerror', (e) => log.push('js error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') log.push('console error: ' + m.text()); else if (m.text().startsWith('[probe] ')) facts.push(m.text().slice(8).split(' | ')); });
  await page.addInitScript(watch);
  page.on('response', (r) => r.status() >= 400 && log.push(`http ${r.status()}: ${r.request().method()} ${r.url()}`));
  page.on('request', (r) => {
    if (/^(GET|HEAD|OPTIONS)$/.test(r.method())) return;
    const key = r.method() + ' ' + r.url() + ' ' + (r.postData() || '');
    if (Date.now() - (writes.get(key) || 0) < 1500) log.push('same write sent twice: ' + r.method() + ' ' + r.url());
    writes.set(key, Date.now());
  });
  await page.goto(toUrl(target), { waitUntil: 'load' });
  await page.waitForTimeout(300);
  return { page, log, facts };
}

async function open(target, size = 'desktop', { from, ...context } = {}) {
  const browser = await launch(from);
  try { return { ...(await visit(browser, target, size, context)), close: () => browser.close() }; } catch (e) { await browser.close(); throw e; }
}

/* Every attack gets a fresh page, up to six side by side; one that breaks is reported and the others go on. */
async function run(target, attacks, { from, out = path.dirname(require.main?.filename || path.resolve('x')), ...context } = {}) {
  const browser = await launch(from), queue = attacks.map((a, i) => [i, ...a]), results = [], news = {};
  const worker = async () => {
    for (let job; (job = queue.shift());) {
      const [i, name, size, attack] = job, r = (results[i] = { name, size });
      let page;
      try {
        const v = await visit(browser, target, size, context);
        page = v.page; r.log = v.log;
        page.setDefaultTimeout(5000);
        const see = (step) => look(page, step ? `${name} ${step}` : name, { out, size, news, focus: !step });
        try { r.result = await attack(page, see); } finally { await page.waitForTimeout(550); await see().catch(() => {}); for (const [kind, control] of v.facts) record(out, kind, { [`"${control}"`]: { times: 1 } }, `${name}, ${size}`, news); r.probe = await page.evaluate(() => window.__probe).catch(() => null); }
      } catch (e) { r.broke = String(e?.message ?? e).split('\n').slice(0, 3).join(' '); } finally { await page?.close(); }
    }
  };
  try { await Promise.all(Array.from({ length: Math.min(6, attacks.length) }, worker)); } finally { await browser.close(); }
  if (results.some((r) => r.probe?.changed) && !results.some((r) => r.probe?.spoke)) record(out, 'nothing announces what changed (a screen reader stays silent)', { 'no live region in any state of this run': { times: results.filter((r) => r.probe?.changed).length } }, 'this run', news);
  for (const r of results) {
    console.log(`\n[${r.name}] ${r.size}: ${r.broke ? 'THE SCRIPT BROKE (not a finding): ' + r.broke : typeof r.result === 'string' ? r.result : JSON.stringify(r.result)}`);
    if (r.log?.length) console.log('  ' + [...new Set(r.log)].slice(0, 8).join('\n  '));
  }
  print(`Measured on the way, not seen before (everything so far: ${path.join(out, 'measured.json')}; words: texts.txt; pictures: one per state)`, news, []);
  return results;
}

/* Measures, photographs and copies the words of the state the page is in. Returns only what no earlier look had found.
   The focus check moves the focus, which can fire the page's own handlers: it comes last, and not on a look in the middle of an attack. */
async function look(page, name, { out, size = page.viewportSize().width < 600 ? 'phone' : 'desktop', news = {}, focus = true } = {}) {
  out ||= path.dirname(require.main?.filename || path.resolve('x'));
  fs.mkdirSync(out, { recursive: true });
  const file = name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  await page.screenshot({ path: path.join(out, `${file}-${size}.png`) });
  const found = await measure(page), words = await page.evaluate(() => document.body.innerText.split('\n').map((l) => l.trim()).filter((l) => /\p{L}{2}/u.test(l)));
  const dull = focus ? await unseenFocus(page, out) : [];
  if (dull.length) found['focus cannot be seen on'] = Object.fromEntries(dull.map((d) => [d, { times: 1 }]));
  for (const [kind, items] of Object.entries(found)) record(out, kind, items, `${name}, ${size}`, news);
  const texts = path.join(out, 'texts.txt'), old = new Set(read(texts).split('\n')), fresh = [...new Set(words)].filter((l) => !old.has(l));
  if (fresh.length) fs.appendFileSync(texts, `\n## ${name}, ${size}\n${fresh.join('\n')}\n`);
  return news;
}

const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
/* Keeps in measured.json what no earlier look had found. Read and written with no await between, so side-by-side attacks do not overwrite each other. */
function record(out, kind, items, where, news) {
  const all = path.join(out, 'measured.json'), known = JSON.parse(read(all) || '{}');
  for (const [k, v] of Object.entries(items)) {
    if (known[kind]?.[k]) continue;
    ((known[kind] ||= {})[k] = { ...v, in: where });
    ((news[kind] ||= {})[k] = known[kind][k]);
  }
  fs.writeFileSync(all, JSON.stringify(known, null, 1));
}

/* Adds to checks.md a line for each kind of thing measured and lists the lines that have nothing after their arrow. */
function pending(dir) {
  const file = path.join(dir, 'checks.md');
  if (!fs.existsSync(file)) throw new Error(`no checks.md in ${dir}: write the list of checks first (step 2)`);
  let text = read(file);
  if (!/^##\s+Areas\b.*\n(?:(?!#).*\n)*?\s*[-*+]\s/m.test(text)) throw new Error(`no list under "## Areas" in ${file}: write there every area and flow of what was asked, one per line, so that none is skipped unnoticed (step 2)`);
  const add = Object.entries(JSON.parse(read(path.join(dir, 'measured.json')) || '{}')).filter(([kind]) => !text.includes(`measured: ${kind}`)).map(([kind, items]) => {
    const list = Object.entries(items);
    return `- measured: ${kind}: ${list.slice(0, 12).map(([k, v]) => `${k}${v.text ? ` "${v.text.replace(/\s+/g, ' ').slice(0, 30)}"` : ''} [${v.in}]`).join('; ')}${list.length > 12 ? `; and ${list.length - 12} more in measured.json` : ''} ->`;
  });
  if (add.length) fs.writeFileSync(file, (text = text.trimEnd() + '\n' + add.join('\n') + '\n'));
  const lines = text.split('\n').filter((l) => /^\s*([-*+]|\d+[.)])\s/.test(l)), open = lines.filter((l) => { const bare = l.replace(/"[^"]*"|“[^”]*”|`[^`]*`/g, 'x'); return !/->|→/.test(bare) || /(->|→)\s*$/.test(bare); });
  if (lines.every((l) => l.includes('measured: '))) throw new Error(`no check of yours in ${file}: write the list first (step 2)`);
  const seen = new Set(read(path.join(dir, 'first-look', 'texts.txt')).split('\n')), words = seen.size > 1 ? read(path.join(dir, 'texts.txt')).split('\n').filter((l) => l && !l.startsWith('## ') && !seen.has(l)) : [];
  if (words.length) console.log(`Words only you reached; read them as someone who has never seen the product:\n  ${words.slice(0, 150).join('\n  ')}\n`);
  console.log(open.length ? `${open.length} of ${lines.length} lines in ${file} have nothing after the arrow. Run them and write what you saw:\n${open.join('\n')}` : `nothing pending: ${lines.length} lines with a result`);
  return open.length;
}

/* Compares a picture of each kind of control with and without keyboard focus: the same picture means nobody can tell where they are. */
const focusSeen = {};
async function unseenFocus(page, key = '') {
  const seen = (focusSeen[key] ||= new Set()), dull = [];
  for (const h of (await page.$$('a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex="0"]')).slice(0, 80)) {
    const c = await h.evaluate((e) => {
      const r0 = e.getBoundingClientRect(), kind = `${e.tagName} ${e.type || ''} ${typeof e.className === 'string' ? e.className : ''} ${e.parentElement?.className}`;
      if (e.disabled || r0.width < 3 || r0.height < 3 || !e.checkVisibility({ visibilityProperty: true }) || r0.bottom < 0 || r0.top > innerHeight) return null;
      const t = document.elementFromPoint(r0.x + r0.width / 2, r0.y + r0.height / 2);
      if (!t || !(e.contains(t) || t.contains(e) || [...(e.labels || [])].some((l) => l.contains(t)))) return null;
      const x = Math.max(0, r0.x - 30), y = Math.max(0, r0.y - 14);
      return { kind, name: `${e.tagName.toLowerCase()} "${(e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`, clip: { x, y, width: Math.min(r0.width + 60, innerWidth - x), height: Math.min(r0.height + 28, innerHeight - y) } };
    }).catch(() => null);
    if (!c || seen.has(c.kind)) continue;
    seen.add(c.kind);
    const was = await page.evaluateHandle(() => document.activeElement);
    await page.keyboard.press('Shift'); // after a click the browser hides the ring until a key is used
    await h.evaluate((e) => e.focus({ preventScroll: true })); await page.waitForTimeout(120);
    const on = await page.screenshot({ clip: c.clip });
    await h.evaluate((e) => e.blur()); await page.waitForTimeout(120);
    if (on.equals(await page.screenshot({ clip: c.clip }))) dull.push(c.name);
    await was.evaluate((e) => e?.focus?.({ preventScroll: true }));
  }
  return dull;
}

/* Conditions people meet and a reviewer rarely sets up. Each one returns what to compare. */
async function back(page, control) { // opens something from where it is on the page, then the browser's Back
  await control.scrollIntoViewIfNeeded();
  const y = () => page.evaluate(() => Math.round(scrollY)), entries = () => page.evaluate(() => history.length), from = await y(), n = await entries();
  await control.click(); await page.waitForTimeout(500);
  if ((await entries()) === n) return 'opening it adds nothing to the history: Back leaves the page';
  await page.goBack(); await page.waitForTimeout(1200);
  return `scroll was ${from}, after Back it is ${await y()}; the page ${await page.evaluate(() => [document.body, document.documentElement].some((e) => getComputedStyle(e).overflowY === 'hidden')) ? 'NO LONGER SCROLLS' : 'still scrolls'}`;
}
const NOW = /\b(now|today|yesterday|current|agora|hoje|ontem|atual|ahora|hoy|ayer|actual)\b/i;
async function later(page, days = 100) { // same data, opened days later: what still says "now" or "today"?
  const lines = async () => (await page.evaluate(() => document.body.innerText.split('\n'))).map((l) => l.trim()).filter((l) => NOW.test(l)), before = await lines();
  await page.clock.setFixedTime(Date.now() + days * 864e5); await page.reload(); await page.waitForTimeout(500);
  return { days, before, after: await lines() };
}
const failStorage = (page) => page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; }); // then do the task: what does the screen say?
async function spoilStorage(page) { // saved data that can no longer be read: is the person told, or handed an empty or sample screen?
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) localStorage.setItem(k, '{'); }); await page.reload(); await page.waitForTimeout(500);
}
async function sweep(page) { // every width, not only the two usual ones
  const bad = [];
  for (let w = 320; w <= 1440; w += 40) { await page.setViewportSize({ width: w, height: 768 }); const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (over > 1) bad.push(`${w}px (+${over})`); }
  return bad;
}

function inPage() {
  const out = {};
  const add = (kind, el, note) => {
    const id = el.id ? '#' + el.id : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : '');
    const g = ((out[kind] ||= {})[id + (note ? ' ' + note : '')] ||= { times: 0, text: (el.innerText || el.placeholder || el.value || '').trim().slice(0, 50) });
    g.times++;
  };
  // 1-2px boxes are text meant only for screen readers
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  const off = (el) => el.closest('[disabled],[aria-disabled=true],[inert]');
  const fade = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
  const scheme = getComputedStyle(document.documentElement).colorScheme;
  const canvas = scheme.includes('dark') && (!scheme.includes('light') || matchMedia('(prefers-color-scheme: dark)').matches) ? [18, 18, 18] : [255, 255, 255];
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a, b) => a.slice(0, 3).map((v, i) => v * a[3] + b[i] * (1 - a[3]));
  const lum = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const back = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage !== 'none') return null;
      const c = rgba(s.backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] === 1) break;
    }
    return layers.reverse().reduce((b, l) => over(l, b), canvas);
  };
  const contrast = (el, style, what) => {
    const bg = back(el);
    if (!bg) return add('contrast not judged (image or gradient behind)', el);
    const c = rgba(style.color);
    c[3] *= fade(el) * (what.startsWith('placeholder') ? +style.opacity : 1);
    if (!c[3]) return;
    const r = ratio(over(c, bg), bg), size = parseFloat(style.fontSize), large = size >= 24 || (size >= 18.66 && +style.fontWeight >= 700);
    if (what === 'off ') { if (r < 3) add('disabled and hard to read (fine on an unavailable button, not on text people need)', el, `${r.toFixed(2)}:1`); } else if (r < (large ? 3 : 4.5) - 0.005) add('low contrast', el, `${what}${r.toFixed(2)}:1`);
  };
  const root = document.documentElement, phone = screen.width < 600, wide = root.clientWidth;
  const sel = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=menuitem],[role=checkbox],[role=switch],[onclick]';
  const stuck = [root, document.body].some((e) => /hidden|clip/.test(getComputedStyle(e).overflowX));
  if (phone && wide > screen.width + 1) out['no mobile viewport (the phone shows a shrunken desktop page)'] = { [`${wide}px layout`]: { times: 1 } };
  if (root.scrollWidth > wide + 1) out[stuck ? 'content past the page edge, out of reach' : 'page scrolls sideways'] = { [`${root.scrollWidth}px wide in ${wide}px`]: { times: 1 } };
  const small = [], bars = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (!shown(el)) continue;
    if (el.hidden && el.getAttribute('hidden') !== 'until-found') add('marked as hidden but showing', el);
    const s = getComputedStyle(el), text = [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    if (text) {
      contrast(el, s, off(el) ? 'off ' : '');
      const px = parseFloat(s.fontSize) * (el.ownerSVGElement ? el.getScreenCTM?.()?.a || 1 : 1);
      if (px < 11.95) small.push([px, el]);
      if (el.scrollWidth > el.clientWidth + 2 && s.display !== 'inline' && !/auto|scroll/.test(s.overflowX)) add(s.overflowX === 'visible' ? 'text spills out of its box' : 'text cut off', el, el.title ? '(has title)' : '');
    }
    if (/fixed|sticky/.test(s.position)) { const r = el.getBoundingClientRect(); if (r.width > innerWidth * 0.8 && r.height < innerHeight * 0.6 && (r.top < 2 && r.bottom > 0 || r.bottom > innerHeight - 2 && r.top < innerHeight)) bars.push([r.height, el]); }
    if (el.matches('input:not([type=checkbox],[type=radio],[type=range],[type=color],[type=file],[type=submit],[type=button]),textarea,select') && !off(el)) {
      const r = el.getBoundingClientRect(), edge = [el, el.parentElement, el.parentElement?.parentElement].filter((e) => e && e.offsetWidth <= r.width + 90 && e.offsetHeight <= r.height + 24).map((e) => {
        const c = getComputedStyle(e), b = back(e.parentElement);
        return !b || c.boxShadow !== 'none' ? 21 : Math.max(ratio(over(rgba(c.backgroundColor), b), b), ...['Top', 'Bottom'].map((d) => (parseFloat(c[`border${d}Width`]) ? ratio(over(rgba(c[`border${d}Color`]), b), b) : 1)));
      });
      if (Math.max(...edge) < 3) add('field edge hard to see (under 3:1)', el, `${Math.max(...edge).toFixed(2)}:1`);
      if (el.value) contrast(el, s, 'value ');
      else if (el.placeholder) contrast(el, getComputedStyle(el, '::placeholder'), 'placeholder ');
    }
  }
  const textOf = (e) => (e?.innerText || e?.textContent || '').trim();
  if (small.length) { const px = small.map((x) => x[0]); out['text under 12px'] = { [`${Math.min(...px).toFixed(1)} to ${Math.max(...px).toFixed(1)}px`]: { times: small.length, text: small.sort((a, b) => a[0] - b[0]).slice(0, 5).map((x) => textOf(x[1]).slice(0, 18)).join(' / ') } }; }
  const taken = bars.reduce((n, b) => n + b[0], 0) / innerHeight;
  if (phone && taken > 0.2) out['fixed bars take the screen'] = { [`${Math.round(taken * 100)}% of the height (${bars.map((b) => Math.round(b[0]) + 'px').join(' + ')})`]: { times: 1 } };
  // siblings where the chosen one differs only in looks
  for (const p of new Set([...document.querySelectorAll('button,[role=button],[role=tab],a[href]')].filter(shown).map((e) => e.parentElement))) {
    const kids = [...p.children].filter((e) => e.matches('button,[role=button],[role=tab],a[href]') && shown(e)), count = (c) => kids.filter((e) => e.classList.contains(c)).length;
    const most = [...new Set(kids.flatMap((e) => [...e.classList]))].sort((a, b) => count(b) - count(a))[0], g = kids.filter((e) => e.classList.contains(most)), shared = [...(g[0]?.classList || [])].filter((c) => g.every((e) => e.classList.contains(c)));
    if (g.length < 2 || !shared.length || g.some((e) => ['aria-pressed', 'aria-selected', 'aria-current', 'aria-checked'].some((a) => e.hasAttribute(a)))) continue;
    const odd = g.filter((e) => e.classList.length > shared.length), rest = g.find((e) => !odd.includes(e));
    // a main button beside a secondary one also differs: only a name or a role says that something is chosen
    const chosen = odd[0] && (p.closest('[role=tablist],[role=listbox],[role=radiogroup]') || [...odd[0].classList].some((c) => !shared.includes(c) && /activ|ativ[ao]|select|selecion|current|atual|chosen|escolhid|checked|marcad|pressed|(^|-|_)(on|open)$/i.test(c)));
    if (chosen && odd.length === 1 && rest &&['backgroundColor', 'color', 'borderBottomColor', 'fontWeight'].some((k) => getComputedStyle(odd[0])[k] !== getComputedStyle(rest)[k])) add('chosen option shown only by its looks (screen readers are not told)', odd[0]);
  }
  if (![...document.querySelectorAll('h1,[role=heading][aria-level="1"]')].some(shown)) out['view without a main heading (h1)'] = { [document.title || 'this view']: { times: 1 } };
  const bar = [...document.querySelectorAll('[class*=progress],[class*=meter]')].find(shown);
  if (bar && !document.querySelector('progress,meter,[role=progressbar],[role=meter]')) add('progress bar that only shows as a drawing', bar);
  const head = [['a description', 'meta[name=description]'], ['a preview for sharing', 'meta[property^="og:"]'], ...(location.protocol === 'file:' ? [['an icon', 'link[rel~=icon]']] : [])].filter(([, q]) => !document.querySelector(q)).map(([n]) => n);
  if (head.length) out['page without (matters if it is public)'] = { [head.join(', ')]: { times: 1 } };
  if (document.querySelector('input[type=email],input[type=tel],input[autocomplete*=email],input[name*=cpf i]') && !/privac|lgpd|gdpr|dados pessoais|personal data|datos personales/i.test(document.body.innerText)) out['asks for personal data and never mentions privacy'] = { form: { times: 1 } };
  const broken = document.body.innerText.match(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]|\b(NaN|undefined|Infinity)\b|\[object \w+\]|Invalid Date/);
  if (broken) out['broken text'] = { [/[\ud800-\udfff]/.test(broken[0]) ? 'half of an emoji' : broken[0]]: { times: 1 } };
  const said = (document.documentElement.lang || '').slice(0, 2);
  if (!said) out['page does not declare its language'] = { html: { times: 1 } };
  const common = { en: /\b(the|you|is|are|have|would|like|and|to|of|please|my|for|with|do|it)\b/gi, pt: /\b(o|os|as|de|do|da|que|não|para|uma?|com|em|você|se|por|na|no|ou|ao)\b/gi, es: /\b(el|los|las|del|que|para|una?|con|en|usted|por|y|al|su)\b/gi };
  for (const el of said ? document.querySelectorAll('p,li,h1,h2,h3,label,button,td') : []) {
    const t = textOf(el), n = t.split(/\s+/).length;
    if (n < 4 || !shown(el)) continue;
    const [[l, a], [, b]] = Object.entries(common).map(([k, r]) => [k, (t.match(r) || []).length / n]).sort((x, y) => y[1] - x[1]);
    if (a >= 0.25 && a > 1.8 * b && l !== (el.closest('[lang]')?.lang || said).slice(0, 2)) add('text in another language without lang (read aloud with the wrong accent)', el, l);
  }
  let moves = 0, calm = false;
  const rules = (list) => { for (const r of list) { if (/prefers-reduced-motion/.test(r.conditionText || '')) calm = true; else if (r.style?.animationName && r.style.animationName !== 'none') moves++; if (r.cssRules) rules(r.cssRules); } };
  for (const sheet of document.styleSheets) try { rules(sheet.cssRules); } catch { /* another site's sheet */ }
  if (moves && !calm) out['animations ignore "reduce motion"'] = { [`${moves} rules`]: { times: 1 } };
  const modal = [...document.querySelectorAll('dialog:modal,[aria-modal=true]')].filter(shown).pop();
  const clippedAt = (el, x, y) => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const b = e.getBoundingClientRect(); if (getComputedStyle(e).overflow !== 'visible' && (x < b.left || x > b.right || y < b.top || y > b.bottom)) return true; } return false; };
  // a panel over most of the screen is a window on top, not something in the way
  const windowOver = (hit, el) => { for (let e = hit; e && !e.contains(el); e = e.parentElement) if (e.offsetWidth * e.offsetHeight > innerWidth * innerHeight * 0.5) return true; return false; };
  // how far the box around it scrolls sideways: a little is a spill, a lot is a row of cards or a table made to scroll
  const sideways = (el) => { for (let e = el.parentElement; e; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return e.scrollWidth / e.clientWidth; return 1; };
  const names = {};
  for (const el of document.querySelectorAll(sel)) {
    if (!shown(el) || el.disabled) continue;
    const r = el.getBoundingClientRect(), field = /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
    const name = [el.getAttribute('aria-label'), ...(el.getAttribute('aria-labelledby') || '').split(/\s+/).map((i) => i && textOf(document.getElementById(i))),
      field ? [...(el.labels || [])].map(textOf).join('') : textOf(el), el.title, field && /^(submit|button|reset)$/.test(el.type) && (el.value || el.type !== 'button'),
      ...(field ? [] : [...el.querySelectorAll('img[alt],[aria-label],svg title')].map((i) => i.alt || i.getAttribute('aria-label') || i.textContent))].some((n) => n === true || (n && n.trim()));
    if (!name) add(field ? 'field without a label' : 'control without a name', el);
    const called = (el.getAttribute('aria-label') || (field ? [...(el.labels || [])].map(textOf).join(' ') : textOf(el))).trim().replace(/\s+/g, ' ');
    if (called && !/radio|checkbox/.test(el.type)) (names[(field ? 'field ' : 'button ') + called.slice(0, 40)] ||= []).push(el);
    if (r.right > wide + 2 && (r.left < wide || sideways(el) > 1) && sideways(el) < 1.3) add('control past the side of the screen', el, `ends at ${Math.round(r.right)} of ${wide}px`);
    const min = phone ? 44 : 24, box = /radio|checkbox/.test(el.type) && el.labels?.[0]?.getBoundingClientRect(), h = Math.max(r.height, box?.height || 0), w = Math.max(r.width, box?.width || 0);
    if (getComputedStyle(el).display !== 'inline' && (h < min - 0.5 || w < min - 0.5)) add(`touch target under ${min}px`, el, `${Math.round(w)}x${Math.round(h)}`);
    if (phone && field && !/checkbox|radio|range|button|submit|color|file/.test(el.type) && parseFloat(getComputedStyle(el).fontSize) < 16) add('field text under 16px (iPhone zooms the page)', el, getComputedStyle(el).fontSize);
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x > 0 && y > 0 && x < innerWidth && y < innerHeight && !el.closest('[inert]') && (!modal || modal.contains(el)) && !clippedAt(el, x, y)) {
      const hit = document.elementFromPoint(x, y);
      if (hit && !el.contains(hit) && !hit.contains(el) && !windowOver(hit, el) && !(el.labels && [...el.labels].some((l) => l.contains(hit)))) add('control covered by something else', el, 'by ' + (hit.id ? '#' + hit.id : hit.tagName.toLowerCase() + '.' + String(hit.className).split(' ')[0]));
    }
  }
  for (const k in names) if (names[k].length > (k.startsWith('field') ? 1 : 2)) (out['same name on several controls (out of sight, nobody can tell them apart)'] ||= {})[k] = { times: names[k].length };
  const ids = {};
  for (const el of document.querySelectorAll('[id]')) (ids[el.id] ||= []).push(el);
  for (const k in ids) if (ids[k].length > 1) (out['repeated id (label or error can go to the wrong field)'] ||= {})['#' + k] = { times: ids[k].length };
  return out;
}

const measure = (page) => page.evaluate(inPage);

function print(title, found, log) {
  console.log(`\n## ${title}`);
  for (const [kind, items] of Object.entries(found)) {
    const list = Object.entries(items);
    console.log(`- ${kind}: ${list.length}`);
    for (const [k, v] of list.slice(0, 6)) console.log(`    ${k}${v.times > 1 ? ` x${v.times}` : ''}${v.text ? `  "${v.text.replace(/\s+/g, ' ')}"` : ''}${v.in ? `  [${v.in}]` : ''}`);
    if (list.length > 6) console.log(`    ... and ${list.length - 6} more`);
  }
  if (log.length) console.log('- while loading:\n    ' + [...new Set(log)].slice(0, 8).join('\n    '));
  if (!Object.keys(found).length && !log.length) console.log('- nothing found by the script');
}

async function main() {
  const a = process.argv.slice(2), opt = (n) => { const i = a.indexOf(n); return i < 0 ? undefined : a.splice(i, 2)[1]; };
  const from = opt('--from'), list = opt('--pending'), dir = path.resolve(opt('--out') || 'ux-critique-shots');
  if (list) process.exit(pending(path.resolve(list)) ? 1 : 0);
  if (!a[0]) { console.error('usage: node probe.cjs <url|file.html> [--from DIR] [--out DIR]\n       node probe.cjs --pending DIR'); process.exit(2); }
  fs.mkdirSync(dir, { recursive: true });
  const browser = await launch(from), logs = [], news = {};
  try {
    await Promise.all([['desktop', 'light'], ['phone', 'light'], ['desktop', 'dark'], ['phone', 'dark']].map(async ([size, colorScheme]) => {
      const { page, log } = await visit(browser, a[0], size, { colorScheme });
      await look(page, `first view ${colorScheme}`, { out: dir, size, news });
      logs.push(...log);
      if (colorScheme === 'dark') return;
      if (size === 'phone') {
        const { days, before, after } = await later(page), same = before.filter((l) => after.includes(l));
        if (same.length) news[`still says this ${days} days later, with the same data`] = Object.fromEntries(same.slice(0, 6).map((l) => [l.slice(0, 80), { times: 1 }]));
      } else { const bad = await sweep(page); if (bad.length) news['scrolls sideways at these widths'] = { [bad.join(', ')]: { times: 1 } }; }
    }));
  } finally { await browser.close(); }
  print(`First view, desktop and phone, light and dark (pictures, measured.json and texts.txt in ${dir})`, news, logs);
  console.log('\nThis covers only the state that loads first. run() measures every state your attacks reach.');
}

module.exports = { open, run, look, measure, back, later, failStorage, spoilStorage, pending };
if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
