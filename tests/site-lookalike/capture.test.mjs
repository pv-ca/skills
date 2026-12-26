// node --test capture.test.mjs     needs a Chromium, no network
// One test for each way a capture used to go wrong without saying so.
import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe } from 'node:test'
import { it } from '../shard.mjs'
import { fileURLToPath } from 'node:url'

const dir = mkdtempSync(join(tmpdir(), 'capture-test-'))
const program = fileURLToPath(new URL('../../skills/site-lookalike/measure.mjs', import.meta.url))
const measure = (...args) => new Promise((ok) => execFile(process.execPath, [program, ...args], { timeout: 90_000 }, (e, out, err) => ok({ code: e?.code ?? 0, text: out + err })))

const CSS = `* { box-sizing: border-box; margin: 0 } body { background: #efefef; color: #111; font: 18px/24px Arial, sans-serif }
  h1 { font-size: 32px; line-height: 38px; padding: 40px 26px } .part { width: 300px; height: 200px; margin: 700px 0 0 26px; background: #0a7d32; color: #fff }`
const TEXT = '<h1>A plain page</h1><p>Some words that belong to the page and stay.</p>'
const cookies = (buttons, attributes = 'style="position:fixed;bottom:0;left:0;right:0;padding:20px;background:#fff"') =>
  `<div id="notice" ${attributes}><p>We use cookies to improve your visit and to measure traffic.</p>${buttons}</div>`
const button = (words, asks, then = "document.getElementById('notice').remove()") => `<button onclick="fetch('/clicked/${asks}'); ${then}">${words}</button>`
const reveal = (once) => `<script>const o = new IntersectionObserver((l) => l.forEach((e) => e.isIntersecting ? e.target.style.opacity = 1 : ${once ? '0' : 'e.target.style.opacity = 0'}), { threshold: .3 }); document.querySelectorAll('.part').forEach((p) => { p.style.opacity = 0; p.style.transition = 'opacity .3s'; o.observe(p) })</script>`
const PAGES = {
  '/long': TEXT + '<div style="height:11800px"></div><p>The very last line</p>',
  '/reveals': TEXT + '<div class="part">Part one</div><div class="part">Part two</div><div class="part">Part three</div>' + reveal(false),
  '/reveals-once': TEXT + '<div class="part">Part one</div><div class="part">Part two</div><div class="part">Part three</div>' + reveal(true),
  '/refusable': TEXT + cookies(button('Accept all', 'accept') + button('Reject all', 'reject')),
  '/portuguese': TEXT + cookies(button('Aceitar todos', 'accept') + button('Somente os necessários', 'reject')),
  '/reloads': TEXT + `<script>if (!sessionStorage.no) document.body.insertAdjacentHTML('beforeend', \`${cookies(button('Accept', 'accept') + button('Decline', 'reject', 'sessionStorage.no = 1; location.reload()'))}\`)</script>`,
  '/late': TEXT + `<script>setTimeout(() => document.body.insertAdjacentHTML('beforeend', \`${cookies(button('Accept', 'accept') + button('Reject', 'reject'))}\`), 1200)</script>`,
  '/only-accept': TEXT + '<div style="position:fixed;inset:0;background:rgba(0,0,0,.5)"></div>' + cookies(button('Accept', 'accept') + button('Settings', 'settings')) + '<div style="height:2000px"></div><p>Below the lock</p><style>html, body { overflow: hidden; height: 100% }</style>',
  '/shadow': TEXT + `<div id="host"></div><script>document.getElementById('host').attachShadow({ mode: 'open' }).innerHTML = \`${cookies(button('Accept', 'accept', '') + button('Deny', 'reject', "this.getRootNode().getElementById('notice').remove()"))}\`</script>`,
  '/in-the-page': cookies(button('Accept additional cookies', 'accept') + button('Reject additional cookies', 'reject', "document.getElementById('notice').innerHTML = '<p>You rejected additional cookies. You can change this at any time in your settings.</p><button>Hide this message</button>'"), 'class="cookie-notice"') + TEXT,
  '/framed': TEXT + '<div style="position:fixed;inset:auto 0 0"><iframe id="sp_message_iframe_1" title="Cookie consent" src="/frame" style="width:100%;height:200px"></iframe></div>',
  '/window': TEXT + `<div id="w" style="position:fixed;inset:0;background:rgba(0,0,0,.6)"><div style="margin:200px auto;width:300px;padding:40px;background:#fff">You seem to be in Brazil <button onclick="fetch('/clicked/go')">Go there</button><button aria-label="Close this" onclick="fetch('/clicked/close'); document.getElementById('w').remove()">×</button></div></div>`,
  '/window-escape': TEXT + `<dialog id="w" style="width:100%;height:100%;max-width:none;max-height:none">Our letter <button onclick="fetch('/clicked/go')">Sign up</button></dialog><script>document.getElementById('w').showModal()</script>`,
  '/window-offers': TEXT + `<div style="position:fixed;inset:0;background:#fff">Twenty per cent off <a href="/clicked/link">Close</a> <a href="//127.0.0.1/clicked/away">X</a> <button onclick="fetch('/clicked/deals')">× See deals</button><button onclick="fetch('/clicked/accept')">Close and accept</button><button aria-label="Share on X" onclick="fetch('/clicked/share')">X</button></div>`,
  '/window-shadow': TEXT + `<x-modal style="position:fixed;inset:0;background:#fff"></x-modal><script>const m = document.querySelector('x-modal'); m.attachShadow({ mode: 'open' }).innerHTML = '<p>Choose a country</p><button>Close</button>'; m.shadowRoot.querySelector('button').onclick = () => { fetch('/clicked/close'); m.remove() }</script>`,
  '/window-leaves': TEXT + `<div style="height:3000px"></div><p>The end</p><div id="w" style="position:fixed;inset:0;background:#fff">Members only</div><script>addEventListener('scroll', () => scrollY > 1500 && document.getElementById('w')?.remove())</script>`,
  '/pinned-hero': `<div style="position:fixed;inset:0;background:#123;color:#fff"><p style="margin:300px">A big opening</p><button onclick="fetch('/clicked/close')">Close</button></div><div style="height:900px"></div><div style="position:relative;background:#fff;height:1500px">${TEXT}</div>`,
  '/window-stays': TEXT + `<div style="position:fixed;inset:0;background:#fff">Members only <button onclick="fetch('/clicked/go')">Join</button></div>`,
  '/app': `<div style="position:fixed;inset:0;overflow:auto;background:#fff"><main>${TEXT}<button onclick="fetch('/clicked/close')">Close</button></main></div>`,
  '/frame': cookies(button('Accept', 'accept'), ''),
  '/not-a-banner': TEXT + `<div style="position:fixed;top:0;right:0;background:#fff">Join the team? ${button('Accept', 'accept', '')}${button('Decline', 'reject', '')}</div><footer>Terms, privacy, help, careers and everything else about us. ${button('Cookie settings', 'settings', '')}</footer>`,
  '/recipe': `<main><h1>Butter cookies</h1><p>Mix the butter and the sugar, then rest the dough for an hour before baking.</p>${button('OK', 'accept', '')}</main>`,
  '/dark': `<style>@media (prefers-color-scheme: dark) { body { background: #101010; color: #fafafa } }</style>` + TEXT,
  '/phone': '<style>.d { margin-left: 600px } @media (max-width: 500px) { .d { margin: 3000px 0 0 20px } }</style>' + TEXT + '<p class="d">Moves on a phone</p>',
  '/moved': TEXT,
  '/words': `<style>.up { text-transform: uppercase; font-feature-settings: "ss02" } .x { opacity: .85 } @media (min-width: 777px) { .up { color: #222 } }</style><div id="ground"></div><div style="height:9px;background:radial-gradient(#ccc 1px, transparent 1px) 0 0/17px 17px"></div>${TEXT}<p class="up x">Small letters</p><button>Menu <svg width="16" height="12"><rect width="16" height="12"/></svg></button><picture><source media="(min-width: 9999px)" srcset="/never"><img width="90" height="30" alt=""></picture><svg width="60" height="20"><text y="15">Drawn word</text></svg><ul>${['Alpha', 'Beta', 'Gamma', 'Delta'].map((w) => `<li><b>${w}</b><p>About it</p><i>More</i></li>`).join('')}</ul><div>Loose words<section><p>Inner words</p></section></div>`,
  '/reloads-midway': `${TEXT}<div style="height:3000px"></div><p>The very end</p><script>setInterval(() => { if (window.__live && !sessionStorage.again) { sessionStorage.again = 1; location.reload() } }, 20)</script>`,
  '/bare': `<link rel="stylesheet" href="/no-such-sheet.css">${TEXT}`,
  '/bare-once': `<link rel="stylesheet" href="/sheet-second-time.css">${TEXT}`,
  '/built': `<style>@font-face { font-family: Theirs; src: local("DejaVu Sans"), local("Arial"), local("Helvetica"), url("letters/theirs.woff2") } @font-face { font-family: Unused; src: url("letters/unused.woff2") }
    header { position: fixed; top: 0; left: 0; width: 100%; height: 90px; background: #fff } header.small { height: 40px } .row { display: flex; gap: 24px; margin-top: 200px; font-family: Theirs } .row div { flex: 1; padding: 10px }</style>
    <header>Pinned words</header>${TEXT}<div class="row"><div>Open 24/\u202f7</div><div>Second</div></div><div style="height:3000px"></div><script>addEventListener("scroll", () => document.querySelector("header").classList.toggle("small", scrollY > 50))</script>`,
  '/restless': '<p id="n">One</p><img src="/never" loading="lazy" style="display:none"><script>let n = 0; setInterval(() => { document.getElementById("n").style.color = n++ % 2 ? "#111" : "#c00" }, 700)</script>' + TEXT + '<div style="height:2000px"></div>',
  '/late-reload': TEXT + `<div class="part">Part one</div><div class="part">Part two</div><div class="part">Part three</div><script>if (!sessionStorage.no) setTimeout(() => document.body.insertAdjacentHTML('beforeend', \`${cookies(button('Accept', 'accept') + button('Decline', 'reject', 'sessionStorage.no = 1; location.reload()'))}\`), 4000)</script>`,
  '/selected': TEXT + cookies(button('Accept only selected', 'selected') + button('Continue without changing settings', 'unchanged')),
  '/no-button': TEXT + cookies('<a href="https://example.com/privacy">Learn more</a>'),
  '/linked-word': TEXT + `<div style="position:fixed;bottom:0">This site uses <a href="https://example.com/">cookies</a> to remember what you prefer. ${button('Reject', 'reject', 'this.parentNode.remove()')}</div>`,
  '/pinned': `<div style="position:fixed;top:0;background:#fff">Home, products, prices, stories, careers, help and contact ${button('Cookie settings', 'settings', '')}</div>` + TEXT + `<footer style="position:sticky;bottom:0;background:#fff">Fixture Ltd, all rights reserved everywhere. <a href="#c">Cookie settings</a></footer>`,
  '/sign-up': TEXT + `<div role="dialog" style="position:fixed;top:200px;background:#fff">Join our letter. By joining you accept our terms and cookies.<input type="email">${button('No thanks', 'no', '')}</div>`,
  '/shadow-app': `<my-app></my-app><script>document.querySelector('my-app').attachShadow({ mode: 'open' }).innerHTML = \`<div>${TEXT}</div>${cookies(button('Accept', 'accept', ''))}\`</script>`,
  '/beside-a-picture': `<div><svg width="300" height="200"><rect width="300" height="200" fill="#0a7d32"/></svg>${cookies(button('Accept', 'accept', ''))}</div>`,
  '/alert': TEXT + '<div style="height:3000px"></div><p>After the alert</p><script>addEventListener("scroll", () => alert("Hello"), { once: true })</script>',
  '/dark-part': '<style>.part { margin-top: 20px } @media (prefers-color-scheme: dark) { .part { background: #073 } }</style>' + TEXT + '<div class="part">Only this turns</div>',
  '/boxes': TEXT + '<div style="width:300px;height:200px;overflow:auto"><div style="height:2000px">A list in a box</div></div><div style="width:3000px;height:20px;background:#0a7d32"></div>',
  '/inner': `<style>html, body { height: 100%; overflow: hidden } main { height: 100%; overflow-y: auto }</style><main>${TEXT}<div style="height:3000px"></div></main>`,
  '/shrinks': TEXT + '<div style="height:3000px"></div><div id="gap" style="height:16px"></div><p>The end</p><script>let n = 0; addEventListener("scroll", () => { if (++n > 6) document.getElementById("gap").style.height = 0 })</script>',
  '/locked': TEXT + '<div style="height:3000px"></div><p>Out of reach</p><style>html { overflow: hidden }</style><script>addEventListener("scroll", () => scrollTo(0, 0))</script>',
}
const WALL = '<title>Just a moment...</title><h1>Checking that you are human</h1>'
const asked = {}
const clicked = [] // what each page's buttons reported, as "/page button"
let server, at
before(async () => {
  server = createServer((req, res) => {
    const path = req.url.split('?')[0]
    res.setHeader('content-type', 'text/html; charset=utf-8')
    if (path.startsWith('/clicked/')) return clicked.push(`${new URL(req.headers.referer).pathname} ${path.slice(9)}`), res.end()
    if (path === '/never') return // a picture that never comes
    if (path === '/sheet-second-time.css') return res.writeHead((asked[req.headers['user-agent']] = (asked[req.headers['user-agent']] ?? 0) + 1) > 1 ? 200 : 503, { 'content-type': 'text/css' }), res.end('h1 { color: #0a7d32 }')
    if (path === '/wall') return res.end(`<!doctype html>${WALL}`)
    if (path === '/empty') return res.end('<!doctype html><title>App</title><div id="root"></div>')
    if (path === '/old') return res.writeHead(302, { location: '/moved' }), res.end()
    if (!PAGES[path]) return (res.statusCode = 404), res.end('<!doctype html><h1>Page not found</h1><p>Nothing here.</p>')
    res.end(`<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Fixture</title><style>${CSS}</style><body>${PAGES[path]}</body></html>`)
  }).listen(0, '127.0.0.1')
  await new Promise((ok) => server.once('listening', ok))
  at = (path) => `http://127.0.0.1:${server.address().port}${path}`
})
after(() => { server.close(); rmSync(dir, { recursive: true, force: true }) })

// Captures a page and returns what was said and where every block was written down
const site = async (path) => {
  const out = join(dir, path.slice(1))
  const r = await measure('site', at(path), out)
  const read = (file) => (existsSync(join(out, file)) ? readFileSync(join(out, file), 'utf8') : '')
  return { ...r, out, desktop: read('layout-desktop.md'), phone: read('layout-phone.md'), files: existsSync(out) ? readdirSync(out) : [] }
}
const captured = async (path) => {
  const r = await site(path)
  assert.equal(r.code, 0, r.text)
  return r
}
const presses = (path) => clicked.filter((c) => c.startsWith(path + ' ')).map((c) => c.split(' ')[1])
const line = (layout, words) => layout.split('\n').find((l) => l.includes(words)) ?? assert.fail(`no “${words}” in:\n${layout}`)

describe('capture', { concurrency: 2 }, () => {
  for (const [name, path, says] of [['answers an error', '/nothing-here', /answered 404/], ['shows a check for robots', '/wall', /Just a moment/], ['paints nothing', '/empty', /[Nn]othing is painted/]]) {
    it(`stops when the site ${name}, and leaves no measures behind`, async () => {
      const r = await site(path)
      assert.equal(r.code, 1, r.text)
      assert.match(r.text, says)
      assert.deepEqual(r.files, [])
    })
  }
  it('leaves no browser folder behind, finished or stopped half way', { skip: process.platform === 'win32' }, async () => {
    const own = mkdtempSync('/tmp/left-'), env = { ...process.env, TMPDIR: own }, prog = fileURLToPath(new URL('../../skills/site-lookalike/measure.mjs', import.meta.url))
    const start = (cmd) => spawn(process.execPath, [prog, cmd, at('/words'), join(own, 'a.png')], { env, stdio: 'ignore' })
    const ended = (p) => new Promise((ok) => p.on('exit', ok)), left = () => readdirSync(own).filter((f) => f !== 'a.png')
    assert.equal(await ended(start('shot')), 0)
    assert.deepEqual(left(), [])
    const p = start('site'), end = ended(p) // several browsers at once
    while (left().length < 2) await new Promise((r) => setTimeout(r, 50))
    await new Promise((r) => setTimeout(r, 700))
    p.kill('SIGTERM')
    await end
    await new Promise((r) => setTimeout(r, 700))
    assert.deepEqual(left(), [])
    rmSync(own, { recursive: true })
  })
  it('opens where the temporary folder has a long name', { skip: process.platform === 'win32' }, async () => {
    const own = join(mkdtempSync(join(dir, 'long-')), 'x'.repeat(90)), prog = fileURLToPath(new URL('../../skills/site-lookalike/measure.mjs', import.meta.url))
    mkdirSync(own)
    const p = spawn(process.execPath, [prog, 'shot', at('/words'), join(own, 'a.png')], { env: { ...process.env, TMPDIR: own }, stdio: 'ignore' })
    assert.equal(await new Promise((ok) => p.on('exit', ok)), 0)
    assert.deepEqual(readdirSync(own), ['a.png'])
  })
  it('stops when nobody answers', async () => {
    const r = await measure('site', 'http://127.0.0.1:9/', join(dir, 'nobody'))
    assert.equal(r.code, 1)
    assert.match(r.text, /Could not open/)
  })
  it('says when the site sent it to another page', async () => {
    assert.match((await captured('/old')).text, /opened .*\/moved/i)
  })

  it('writes down the place and size of every block', async () => {
    const r = await captured('/reveals-once')
    assert.match(line(r.desktop, 'box “Part one”'), /x 26\b.* y 842\b.* 300×200/)
  })
  it('sees a long page to its end, on the desktop and on the phone', async () => {
    const r = await captured('/long')
    assert.match(line(r.desktop, 'The very last line'), /y 119\d\d/)
    assert.match(line(r.phone, 'The very last line'), /y 119\d\d/)
    assert.doesNotMatch(r.text, /not captured/)
  })
  it('says what it could not reach, and only that', async () => {
    const [shrinks, locked] = await Promise.all([captured('/shrinks'), captured('/locked')])
    line(shrinks.desktop, 'The end')
    assert.doesNotMatch(shrinks.text, /not captured/)
    assert.match(locked.text, /desktop: the last 2\d\d\d px were not captured/)
  })
  it('says what hides in boxes and to the right', async () => {
    const [boxes, inner] = await Promise.all([captured('/boxes'), captured('/inner')])
    assert.match(boxes.text, /desktop: 1560 px to the right of the screen were not captured/)
    assert.match(boxes.text, /1 smaller boxes scroll on their own.*“A list in a box”, 18\d\d px down/)
    assert.match(inner.text, /desktop: the page scrolls inside a box: \d{4} px of it were not captured/)
  })
  it('answers an alert and goes on', async () => {
    line((await captured('/alert')).desktop, 'After the alert')
  })
  it('sees what only shows while it is on the screen', async () => {
    const r = await captured('/reveals')
    for (const part of ['one', 'two', 'three']) line(r.desktop, `Part ${part}`)
    // and in the pictures: one of them shows the green of the last part where it stands
    const y = +line(r.desktop, 'box “Part three”').match(/y (\d+)/)[1]
    const shots = r.files.filter((f) => /^desktop-\d+\.png$/.test(f)).sort()
    const tops = [...r.text.matchAll(/desktop-\d+\.png\s+from y (\d+)/g)].map((m) => +m[1])
    const i = tops.findLastIndex((top) => top <= y)
    assert.match((await measure('pick', join(r.out, shots[i]), `100,${y - tops[i] + 100}`)).text, /#0a7d32/)
  })
  it('takes a full shot without blanks', async () => {
    const file = join(dir, 'full.png')
    await measure('shot', at('/reveals-once'), file, '--full')
    // at 2x: the third part stands 1800 px below the first
    assert.match((await measure('pick', file, `200,${(842 + 1800 + 100) * 2}`)).text, /#0a7d32/)
  })
  it('sees how the phone differs', async () => {
    const r = await captured('/phone')
    assert.match(line(r.desktop, 'Moves on a phone'), /x 600\b/)
    assert.match(line(r.phone, 'Moves on a phone'), /x 20\b.* y 3\d\d\d\b/)
  })
  it('writes down how the page is built, its exact words, and where its letters come from', async () => {
    const r = await captured('/built')
    const [top, down] = readFileSync(join(r.out, 'structure-desktop.md'), 'utf8').split('What stays on the screen')
    assert.match(top, /flex[^\n]*gap 24/)
    assert.ok(top.includes('Open 24/\u202f7'), top)
    assert.match(top, /×90[^\n]*fixed/)
    assert.match(down, /×40[^\n]*fixed/)
    assert.doesNotMatch(down, /Second/)
    assert.ok(r.files.includes('structure-phone.md'))
    const letters = readFileSync(join(r.out, 'letters-check.css'), 'utf8')
    assert.ok(letters.includes(`url("${at('/letters/theirs.woff2')}")`), letters)
    assert.doesNotMatch(letters, /Unused/)
  })
  it('gives the words as they are written, once, with the pictures beside them and the widths where the page changes', async () => {
    const said = readFileSync(join((await captured('/words')).out, 'structure-desktop.md'), 'utf8')
    assert.match(said, /“Small letters”/)
    assert.match(said, /ss02/)
    assert.match(said, /opacity 0\.85/)
    assert.match(said, /svg [^\n]*16×12/)
    assert.equal(said.split('Inner words').length, 2, said)
    assert.match(said, /min-width: 777px/)
    assert.match(said, /img [^\n]*90×30/)
    assert.match(said, /background 17px 17px/)
    assert.match(said, /Drawn word/)
    assert.match(said, /Delta/)
    assert.equal(said.split('\n').filter((l) => /^ *li /.test(l)).length, 1, said)
  })
  it('starts again when the page loads itself again in the middle of a look', async () => {
    const r = await captured('/reloads-midway')
    line(r.desktop, 'A plain page')
    line(r.desktop, 'The very end')
  })
  it('loads the page again when a style sheet did not come, and says so when it never does', async () => {
    assert.match((await captured('/bare')).text, /style sheet[^\n]*no-such-sheet\.css/)
    const r = await captured('/bare-once')
    assert.doesNotMatch(r.text, /style sheet[^\n]*did not load/)
    assert.match(line(r.desktop, 'A plain page'), /#0a7d32/)
  })
  it('sees the dark version, and says when there is none', async () => {
    const [dark, none, part] = await Promise.all([captured('/dark'), captured('/moved'), captured('/dark-part')])
    assert.match(part.text, /fill: #0a7d32 → #007733/)
    assert.match(dark.text, /#efefef → #101010/)
    assert.match(dark.text, /#111111 → #fafafa/)
    assert.ok(dark.files.some((f) => /^dark-\d+\.png$/.test(f)))
    assert.match(none.text, /No dark version/)
    assert.match((await captured('/restless')).text, /No dark version/)
    assert.ok(!none.files.some((f) => /^dark/.test(f)))
  })

  for (const [name, path] of [['refuses cookies', '/refusable'], ['refuses in another language', '/portuguese'], ['goes on when refusing reloads the page', '/reloads'], ['refuses a banner that comes late', '/late'], ['refuses inside a shadow root', '/shadow'], ['refuses a banner that is part of the page', '/in-the-page'], ['refuses where the word is a link', '/linked-word'], ['starts over when refusing reloads a page half measured', '/late-reload']]) {
    it(name, async () => {
      const r = await captured(path)
      assert.deepEqual([...new Set(presses(path))], ['reject'])
      assert.doesNotMatch(r.desktop + r.phone, /cookies/)
      line(r.desktop, 'A plain page')
      if (path === '/late-reload') for (const part of ['one', 'two', 'three']) assert.equal(r.desktop.split(`box “Part ${part}`).length, 2)
      assert.match(r.text, /[Cc]ookie banner.*clicked/)
    })
  }
  it('accepts nothing when a banner cannot be refused: hides it, frees the page and says so', async () => {
    const r = await captured('/only-accept')
    assert.deepEqual(presses('/only-accept'), [])
    assert.doesNotMatch(r.desktop + r.phone, /cookies/)
    line(r.desktop, 'Below the lock')
    assert.match(r.text, /[Cc]ookie banner.*hidden/)
  })
  for (const [name, path, stays] of [['does not take “only selected” for a refusal', '/selected', 'A plain page'], ['hides a banner with nothing to press', '/no-button', 'A plain page'], ['hides a banner inside an app, not the app', '/shadow-app', 'A plain page'], ['hides a banner, not the picture beside it', '/beside-a-picture', 'drawing']]) {
    it(name, async () => {
      const r = await captured(path)
      assert.deepEqual(presses(path), [])
      assert.doesNotMatch(r.desktop + r.phone, /cookies/)
      line(r.desktop, stays)
      assert.match(r.text, /[Cc]ookie banner.*hidden/)
    })
  }
  it('hides a banner that sits in a frame', async () => {
    const r = await captured('/framed')
    assert.doesNotMatch(r.desktop, /\d  frame/)
    assert.match(r.text, /[Cc]ookie banner.*hidden/)
  })
  it('closes a window that hides the page, by its own way out, and says when it cannot', async () => {
    const closed = /a window opens over the page, and was closed/, stays = /a window covers the page and could not be closed/
    await Promise.all([
      ['/window', closed, ['close']], ['/window-escape', closed, []], ['/window-shadow', /and was closed: “Choose a country/, ['close']], ['/window-stays', /could not be closed.*Members only/, []],
      // an offer, a link to elsewhere or a share button is not a way out, whatever it says first
      ['/window-offers', stays, []],
      // once a screen was taken behind it, it is told, though it left on the way down
      ['/window-leaves', stays, []],
      // what the page itself opens with hides nothing
      ['/pinned-hero', null, []], ['/app', null, []],
    ].map(async ([path, says, pressed]) => {
      const { text, desktop, phone } = await captured(path)
      if (says) assert.match(text, says, path)
      else assert.doesNotMatch(text, /window/, path)
      if (says === closed) assert.doesNotMatch(desktop + phone, /Brazil|Our letter/, path)
      assert.deepEqual([...new Set(presses(path))], pressed, path)
    }))
  })
  it('leaves alone what is not a cookie banner', async () => {
    const [team, recipe, pinned, letter] = await Promise.all(['/not-a-banner', '/recipe', '/pinned', '/sign-up'].map(captured))
    assert.deepEqual(['/not-a-banner', '/recipe', '/pinned', '/sign-up'].flatMap(presses), [])
    line(pinned.desktop, 'Home, products')
    line(pinned.desktop, 'Fixture Ltd')
    line(letter.desktop, 'Join our letter')
    line(team.desktop, 'Join the team')
    line(team.desktop, 'Cookie settings')
    line(recipe.desktop, 'Butter cookies')
    assert.doesNotMatch(team.text + recipe.text + pinned.text + letter.text, /[Cc]ookie banner/)
  })
})
