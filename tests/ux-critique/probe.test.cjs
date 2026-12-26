/* node tests/ux-critique/probe.test.cjs DIR_WITH_PLAYWRIGHT   (PROBE=path tests another copy) */
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { open, run, measure, pending } = require(process.env.PROBE || '../../skills/ux-critique/scripts/probe.cjs');
const from = process.argv[2], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-'));
const file = (name, body, head = '<meta name="viewport" content="width=device-width">') => { const f = path.join(dir, name + '.html'); fs.writeFileSync(f, `<!doctype html><html lang="en"><meta charset="utf-8">${head}<style>body{margin:0;background:#fff;color:#111;font:16px sans-serif}button{min-width:60px;min-height:48px}</style><body>${body}`); return f; };
const at = async (f, size, act, ctx) => { const { page, log, close } = await open(f, size, { from, ...ctx }); try { if (act) await act(page); return { found: await measure(page), log }; } finally { await close(); } };
const has = (found, kind, what) => Object.entries(found).some(([k, items]) => k.startsWith(kind) && Object.keys(items).some((i) => i.includes(what)));
const cases = {
  async names() {
    const { found } = await at(file('names', `<select id="s0"><option>Choose a role</option></select><textarea id="t0">start</textarea><button id="v0" value="delete"></button><button id="m0" aria-labelledby="gone"></button>
      <button id="ok1"><svg aria-label="Close" width="9" height="9"></svg></button><button id="ok2"><svg width="9" height="9"><title>Close</title></svg></button><label>Name <input id="ok3"></label><span id="lb">City</span><input id="ok4" aria-labelledby="lb">`), 'desktop');
    for (const id of ['s0', 't0']) assert(has(found, 'field without a label', id), 'missed ' + id);
    for (const id of ['v0', 'm0']) assert(has(found, 'control without a name', id), 'missed ' + id);
    for (const id of ['ok1', 'ok2', 'ok3', 'ok4']) assert(!has(found, 'field without', id) && !has(found, 'control without', id), 'false alarm ' + id);
  },
  async targets() {
    const f = file('targets', '<button id="slim" style="min-width:0;width:30px;height:48px;padding:0">x</button><label id="l" style="display:flex;min-height:48px;width:200px"><input type="checkbox" id="c"> Active</label>');
    const { found } = await at(f, 'phone');
    assert(has(found, 'touch target', 'slim'), 'missed 30px wide'); assert(!has(found, 'touch target', '#c'), 'false alarm: labelled checkbox');
    assert(!has((await at(f, 'desktop')).found, 'touch target', '#c'), 'false alarm: labelled checkbox on desktop');
  },
  async covered() {
    const f = file('covered', '<button id="under" style="position:absolute;top:100px;left:100px">Save</button><div style="position:absolute;top:90px;left:90px;width:200px;height:90px;background:#eee"></div>');
    assert(has((await at(f, 'desktop')).found, 'control covered', 'under'), 'missed covered');
    const m = file('modal', '<button id="back" style="position:absolute;top:350px;left:640px">Save</button><dialog id="d"><div style="width:500px;height:300px"><button id="in">Ok</button></div></dialog>');
    assert(!has((await at(m, 'desktop', (p) => p.evaluate(() => document.getElementById('d').showModal()))).found, 'control covered', 'back'), 'false alarm behind a modal');
    const s = file('scroller', '<div style="height:100px;overflow:auto"><button id="far" style="margin-top:200px">Save</button></div><div style="height:400px;background:#eee">other</div>');
    assert(!has((await at(s, 'desktop')).found, 'control covered', 'far'), 'false alarm inside a scroller');
  },
  async sideways() {
    assert(has((await at(file('wide', '<div style="width:900px">x</div>'), 'phone')).found, 'page scrolls sideways', ''), 'missed sideways');
    const none = (await at(file('nometa', '<p>x</p>', ''), 'phone')).found;
    assert(!has(none, 'page scrolls sideways', '') && has(none, 'no mobile viewport', ''), 'page without viewport meta');
    assert(!has((await at(file('clip', '<style>html,body{overflow-x:hidden}</style><div style="width:900px">x</div>'), 'phone')).found, 'page scrolls sideways', ''), 'false alarm: clipped page cannot scroll');
  },
  async clipped() {
    const { found } = await at(file('clipped', `<span id="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;white-space:nowrap">Open menu</span><pre id="pre" style="width:200px;overflow-x:auto">${'long '.repeat(30)}</pre><div id="cut" style="width:80px;overflow:hidden;white-space:nowrap">Maria Aparecida do Nascimento</div><div id="spill" style="width:80px">Wolfeschlegelsteinhausen</div>`), 'desktop');
    assert(!has(found, 'text cut off', 'sr') && !has(found, 'text cut off', 'pre'), 'false alarm: sr-only or scroller');
    assert(has(found, 'text cut off', 'cut') && has(found, 'text spills', 'spill'), 'missed cut or spill');
  },
  async contrast() {
    const { found } = await at(file('contrast', `<p id="bad" style="color:#999">pale</p><div style="opacity:.4"><p id="faded">faded</p></div><div style="opacity:0"><p id="ghost" style="color:#ccc">hidden</p></div>
      <input id="val" aria-label="a" value="typed" style="color:#bbb;background:#fff"><input id="dis" aria-label="b" disabled placeholder="Search"><input id="ph" aria-label="c" placeholder="Search"><style>#ph::placeholder,#dis::placeholder{color:#bbb}</style>`), 'desktop');
    for (const id of ['bad', 'faded', 'val', 'ph']) assert(has(found, 'low contrast', id), 'missed ' + id);
    for (const id of ['ghost', 'dis']) assert(!has(found, 'low contrast', id), 'false alarm ' + id);
    const dark = file('dark', '<style>:root{color-scheme:light dark}body{background:none;color:light-dark(#111,#eee)}</style><p id="t">text</p>');
    assert(!has((await at(dark, 'desktop', null, { colorScheme: 'dark' })).found, 'low contrast', 't'), 'false alarm: dark canvas');
  },
  async writes() {
    const f = file('writes', '<button id="b">Save</button>');
    const twice = (init) => (p) => p.route('**/api*', (r) => setTimeout(() => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: '{}' }), 50)).then(() => p.evaluate(async (i) => { await Promise.all([fetch('http://x.test/api', i), fetch('http://x.test/api', i)]); }, init));
    assert((await at(f, 'desktop', twice({ method: 'POST', body: 'a' }))).log.some((l) => l.startsWith('same write')), 'missed double write');
    assert(!(await at(f, 'desktop', twice({ method: 'HEAD' }))).log.some((l) => l.startsWith('same write')), 'false alarm: HEAD');
    const bad = await at(f, 'desktop', (p) => p.route('**/api*', (r) => r.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' }, body: '' })).then(() => p.evaluate(() => fetch('http://x.test/api'))));
    assert(bad.log.some((l) => l.startsWith('http 500')), 'missed http 500');
  },
  async paths() {
    await assert.rejects(open(path.join(dir, 'missing.html'), 'desktop', { from })); await assert.rejects(open(file('p', 'x'), 'tablet', { from }), /desktop or phone/);
    const r = await run(file('run', '<input id="q" aria-label="q">'), [['types', 'desktop', async (p) => { await p.fill('#q', 'a'); return p.inputValue('#q'); }], ['fresh', 'phone', (p) => p.inputValue('#q')], ['breaks', 'desktop', () => { throw new Error('boom'); }]], { from, out: path.join(dir, 'paths') });
    assert.equal(r[0].result, 'a'); assert.equal(r[1].result, ''); assert.match(r[2].broke, /boom/);
  },
  async clicks() {
    const views = (live) => `<div id="a"><button id="go" onclick="document.getElementById('a').remove();document.getElementById('b').hidden=false">Next</button><button id="dead">Save</button><p>One thing</p><p>Two things</p></div>
      <div id="b" hidden style="min-height:90vh"><p>Third thing</p><p>Fourth thing</p><p>Fifth thing</p><p>Sixth thing</p></div>${live ? '<p role="status"></p>' : ''}`;
    const go = async (name, live) => { const out = path.join(dir, name); await run(file(name, views(live)), [['go', 'desktop', async (p) => { await p.click('#dead'); await p.waitForTimeout(600); await p.click('#go'); }]], { from, out }); return JSON.parse(fs.readFileSync(path.join(out, 'measured.json'), 'utf8')); };
    const [quiet, spoken] = await Promise.all([go('quiet', false), go('spoken', true)]);
    assert(has(quiet, 'click that changed nothing', 'Save') && !has(quiet, 'click that changed nothing', 'Next'), 'dead click');
    assert(has(quiet, 'opens another view', 'Next') && has(quiet, 'keyboard focus lost', 'Next'), 'missed lost Back or focus');
    assert(has(quiet, 'nothing announces', '') && !has(spoken, 'nothing announces', ''), 'announcements');
  },
  async looking() { // looking must not change what the next step finds
    const out = path.join(dir, 'looking'), f = file('looking', `<input id="q" aria-label="q" onchange="document.getElementById('m').textContent='changed'"><p id="m">as typed</p><button id="ring">Ring</button><button id="dull" class="d">Dull</button><style>.d:focus{outline:none}</style>`);
    const r = await run(f, [['typed', 'desktop', async (p, look) => { await p.focus('#q'); await p.keyboard.type('abc'); await look('step'); return p.innerText('#m'); }]], { from, out });
    assert.equal(r[0].result, 'as typed', 'a look on the way fired change'); assert(!fs.readFileSync(path.join(out, 'texts.txt'), 'utf8').includes('changed'), 'words read after the focus check');
    const seen = JSON.parse(fs.readFileSync(path.join(out, 'measured.json'), 'utf8'))['focus cannot be seen on'] || {};
    assert(seen['button "Dull"'] && !seen['button "Ring"'], 'focus ring');
  },
  async frames() {
    const out = path.join(dir, 'frames'), f = file('frames', `<iframe id="f" srcdoc="<button id='pay'>Pay</button>"></iframe><button id="dark" onclick="document.documentElement.classList.toggle('dark')">Dark</button><style>.dark body{background:#000!important}</style>
      <button id="comp" onclick="document.getElementById('h').shadowRoot.querySelector('b').textContent='two'">Comp</button><div id="h"></div><script>document.getElementById('h').attachShadow({mode:'open'}).innerHTML='<b>one</b>'</script>`);
    await run(f, [['go', 'desktop', async (p) => { await p.frameLocator('#f').locator('#pay').click(); await p.click('#dark'); await p.waitForTimeout(600); await p.click('#comp'); await p.waitForTimeout(600); }]], { from, out });
    const found = JSON.parse(fs.readFileSync(path.join(out, 'measured.json'), 'utf8'));
    for (const n of ['Pay', 'Dark', 'Comp']) assert(!has(found, 'click that changed nothing', n), 'false dead click: ' + n);
  },
  async siblings() {
    const { found } = await at(file('siblings', `<style>.p{background:#114;color:#fff}.active{font-weight:700}</style><div><button class="b">Cancel</button><button class="b p">Save</button></div><div><button class="t active">Day</button><button class="t">Week</button></div>
      <div style="width:390px;overflow-x:auto;display:flex"><div style="flex:0 0 300px"></div><div style="flex:0 0 300px"><button id="card" style="width:250px">Open</button></div></div>
      <div style="width:390px;overflow-y:auto"><input id="spill" aria-label="x" style="width:420px"></div>`), 'phone');
    assert(!has(found, 'chosen option', 'button.b'), 'false alarm: main button beside a secondary one'); assert(has(found, 'chosen option', 'button.t'), 'missed the active tab');
    assert(!has(found, 'control past the side', 'card'), 'false alarm: card in a row that scrolls'); assert(has(found, 'control past the side', 'spill'), 'missed the spill');
  },
  async thrown() {
    const r = await run(file('thrown', '<h1>x</h1>'), [['ok', 'desktop', () => 'done'], ['bad', 'desktop', () => { throw 'boom'; }], ['none', 'desktop', () => Promise.reject()]], { from, out: path.join(dir, 'thrown') });
    assert.equal(r[0].result, 'done'); assert.match(r[1].broke, /boom/); assert(r[2].broke, 'a rejection with no reason');
  },
  async list() {
    const out = path.join(dir, 'list'), md = path.join(out, 'checks.md'), quiet = async (f) => { const say = console.log; console.log = () => {}; try { return f(); } finally { console.log = say; } };
    fs.mkdirSync(out); await assert.rejects(quiet(() => pending(out)), /no checks\.md/);
    fs.writeFileSync(path.join(out, 'measured.json'), '{"low contrast":{"p 2:1":{"times":1,"text":"pale","in":"x"}}}');
    fs.writeFileSync(md, '- open -> seen\n'); await assert.rejects(quiet(() => pending(out)), /every area and flow/);
    fs.writeFileSync(md, '## Areas\n\n## Checks\n- open -> seen\n'); await assert.rejects(quiet(() => pending(out)), /every area and flow/, 'empty list of areas accepted');
    fs.writeFileSync(md, '## Areas\n- Notes: find, write -> used\n## Checks\n- open → close ->\n- done twice -> two records\n- no arrow\n1. numbered ->\n+ plus ->\n- button "A -> B" does it\n- quoted -> "back at the top"\n');
    assert.equal(await quiet(() => pending(out)), 6); assert.equal(await quiet(() => pending(out)), 6, 'measured line added twice');
    fs.writeFileSync(md, fs.readFileSync(md, 'utf8').replace(/(->|arrow|does it)$/gm, '-> seen')); assert.equal(await quiet(() => pending(out)), 0);
  },
};
(async () => {
  const results = await Promise.all(Object.entries(cases).map(([n, f]) => f().then(() => [n, 'ok'], (e) => [n, 'FAIL ' + e.message.split('\n')[0]])));
  fs.rmSync(dir, { recursive: true }); // only the folder created above
  console.log('\n' + results.map((r) => r.join(': ')).join('\n')); process.exitCode = results.some((r) => r[1] !== 'ok') ? 1 : 0;
})();
