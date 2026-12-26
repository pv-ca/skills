// node --test session.test.mjs   A real browser is the person, the test is the agent.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer, request } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, describe } from 'node:test'
import { test } from '../shard.mjs'
import { fileURLToPath } from 'node:url'
import { evaluate, go, sleep, viewport, withPage } from '../../skills/click-to-fix/browser.mjs'
import { COMPUTER, refuse, reworded, touched, visit } from '../../skills/click-to-fix/check.mjs'
import { act, open, prepare, publish, story } from '../../skills/click-to-fix/session.mjs'

const here = fileURLToPath(new URL('../../skills/click-to-fix', import.meta.url)), root = mkdtempSync(join(tmpdir(), 'refine-test-')), pids = new Set(), running = new Set()
after(() => { for (const c of running) c.kill(); for (const pid of pids) try { process.kill(pid) } catch {}; rmSync(root, { recursive: true, force: true }) })

const PAGE = (css = '', body = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bakery</title><style>
body{margin:0;font:16px/1.5 sans-serif;color:#222;background:#fff}h1{font-size:40px;line-height:1.2;margin:40px}p{margin:0 40px 40px;max-width:560px}
.cards{display:flex;flex-wrap:wrap;gap:20px;margin:0 40px 40px}.card{width:260px;height:120px;padding:20px;border-radius:8px;background:#eee}
a.buy{display:block;width:200px;margin:0 40px 1200px;padding:14px;background:#123;color:#fff}
${css}</style></head><body><h1>Bread every morning</h1><p class="lead">Baked at five, sold at seven.</p>
<div class="cards"><div class="card">Rye</div><div class="card">Wheat</div><div class="card">Oat</div></div><a class="buy" href="/elsewhere">Order now</a>${body}</body></html>`
let made = 0
const site = (files) => { const dir = join(root, `s${++made}`); mkdirSync(dir); for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text); return dir }

// the agent's command line: what it printed, and how it ended
function run(...args) {
  const env = typeof args.at(-1) === 'object' ? args.pop() : {}
  const child = spawn(process.execPath, [join(here, 'session.mjs'), ...args], { cwd: root, timeout: 120_000, env: { ...process.env, REFINE_HOLD: 0, ...env } })
  running.add(child)
  let out = ''
  child.stdout.on('data', (d) => (out += d))
  child.stderr.on('data', (d) => (out += d))
  return Object.assign(new Promise((ok) => child.on('exit', (code) => ok({ code, out }))), { child, said: () => out })
}
async function serve(page, ...more) {
  const { code, out } = await run('serve', page, ...more)
  assert.equal(code, 0, out)
  const [url, dir] = out.trim().split('\n')
  assert.ok(existsSync(dir))
  pids.add((await (await fetch(url + 'id')).json()).pid)
  return url
}
// the person: sees the page and can only click
const person = (url, fn, size = [1440, 900]) => withPage(async (send, events, errors) => {
  await viewport(send, ...size)
  await go(send, events, url)
  const js = (code) => evaluate(send, code)
  const until = async (code, what = code) => { for (let i = 0; i < 300; i++) { if (await js(code).catch(() => false)) return; await sleep(100) } assert.fail(`never: ${what}`) }
  const press = async (x, y) => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }) }
  await until(`document.querySelector('[data-do=good],[data-do=off]') && document.getElementById('page').contentDocument?.querySelector('h1')`, 'the page shows')
  await sleep(300)
  await fn({
    js, until, press,
    point: (x, y) => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }),
    type: (text) => send('Input.insertText', { text }),
    tap: async (x, y) => { await send('Emulation.setTouchEmulationEnabled', { enabled: true }); await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) },
    // where a piece of the page is, on the person's screen
    click: async (css) => { const { x, y } = await js(`(() => { const f = document.getElementById('page'), e = f.contentDocument.querySelector(${JSON.stringify(css)}); e.scrollIntoView({ block: 'center' }); const a = f.getBoundingClientRect(), r = e.getBoundingClientRect(); return { x: a.x + r.x + Math.min(30, r.width / 2), y: a.y + r.y + r.height / 2 } })()`); await sleep(150); await press(x, y) },
    button: async (name, nth = 0) => { await until(`document.querySelectorAll('[data-do=${name}]')[${nth}]?.offsetWidth`, `the button ${name}`); const { x, y } = await js(`(() => { const r = document.querySelectorAll('[data-do=${name}]')[${nth}].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`); if (name === 'keep') { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await sleep(300) } await press(x, y) }, // nobody keeps what they have not looked at
  })
  assert.deepEqual(errors.filter((e) => /^(Uncaught|\w*Error)\b/.test(e)), [], 'the page the person sees has no broken program')
})
const ways = (page, one, two) => { const p = open(page); writeFileSync(join(p.dir, '1.html'), one); writeFileSync(join(p.dir, '2.html'), two) }
const said = async (r, text) => { for (let i = 0; i < 600 && !r.said().includes(text); i++) await sleep(100); assert.ok(r.said().includes(text), `never said “${text}”: ${r.said()}`) }

describe('click-to-fix', { concurrency: 2 }, () => {
test('a click gives two ways to mend that place; the person takes one, takes it back, and says it is good', async () => {
  const first = PAGE('.card:nth-child(2){border-radius:0}'), page = join(site({ 'index.html': first }), 'index.html')
  const one = first.replace('.card:nth-child(2){border-radius:0}', ''), both = first.replace('.card:nth-child(2){border-radius:0}', '.card{border-radius:0}')
  const url = await serve(page), waiting = run('wait', page)
  await person(url, async ({ click, button, until, js, press, point }) => {
    await click('.card:nth-child(2)')
    const { out } = await waiting
    assert.match(out, /clicked on what looks wrong: “Wheat”, on a computer, 1440 px wide, light/)
    assert.match(out, /another corner than the others: “Wheat”, 0 px, the others 8 px/)
    assert.equal(await js(`document.getElementById('page').contentWindow.location.pathname`), '/index.html')

    ways(page, one, both)
    const offering = run('offer', page, 'Round, like the other two', 'All three square')
    await said(offering, 'Both are on the page now')
    await until(`document.querySelectorAll('.way').length === 3`)
    assert.match(await js('document.title'), /Two versions are ready/)
    assert.equal(readFileSync(page, 'utf8'), first, 'nothing changes before the person chooses')
    await sleep(800)
    // the page as it was and the two, in one place: the clicked piece is where it was, at its real size, and marked
    const shown = `(() => { const f = document.querySelector('#three iframe.on'), r = f.contentDocument.querySelector('.card:nth-child(2)').getBoundingClientRect(), m = document.getElementById('ring').getBoundingClientRect(); return [[...f.parentNode.children].indexOf(f), Math.round(r.top), r.width, Math.round(m.top + 5 - r.top)] })()`
    const [which, top, ...more] = await js(shown)
    assert.deepEqual([which, ...more], [1, 300, 0])
    // pointing at one shows it, without a click
    for (const n of [2, 0, 2]) {
      const { x, y } = await js(`(() => { const r = document.querySelectorAll('.see')[${n}].getBoundingClientRect(); return { x: r.x + 20, y: r.y + 10 } })()`)
      await point(x, y)
      await until(`document.querySelectorAll('#three iframe')[${n}].className === 'on'`)
      assert.deepEqual((await js(shown)).slice(0, 3), [n, top, 300])
    }
    assert.match(await js(`document.body.innerText`), /1\. Round, like the other two[\s\S]*2\. All three square/)
    await press(400, 200) // a click in the page chooses nothing, and says so
    assert.match(await js(`document.getElementById('say').textContent`), /Choose with the buttons/)
    await sleep(900)
    assert.equal(readFileSync(page, 'utf8'), first)
    await button('keep', 2)
    await until(`document.getElementById('three').hidden`)
    assert.equal(readFileSync(page, 'utf8'), both)
    assert.match(await js(`document.getElementById('say').textContent`), /Kept: “All three square”/)
    assert.equal(await js(`document.querySelector('[data-do=good]').className`), 'main')

    // back: the same two again, with nobody asked to make them; and the other one is taken
    await button('again')
    await until(`document.querySelectorAll('#three iframe').length === 3 && !document.getElementById('three').hidden`)
    assert.equal(readFileSync(page, 'utf8'), first, 'taken back, byte for byte')
    assert.match(await js(`document.body.innerText`), /1\. Round, like the other two[\s\S]*2\. All three square/)
    await sleep(600)
    await button('keep', 1)
    await until(`document.getElementById('three').hidden`)
    assert.equal(readFileSync(page, 'utf8'), one)
    // back twice: to before the click
    await button('again')
    await button('back')
    await until(`document.querySelector('[data-do=good]') && !document.querySelector('[data-do=again]')`)
    assert.equal(readFileSync(page, 'utf8'), first)
    assert.equal(await js(`document.querySelector('[data-do=good]').className`), '', 'nothing is changed, so nothing says to end')
    assert.equal(offering.child.exitCode, null, 'the agent was not called once')
    await button('good')
    const { out: end } = await offering
    assert.match(end, /says it looks good, after 7 clicks/)
  })
  assert.equal(readFileSync(join(dirname(page), '.refine', '.gitignore'), 'utf8'), '*\n')
})

test('a click by accident costs nothing: the agent hears of it a while later, and it is taken back or moved until then', async () => {
  const first = PAGE(), page = join(site({ 'index.html': first }), 'index.html'), hold = { REFINE_HOLD: 3000 }, css = (rule) => first.replace('</style>', `${rule}</style>`)
  const { out: served } = await run('serve', page, hold), url = served.split('\n')[0], waiting = run('wait', page, hold)
  pids.add((await (await fetch(url + 'id')).json()).pid)
  await person(url, async ({ click, button, until, js }) => {
    await click('h1')
    await until(`/by accident/.test(document.getElementById('say').innerText)`)
    await button('back')
    await until(`document.querySelector('[data-do=good]')`)
    await sleep(4000)
    assert.equal(waiting.said(), '')
    // the wrong place, and then the right one
    await sleep(500)
    await click('h1')
    await until(`document.querySelector('[data-do=back]')`)
    await sleep(500)
    await click('.lead')
    assert.match((await waiting).out, /^The person clicked on what looks wrong: “Baked at five/)
    ways(page, css('.lead{font-size:20px}'), css('.lead{font-size:24px}'))
    const offering = run('offer', page, 'Larger', 'Much larger', hold)
    await until(`document.querySelectorAll('.way').length === 3`)
    // “neither” by accident: the same two again
    await button('neither')
    await until(`document.getElementById('bar').className === 'busy'`)
    await button('back')
    await until(`document.querySelectorAll('.way').length === 3 && !document.getElementById('three').hidden`)
    await sleep(3500)
    assert.equal(offering.child.exitCode, null)
    await button('keep', 1)
    // “it looks good” by accident
    await button('good')
    await button('back')
    await until(`document.querySelector('[data-do=good]')`)
    await sleep(3500)
    assert.equal(offering.child.exitCode, null)
    await button('good')
    assert.match((await offering).out, /says it looks good/)
    assert.equal(await js(`document.querySelectorAll('#buttons button').length`), 0)
  })
})

test('a button of the page: the person says whether it looks wrong or they want to use it, and what they opened stays open', async () => {
  const first = PAGE('.dark{background:#111;color:#eee}.dark body{background:#111;color:#eee}', '<button id="theme" onclick="document.documentElement.classList.toggle(\'dark\')">Theme</button><form action="/sent"><input id="send" type="submit" value="Send" style="cursor:pointer"></form>')
  const page = join(site({ 'index.html': first }), 'index.html'), hold = { REFINE_HOLD: 3000 }, url = await serve(page, hold), waiting = run('wait', page, hold), css = (rule) => first.replace('</style>', `${rule}</style>`)
  await person(url, async ({ click, button, until, js }) => {
    const dark = `document.getElementById('page').contentDocument.documentElement.classList.contains('dark')`
    await click('#theme')
    await button('back')
    await until(`document.querySelector('[data-do=good]')`)
    await sleep(500)
    // one that sends a form is never used, whatever hand it shows
    await click('#send')
    await until(`document.querySelector('[data-do=back]')`)
    assert.equal(await js(`document.querySelector('[data-do=use]')`), null)
    await button('back')
    await until(`document.querySelector('[data-do=good]')`)
    await sleep(500)
    await click('#theme')
    await button('use')
    await until(dark)
    await sleep(700)
    assert.equal(waiting.said(), '', 'nobody was called')
    // a place, and then the button before the agent hears of it: the place keeps its turn, and waits for the answer
    await click('h1')
    await until(`document.querySelector('[data-do=back]')`)
    await sleep(500)
    await click('#theme')
    await until(`document.querySelector('[data-do=use]')`)
    await sleep(3500)
    assert.equal(waiting.said(), '')
    await button('back')
    assert.match((await waiting).out, /on a computer, 1440 px wide, light, after using “Theme”/)
    // seen only with the dark look on
    ways(page, css('.dark h1{color:#faa}'), css('.dark h1{color:#afa}'))
    const offering = run('offer', page, 'Pink', 'Green', hold)
    await said(offering, 'Both are on the page now')
    await until(`[...document.querySelectorAll('#three iframe')].length === 3 && [...document.querySelectorAll('#three iframe')].every((f) => f.contentDocument.documentElement.classList.contains('dark'))`)
    // left without choosing: they are kept; and the page opened anew is as they had it
    await button('back')
    await button('forward')
    await until(`document.querySelectorAll('.way').length === 3 && !document.getElementById('three').hidden`)
    await js(`(location.reload(), 0)`)
    await until(`document.querySelectorAll('#three iframe').length === 3 && [...document.querySelectorAll('#three iframe')].every((f) => f.contentDocument.documentElement.classList.contains('dark'))`)
    await sleep(500)
    await button('keep', 2)
    await until(`document.getElementById('three').hidden && ${dark}`)
    await sleep(500)
    await click('#theme')
    await button('change')
    assert.match((await offering).out, /clicked on what looks wrong: “Theme”/)
  })
})

test('when nobody answers, the page says so', async () => {
  const page = join(site({ 'index.html': PAGE() }), 'index.html'), url = await serve(page)
  await person(url, async ({ click, until }) => {
    await click('h1')
    await until(`/Nobody is answering/.test(document.getElementById('say').innerText)`)
    const waiting = run('wait', page)
    await until(`!/Nobody is answering/.test(document.getElementById('say').innerText)`)
    assert.match((await waiting).out, /“Bread every morning”/)
    assert.match((await run('wait', page)).out, /“Bread every morning”/, 'told again to an agent that lost the thread')
  })
})

test('two ways that break something, do nothing, or change more than one thing are never shown', async () => {
  const first = PAGE(), page = join(site({ 'index.html': first }), 'index.html'), url = await serve(page), waiting = run('wait', page)
  await person(url, async ({ click, js }) => {
    await click('h1')
    await waiting
    const offer = async (one, two) => { ways(page, one, two); return run('offer', page, 'One', 'Two') }
    const css = (rule) => first.replace('</style>', `${rule}</style>`), good = css('h1{font-size:48px}')
    let r = await offer(first, good)
    assert.equal(r.code, 1)
    assert.match(r.out, /Option 1 cannot be shown:\n- nothing shows where the person clicked/)
    r = await offer(good, good)
    assert.match(r.out, /Option 2 cannot be shown:\n- it looks the same as 1/)
    // only the phone breaks: the person clicked on a computer and would not see it
    r = await offer(good, css('h1{font-size:44px;white-space:nowrap;letter-spacing:4px}'))
    assert.match(r.out, /Option 2 cannot be shown:\n(- .*\n)*- it breaks something: .*\(phone in dark\)/)
    r = await offer(good, css('h1{font-size:44px}.buy{background:#f00!important}'))
    assert.match(r.out, /it also changes another part of the page: backgroundColor: .* at “Order now”/)
    r = await offer(good, css('h1{font-size:44px}').replace('</body>', '<script>nowhere()</script></body>'))
    assert.match(r.out, /Option 2 cannot be shown:\n- it breaks something: a script of the page fails: “ReferenceError: nowhere/)
    r = await offer(good, css('h1{font-size:44px}').replace('</head>', '<link rel="stylesheet" href="gone.css"></head>'))
    assert.match(r.out, /Option 2 cannot be shown:\n- it breaks something: a style sheet does not come: “[^”]*gone\.css/)
    r = await offer(good, first.replace('<h1>Bread every morning</h1>', '<h2>Fresh</h2>'))
    assert.match(r.out, /the piece the person clicked is gone/)
    r = await offer(good, css('h1{font-size:44px}').replace('Oat', 'Oat and honey'))
    assert.match(r.out, /it also takes away words in another part of the page: “Oat” \(computer in light and phone in dark\)\n- it also puts in words in another part of the page: “Oat and honey”/)
    assert.equal(await js(`document.getElementById('three').hidden`), true)
    ways(page, good, css('h1{font-size:34px}'))
    r = await run('offer', page)
    assert.equal(r.code, 0, r.out)
    assert.match(r.out, /Both can be shown/)
    assert.equal(await js(`document.getElementById('three').hidden`), true, 'without saying what each does, nobody sees them')
  })
})

test('who cannot say where: the whole page is measured, on both screens', async () => {
  const page = join(site({ 'index.html': PAGE('.lead{color:#bbb;margin-top:1500px}@media(max-width:500px){.wide{width:900px;background:#eee}}', '<div class="wide">Opening hours</div>') }), 'index.html')
  const url = await serve(page), waiting = run('wait', page)
  await person(url, async ({ button, until, js, press }) => {
    await button('off')
    const { out } = await waiting
    assert.match(out, /something looks off, and does not know where/)
    assert.match(out, /computer, 1440 px[\s\S]*hard to tell from the ground: “Baked at five[\s\S]*phone, 390 px[\s\S]*wider than the screen/)
    for (const f of out.match(/\S+\.png/g)) assert.ok(existsSync(f), f)
    assert.match((await run('offer', page, 'One', 'Two')).out, /say which piece it is, with --at/)
    const html = readFileSync(page, 'utf8')
    ways(page, html.replace('.lead{color:#bbb', '.lead{color:#555'), html.replace('.lead{color:#bbb', '.lead{color:#222'))
    const offering = run('offer', page, '--at', '.lead', 'Grey you can read', 'As dark as the rest')
    await said(offering, 'Both are on the page now')
    // far down the page too, the piece is in sight in both
    await until(`(() => { const f = document.querySelector('#three iframe.on'), r = f?.contentDocument?.querySelector('.lead')?.getBoundingClientRect(); return r && r.height > 0 && r.top > 0 && r.bottom < f.clientHeight })()`, 'the piece in sight')
    await button('neither')
    const { out: again } = await offering
    assert.match(again, /Neither of the two mended it: “Baked at five/)
    assert.match(again, /wanted neither “Grey you can read” nor “As dark as the rest”/)
    await until(`document.querySelector('[data-do=back]')`)
    // whoever clicked by mistake, or waits for an agent that is gone, gets out; the agent is told
    ways(page, html.replace('.lead{color:#bbb', '.lead{color:#444'), html.replace('.lead{color:#bbb', '.lead{color:#000'))
    const late = run('offer', page, 'Darker', 'Black')
    await sleep(3000) // it has begun, and looks for longer than this
    await button('back')
    await until(`document.querySelectorAll('.way').length === 3 && !document.getElementById('three').hidden`)
    assert.match((await late).out, /took the click back meanwhile/)
    assert.match(await js(`document.body.innerText`), /Grey you can read/, 'the two before')
    await button('back')
    await until(`document.querySelector('[data-do=good]')`)
    assert.equal(readFileSync(page, 'utf8'), html)
    // the empty ground is no piece
    await sleep(600)
    await press(700, 4)
    await until(`/Looking for what is off/.test(document.getElementById('say').textContent)`)
  })
})

test('a plain piece does not answer for the others like it, and what is wrong on the phone is shown as a phone', async () => {
  const first = PAGE('@media(max-width:500px){.late{font-size:9px}}', '<div class="late">Open till seven</div><section><p>Rye keeps for a week.</p></section><footer><p>Same place since the start.</p></footer>')
  const page = join(site({ 'index.html': first }), 'index.html'), url = await serve(page), waiting = run('wait', page), css = (rule) => first.replace('</style>', `${rule}</style>`)
  await person(url, async ({ click, button, until, js, point }) => {
    await click('section p')
    await waiting
    ways(page, css('section p{color:#a00}').replace('since the start', 'since 1950'), css('section p{color:#a00}footer p{color:#00a}'))
    const { out } = await run('offer', page, 'One', 'Two')
    assert.match(out, /Option 1 cannot be shown:\n- it also takes away words in another part of the page: “Same place/)
    assert.match(out, /Option 2 cannot be shown:\n- it also changes another part of the page: color: .* at “Same place/)
    await button('back')
    await button('off')
    const off = await run('wait', page) // the click taken back is not reported, the new one is
    assert.match(off.out, /does not know where/)
    ways(page, css('@media(max-width:500px){.late{font-size:15px}}'), css('@media(max-width:500px){.late{font-size:19px}}'))
    await point(900, 865) // the mouse rests where the two will come
    const offering = run('offer', page, '--at', '.late', 'Larger', 'Much larger')
    await said(offering, 'Both are on the page now')
    assert.match(offering.said(), /Pictures, phone, 390 px/)
    await until(`document.querySelectorAll('#three iframe').length === 3 && document.querySelector('#three iframe').clientWidth === 390`)
    await js(`(window.first = document.querySelector('#three iframe'), 0)`)
    await sleep(1000)
    assert.deepEqual(await js(`[document.elementFromPoint(900, 865).closest('.way') === document.querySelectorAll('.way')[2], document.querySelectorAll('#three iframe')[1].className]`), [true, 'on'], 'opens on 1 all the same')
    assert.equal(await js(`window.first === document.querySelector('#three iframe')`), true, 'loaded once')
    await button('keep', 1)
    await button('good')
    assert.match((await offering).out, /after 5 clicks/)
    assert.match(offering.said(), /\.png[\s\S]*Pictures, computer, 1440 px/, 'both screens to look at')
    assert.equal(await js(`document.querySelectorAll('#buttons button').length`), 0, 'nobody listens any more')
    const more = run('wait', page)
    await button('off')
    assert.match((await more).out, /does not know where/)
    await button('back')
    writeFileSync(page, first.replace('.late{font-size:9px}', '.late{width:900px}'))
    const last = run('wait', page)
    await button('good')
    assert.match((await last).out, /Still measured:\n- the page is wider than the screen.*, on the phone/)
  })
})

test('a click taken back is never answered, and one that could not be shown is not lost', async () => {
  const html = PAGE(), page = join(site({ 'index.html': html }), 'index.html'), url = await serve(page)
  const make = (a, b) => ways(page, html.replace('font-size:40px', a), html.replace('font-size:40px', b))
  await person(url, async ({ click, button, type, until }) => {
    await click('h1') // nobody listens yet
    await button('back')
    await until(`document.querySelector('[data-do=off]')`)
    await sleep(500)
    await click('.lead')
    await until(`document.querySelector('[data-do=back]')`)
    const broken = await run('wait', page, { CHROME_PATH: '/bin/false' })
    assert.notEqual(broken.code, 0, broken.out)
    const { out } = await run('wait', page)
    assert.match(out, /clicked on what looks wrong: “Baked at five/)
    assert.match(out, /on a computer, 600 px wide/, 'a narrow window is not a phone')
    // they go on to another place while the two are being checked
    ways(page, html.replace('</style>', '.lead{font-size:20px}</style>'), html.replace('</style>', '.lead{font-size:24px}</style>'))
    const offering = run('offer', page, 'Smaller', 'Larger')
    await sleep(1800)
    await button('back')
    await until(`document.querySelector('[data-do=off]')`)
    await sleep(500)
    await click('h1')
    const late = await offering
    assert.notEqual(late.code, 0, late.out)
    assert.match(late.out, /took the click back/)
    assert.match((await run('wait', page)).out, /clicked on what looks wrong: “Bread/)
    // a note about one of the two, when only offer runs afterwards
    make('font-size:30px', 'font-size:50px')
    const shown = run('offer', page, 'Smaller', 'Larger')
    await said(shown, 'Both are on the page now')
    shown.child.kill()
    await until(`document.querySelectorAll('.way').length === 3`)
    await button('note')
    await type('like this, but bolder')
    await button('send')
    await until(`document.getElementById('note').hidden`)
    assert.match((await run('offer', page, 'Smaller', 'Larger')).out, /like this, but bolder”[\s\S]*They were looking at 1, “Smaller”/)
  }, [600, 800])
})
test('what breaks only on dark pages is refused, whichever the person has', async () => {
  const first = PAGE('@media(prefers-color-scheme:dark){body{background:#111;color:#eee}}'), page = join(site({ 'index.html': first }), 'index.html'), url = await serve(page), waiting = run('wait', page)
  await person(url, async ({ click, button }) => {
    await click('h1')
    assert.match((await waiting).out, /1440 px wide, light/)
    ways(page, first.replace('</style>', 'h1{font-size:30px;color:#222}</style>'), first.replace('</style>', 'h1{font-size:46px}</style>'))
    const { code, out } = await run('offer', page)
    assert.equal(code, 1, out)
    assert.match(out, /Option 1 cannot be shown:\n- [^\n]*Bread every morning[^\n]*\(phone in dark\)/)
    assert.doesNotMatch(out, /Option 2 cannot be shown/)
    // what shows only on dark pages is not for a phone: nobody here would see it
    await button('back')
    await button('off')
    await run('wait', page)
    const dark = (rule) => first.replace('</style>', `@media(prefers-color-scheme:dark){${rule}}</style>`)
    ways(page, dark('h1{color:#faa}'), dark('h1{color:#aaf}'))
    assert.match((await run('offer', page, '--at', 'h1', 'Red', 'Blue')).out, /Option 1 cannot be shown:\n- nothing shows where the person clicked, on the computer/)
  })
})
test('a version that comes late is shown in the same place', async () => {
  let wait = null
  const app = createServer(async (req, res) => { if (wait && ++wait.asked === 3) await wait.over; res.writeHead(200, { 'content-type': 'text/html' }); res.end(PAGE('.buy{height:1400px}', '<p class="low">Open every day but Monday.</p>')) })
  await new Promise((r) => app.listen(0, '127.0.0.1', r))
  try {
    const page = `http://localhost:${app.address().port}/`, url = await serve(page), waiting = run('wait', page)
    await person(url, async ({ click, button, until, js, point }) => {
      await click('.low')
      const [one, two] = (await waiting).out.match(/\S+\.css/g)
      writeFileSync(one, '.low{color:#a00}')
      writeFileSync(two, '.low{color:#00a;position:relative;top:-60px}')
      assert.equal((await run('offer', page)).code, 0)
      let come
      const offering = run('offer', page, 'Red', 'Blue')
      for (let i = 0; i < 600 && !offering.said().includes('Pictures, phone'); i++) await sleep(50)
      wait = { asked: 0, over: new Promise((r) => (come = r)) } // one of the three stays on its way
      const top = (n) => `document.querySelectorAll('#three iframe')[${n}].contentDocument?.querySelector('.low')?.getBoundingClientRect().top`
      await until(`[0, 1, 2].filter((n) => eval(\`${top('${n}')}\`) > 0).length === 2`, 'two of the three are there')
      await sleep(300)
      const [late] = await js(`[0, 1, 2].filter((n) => !(eval(\`${top('${n}')}\`) > 0))`), there = [1, 2, 0].find((n) => n !== late)
      const card = (n, what) => js(`(() => { const r = document.querySelectorAll('.way')[${n}].querySelector('${what}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
      await point(...await card(there, '.see'))
      await js(`document.querySelectorAll('#three iframe')[${there}].contentWindow.scrollBy(0, 90)`)
      const placed = await js(`document.querySelectorAll('#three iframe')[${there}].contentWindow.scrollY`)
      await point(...await card(late, '.see'))
      come()
      await until(`${top(late)} > 0`)
      await sleep(300)
      // the page stands still under what changed, also when that is another place for the piece
      const all = `[...document.querySelectorAll('#three iframe')].map((f) => [f.className, f.contentWindow.scrollY])`
      assert.deepEqual((await js(all))[late], ['on', placed])
      for (const n of [0, 2, 1]) {
        await point(...await card(n, '.see'))
        await until(`document.querySelectorAll('#three iframe')[${n}].className === 'on'`)
        assert.equal((await js(all))[n][1], placed)
      }
      await point(...await card(late, '.see'))
      await until(`document.querySelectorAll('#three iframe')[${late}].className === 'on'`)
      const other = [1, 2].find((n) => n !== late)
      await button('keep', other)
      assert.match((await offering).out, new RegExp(`chose ${other}`))
    })
  } finally { app.closeAllConnections(); app.close() }
})
test('on a phone, the two are phones, and a finger sees one before it keeps it', async () => {
  const first = PAGE(), page = join(site({ 'index.html': first }), 'index.html'), url = await serve(page), waiting = run('wait', page)
  await person(url, async ({ click, button, until, js, tap }) => {
    await button('phone')
    await until(`document.getElementById('page').contentWindow.innerWidth === 390 && document.querySelector('[data-do=computer]')`)
    await sleep(500)
    await click('h1')
    assert.match((await waiting).out, /on a phone, 390 px wide/)
    ways(page, first.replace('</style>', 'h1{font-size:30px}</style>'), first.replace('</style>', 'h1{font-size:46px}</style>'))
    const offering = run('offer', page, 'Smaller', 'Larger')
    await said(offering, 'Both are on the page now')
    await until(`document.querySelectorAll('#three iframe').length === 3`)
    assert.deepEqual(await js(`[...document.querySelectorAll('#three iframe')].map((f) => f.contentWindow.innerWidth)`), [390, 390, 390])
    await sleep(500)
    await tap(...await js(`(() => { const r = document.querySelectorAll('[data-do=keep]')[2].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`))
    await until(`document.querySelectorAll('#three iframe')[2].className === 'on'`)
    await sleep(900)
    assert.equal(await js(`document.getElementById('three').hidden`), false, 'the first tap only shows it')
    await button('keep', 0)
    await until(`document.getElementById('three').hidden`)
    assert.equal(readFileSync(page, 'utf8'), first)
    offering.child.kill()
  })
})

test('who wants to can write a note: with a click, instead of a choice, or alone; the agent always gets it', async () => {
  const page = join(site({ 'index.html': PAGE() }), 'index.html'), html = readFileSync(page, 'utf8'), url = await serve(page), waiting = run('wait', page)
  const make = (a, b) => ways(page, html.replace('font-size:40px', a), html.replace('font-size:40px', b))
  await person(url, async ({ click, button, type, until, js, point }) => {
    const write = async (text) => { await button('note'); await type(text); await button('send'); await until(`document.getElementById('note').hidden`) }
    await click('h1')
    assert.match((await waiting).out, /clicked on what looks wrong: “Bread every morning”/)
    make('font-size:52px', 'font-size:64px')
    await write('  I want it smaller,\n not bigger ')
    await until(`/Got your note/.test(document.getElementById('say').textContent)`)
    const early = await run('offer', page, 'Bigger', 'Much bigger')
    assert.equal(early.code, 1)
    assert.match(early.out, /added, in their words: “I want it smaller, not bigger”[\s\S]*not shown yet/)
    make('font-size:32px', 'font-size:26px')
    const offering = run('offer', page, 'A little smaller', 'Much smaller')
    await said(offering, 'Both are on the page now')
    // half written when the two come: nothing is lost
    await until(`document.querySelectorAll('.way').length === 3`)
    const second = await js(`(() => { const r = document.querySelectorAll('.see')[2].getBoundingClientRect(); return [r.x + 20, r.y + 10] })()`)
    await point(...second)
    await until(`document.querySelectorAll('#three iframe')[2].className === 'on'`)
    await write('<b>Thinner</b> letters')
    const { out } = await offering
    // which one they were looking at, and that one is still there
    assert.match(out, /They were looking at 2, “Much smaller”/)
    assert.match(readFileSync(out.match(/kept in (\S+)/)[1], 'utf8'), /font-size:26px/)
    assert.match(out, /Neither of the two mended it: “Bread every morning/)
    assert.match(out, /In their words: “I want it smaller, not bigger” “<b>Thinner<\/b> letters”/)
    make('font-weight:400;font-size:40px', 'font-weight:300;font-size:39px')
    const last = run('offer', page, 'Thin', 'Thin, a little smaller')
    await said(last, 'Both are on the page now')
    await button('keep', 1)
    await until(`document.querySelector('[data-do=good]')`)
    await write('The cards look crowded')
    const alone = (await last).out
    assert.match(alone, /wrote a note, and clicked on no piece[\s\S]*In their words: “The cards look crowded”/)
    assert.doesNotMatch(alone, /In their words: “I want it smaller|They were looking at/)
    await button('back')
    await until(`document.querySelector('[data-do=good]')`) // the buttons move when they are drawn again
    // written and not sent, and then the place: it goes with the click
    await button('note')
    await type('Bluer')
    await sleep(500)
    await click('h1')
    assert.match((await run('wait', page)).out, /clicked on what looks wrong: “Bread every morning”[\s\S]*In their words: “Bluer”/)
    assert.deepEqual(await js(`[document.getElementById('note').hidden, document.getElementById('text').value]`), [true, ''])
    await button('back')
    await button('good')
    assert.match((await run('wait', page)).out, /after 6 clicks and 4 notes/)
  })
})

test('an edit made meanwhile is never thrown away', async () => {
  const first = PAGE(), page = join(site({ 'index.html': first }), 'index.html'), url = await serve(page), waiting = run('wait', page)
  await person(url, async ({ click, button, until }) => {
    await click('h1')
    await waiting
    ways(page, first.replace('</style>', 'h1{font-size:30px}</style>'), first.replace('</style>', 'h1{font-size:46px}</style>'))
    const offering = run('offer', page, 'Smaller', 'Larger')
    await said(offering, 'Both are on the page now')
    const edited = first.replace('at five', 'at four')
    writeFileSync(page, edited)
    await button('keep', 1)
    assert.match((await offering).out, /was edited since the options were made/)
    assert.equal(readFileSync(page, 'utf8'), edited)
    assert.equal(readFileSync(join(open(page).dir, '1.html'), 'utf8'), edited, 'the new copies have the edit')

    // taken once: back to the edit. Never further back, where the edit is not
    const larger = edited.replace('</style>', 'h1{font-size:46px}</style>')
    ways(page, edited.replace('</style>', 'h1{font-size:30px}</style>'), larger)
    const again = run('offer', page, 'Smaller', 'Larger')
    await said(again, 'Both are on the page now')
    await button('keep', 2)
    await until(`document.querySelector('[data-do=again]')`)
    const by_hand = larger.replace('at four', 'at six')
    writeFileSync(page, by_hand)
    await button('again')
    assert.match((await again).out, /took the last choice back, “Larger”. The page was edited since, so it was not touched/)
    assert.equal(readFileSync(page, 'utf8'), by_hand)
    const done = run('done', page)
    await until(`document.querySelector('[data-do=good]') && !document.querySelector('[data-do=again]')`)
    await button('good')
    await done
  })
})

test('a page on a server: the choice is CSS, which the agent writes in the source', async () => {
  let css = '', got = []
  const app = createServer((req, res) => { got.push(req.url); res.writeHead(200, { 'content-type': 'text/html', 'x-frame-options': 'DENY', 'content-security-policy': "default-src 'none'" }); res.end(PAGE(css)) })
  await new Promise((r) => app.listen(0, '127.0.0.1', r))
  const page = `http://localhost:${app.address().port}/shop?x=1`
  try {
    const url = await serve(page), waiting = run('wait', page)
    await person(url, async ({ click, button, until, js }) => {
      await click('h1')
      const { out } = await waiting, [one, two] = out.match(/\S+\.css/g)
      writeFileSync(one, 'h1{color:#a00}')
      writeFileSync(two, 'h1{color:#00a}')
      const offering = run('offer', page, 'Red', 'Blue')
      await said(offering, 'Both are on the page now')
      assert.deepEqual([...new Set(got)].filter((u) => u !== '/favicon.ico'), ['/shop?x=1'], 'the page is asked for as it is')
      await button('keep', 2)
      assert.match((await offering).out, /chose 2, “Blue”[\s\S]*h1\{color:#00a\}/)
      await until(`getComputedStyle(document.getElementById('page').contentDocument.querySelector('h1')).color === 'rgb(0, 0, 170)'`, 'the choice shows at once')
      css = 'h1{color:#00b}'
      const done = run('done', page)
      await until(`getComputedStyle(document.getElementById('page').contentDocument.querySelector('h1')).color === 'rgb(0, 0, 187)'`, 'the source shows after done')
      await button('good')
      assert.match((await done).out, /looks good, after 3 clicks/)
    })
  } finally { app.closeAllConnections(); app.close() }
  assert.throws(() => open('https://example.com/'), /not on this computer/)
})

test('the server answers only this computer, and only with the files of the page', async () => {
  const dir = site({ 'index.html': PAGE(), 'a b.css': 'p{}' }), page = join(dir, 'index.html')
  writeFileSync(join(root, 'secret.txt'), 'secret')
  symlinkSync(join(root, 'secret.txt'), join(dir, 'link.txt'))
  const before = await serve(join(site({ 'index.html': PAGE() }), 'index.html'))
  const url = new URL(await serve(page))
  const ask = (path, { headers = {}, method = 'GET', body } = {}) => new Promise((ok) => { const r = request({ host: '127.0.0.1', port: url.port, path, method, headers: { host: url.host, ...headers } }, (res) => { res.resume(); ok(res.statusCode) }); r.end(body) })
  assert.equal(await ask('/a%20b.css'), 200)
  assert.equal(await ask('/index.html?__refine=99'), 404)
  assert.equal(await ask('/index.html?__refine=1'), 404, 'no options yet')
  assert.equal(await ask('/link.txt'), 403)
  assert.equal(await ask('/..%2fsecret.txt'), 403)
  assert.equal(await ask('/.refine/index/log.jsonl'), 404)
  assert.equal(await ask('/index.html', { headers: { host: 'evil.example' } }), 403)
  const post = (headers, body = '{"type":"accept"}') => ask('/__refine/event', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body })
  assert.equal(await post({ origin: 'https://evil.example' }), 403)
  assert.equal(await post({}), 403)
  assert.equal(await post({ origin: url.origin, 'content-type': 'text/plain' }), 403)
  assert.equal(await post({ origin: url.origin }, '{'), 400)
  assert.equal(await post({ origin: url.origin }, 'null'), 409)
  assert.equal(await post({ origin: url.origin }, '{"type":"pick","n":1}'), 409, 'nothing is offered')
  assert.equal(await post({ origin: url.origin }, '{"type":"undo"}'), 409, 'nothing to take back')
  assert.equal(await post({ origin: url.origin }, '{"type":"off"}'), 200)
  assert.equal(await post({ origin: url.origin }, '{"type":"off"}'), 409, 'one change at a time')
  assert.equal(await ask('/.refine/index/log.jsonl'), 403)
  assert.equal(await serve(page), url.href, 'the same page has one server')
  process.kill((await (await fetch(before + 'id')).json()).pid)
  await sleep(300)
  assert.equal(await serve(page), url.href, 'also when a port before its own is free again')
})

test('look finds what is off, and nothing on a page in order', async () => {
  const LOOK = readFileSync(join(here, 'look.mjs'), 'utf8').replace(/^export /gm, '')
  const seen = (css, body, width = 1440) => withPage(async (send, events) => {
    const file = join(root, `look-${++made}.html`)
    writeFileSync(file, PAGE(css, body))
    await viewport(send, width, 900, width < 500)
    await go(send, events, 'file://' + file)
    return (await evaluate(send, `(() => { ${LOOK}\n return look() })()`)).found.map((f) => `${f.hard ? '!' : ''}${f.what}: ${f.words}`)
  })
  const hard = {
    'words under another piece': ['.cards{margin-top:-60px}', ''],
    'words out of their box': ['a.buy{width:60px;white-space:nowrap;padding:14px 0}', ''],
    'lines over each other': ['h1{width:200px;line-height:.5}', ''],
    'letters over each other': ['h1{letter-spacing:-9px}', ''],
    'words under another piece: Bread for the week': ['header{position:relative}header::after{content:"";position:absolute;inset:0;background:#fff}', '<header><h2>Bread for the week</h2></header>'],
    'words hard to tell from the ground': ['h1{color:#eee;background:linear-gradient(#fff,#ddd)}', ''],
  }
  const bad = {
    'the page is wider than the screen': ['', '<div style="width:3000px">Map</div>'],
    'a picture does not open': ['', '<img src="gone.png" alt="Oven" width="90" height="90">'],
    'words cut off': ['', '<div style="width:80px;overflow:hidden;white-space:nowrap">Closed on Mondays</div>'],
    'words off the screen': ['', '<div style="position:absolute;top:0;left:-60px">Closed on Mondays</div>'],
    'words over other words': ['.lead{margin-top:-90px}', ''],
    'one short word alone on the last line': ['', '<div style="width:190px">We are closed on Mondays and on holidays, but</div>'],
    'lines too long to read with ease': ['', `<div>${'Flour, water and salt. '.repeat(20)}</div>`],
    'words hard to tell from the ground': ['.lead{color:#bbb}', ''],
    'starts a little beside the others': ['.row{margin-left:40px}', '<section><div class="row">One</div><div class="row">Two</div><div class="row" style="margin-left:43px">Three</div></section>'],
    'sits a little higher or lower than the others': ['.card:nth-child(2){position:relative;top:4px}', ''],
    'more or less room after it than after the others': ['', '<section><div>One</div><div>Two</div><div style="margin-bottom:9px">Three</div><div>Four</div><div>Five</div></section>'],
    'another corner than the others': ['.card:nth-child(2){border-radius:2px}', ''],
    'another letter size than the others': ['.card:nth-child(2){font-size:18px}', ''],
    'what is in it starts nearer to its edge, or farther, than in the others': ['.card:nth-child(2){padding-top:12px;height:128px}', ''],
    'another height than the others': ['.card:nth-child(2){height:128px}', ''],
  }
  const results = await Promise.all([seen('', ''), seen('', '', 390), seen('', '<button style="height:20px">Go</button>', 390)])
  assert.deepEqual(results.slice(0, 2), [[], []])
  assert.ok(results[2].includes('small for a finger: Go'), results[2].join('\n'))
  const cases = Object.entries(bad)
  for (let i = 0; i < cases.length; i += 4) await Promise.all(cases.slice(i, i + 4).map(async ([what, [css, body]]) => {
    const found = await seen(css, body)
    assert.ok(found.some((f) => f.replace('!', '').startsWith(what)), `${what}, found: ${found.join(' · ') || 'nothing'}`)
  }))
  await Promise.all(Object.entries(hard).map(async ([what, [css, body]]) => {
    const found = await seen(css, body)
    assert.ok(found.some((f) => f.startsWith(`!${what}`)), `${what}, found: ${found.join(' · ') || 'nothing'}`)
  }))
  // looks like a fault, and is not
  assert.deepEqual(await seen('td{padding:4px}.small{font-size:12px}', '<table><tr><td>Rye</td><td class="small">half a kilo</td><td>18</td><td>Monday</td></tr></table>'), [])
  assert.deepEqual(await seen('', '<div style="width:80px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Closed on Mondays</div><div style="width:200px;overflow:hidden"><div style="display:flex;width:400px"><div style="width:200px">Now</div><div style="width:200px">Later</div></div></div>'), [])
  assert.deepEqual(await seen('.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}', '<h2><span class="sr">Opens in a new window</span>Map</h2><div style="overflow-x:auto"><div style="width:900px;white-space:nowrap;text-align:right">Monday to Friday</div></div><p>Read our <a href="#a">whole menu of the day</a>.</p>', 390), [])
  assert.deepEqual(await seen('.tint{position:absolute;inset:0;background:#acc;mix-blend-mode:lighten}', '<h2 style="position:relative">Fresh every day<i class="tint"></i></h2>'), [])
  assert.deepEqual(await seen('', '<x-box></x-box><script>document.querySelector("x-box").attachShadow({ mode: "open" }).innerHTML = "<img src=gone.png alt=Oven width=90 height=90>"</script>'), ['!a picture does not open: Oven'])
})

// a page as check.mjs sees it, in a few pieces: [what it is, its words, its colour, more]
const page = (pieces, found = []) => ({ found, at: { words: 'Bread', shows: true, list: pieces.map(([sort, words, color, more = {}]) => ({ sort, words, name: `${words ? sort.split('.')[0] : sort}|${words}`, look: { color }, link: null, box: [0, 0, 100, 20], part: words || sort, ...more })) } })
const own = { own: true }, BREAD = ['h1', 'Bread', 'red', own], RYE = ['h2', 'Rye', 'red'], OAT = ['p', 'Oat', 'grey']

const no = (...a) => refuse(...a).why

test('what the styles draw in a piece is part of it: changed at the click it is the change, elsewhere it is another one', async () => {
  const page = (h1, buy) => PAGE(`h1::before{content:"";display:inline-block;width:12px;height:12px;background:${h1}}.buy::after{content:"→";color:${buy}}`)
  const dir = site({ 'now.html': page('red', 'white'), 'here.html': page('blue', 'white'), 'there.html': page('red', 'gold') }), at = (f) => 'file://' + join(dir, f)
  const [now, clicked, elsewhere] = await visit(['now.html', 'here.html', 'there.html'].map(at), { ...COMPUTER, dark: false }, { spot: { key: 'h1|Bread every morning|1' } })
  assert.equal(now.at?.words, 'Bread every morning')
  assert.deepEqual([touched(now, clicked), refuse(now, clicked).why], [true, []])
  assert.equal(touched(now, elsewhere), false)
  assert.match(refuse(now, elsewhere).why.join(), /it also changes another part of the page: .* at “Order now”/)
})

test('look: a page that only says it is dark has a dark ground', async () => {
  const dir = site({ 'index.html': '<!doctype html><style>:root{color-scheme:light dark}</style><h1>Bread every morning</h1><p style="color:light-dark(#fff,#111)">Baked at five</p>' })
  for (const dark of [true, false]) {
    const [r] = await visit(['file://' + join(dir, 'index.html')], { ...COMPUTER, dark })
    assert.deepEqual(r.found.filter((f) => /ground/.test(f.what)).map((f) => f.words), ['Baked at five'])
  }
})
test('refuse: the same change wherever the old value was is one change, another one is not', () => {
  const now = page([BREAD, RYE, OAT]), blue = ['h1', 'Bread', 'blue', own]
  assert.deepEqual(no(now, page([blue, ['h2', 'Rye', 'blue'], OAT])), [])
  assert.match(no(now, page([blue, RYE, ['p', 'Oat', 'blue']])).join(), /color: grey → blue, at “Oat”/)
  // the others made like the clicked one, which was the odd one
  const cards = (...colours) => page(colours.map((c, i) => ['div.card', '', c, i === 2 ? own : {}]))
  assert.deepEqual(no(cards('red', 'red', 'blue'), cards('blue', 'blue', 'blue')), [])
  assert.match(no(cards('red', 'red', 'blue'), cards('green', 'red', 'blue')).join(), /red → green/)
  assert.match(no(now, page([BREAD, ['h2', 'Rye', 'red', { link: '#b' }], OAT])).join(), /a link leads somewhere else: “Rye”/)
})

test('refuse: what is elsewhere keeps its size, place, words and order', () => {
  const now = page([BREAD, RYE, OAT]), blue = ['h1', 'Bread', 'blue', own], at = (box, more) => ['p', 'Oat', 'grey', { box, ...more }]
  assert.match(no(now, page([blue, RYE, at([0, 0, 100, 0])])).join(), /moves or resizes another part of the page: “Oat”, 100×20 px → 100×0 px/)
  assert.deepEqual(no(now, page([blue, RYE, at([0, 9, 100, 20], { edge: true })])), [], 'the room to the next piece belongs to the click')
  assert.deepEqual(no(now, page([['h1', 'Bread', 'red', { ...own, box: [0, 0, 130, 20] }], RYE, at([0, 0, 70, 35], { free: true })])), [], 'what stands beside it gives it room, and its words take more lines')
  assert.match(no(now, page([blue, RYE, at([0, 0, 30, 20], { free: true })])).join(), /moves or resizes/, 'a picture beside it squeezed for nothing')
  const taller = (h) => ['h1', 'Bread', 'red', { ...own, box: [0, 0, 100, h] }]
  assert.deepEqual(no(now, page([taller(27), RYE, at([0, 0, 100, 13], { near: true })])), [], 'the picture above a text gives what the text takes')
  assert.match(no(now, page([taller(27), RYE, at([0, 0, 100, 0], { near: true })])).join(), /moves or resizes/, 'and no more')
  assert.deepEqual(no(now, page([blue, RYE, at([0, 0, 100, 60])]), page([BREAD, RYE, at([0, 0, 100, 60])])), [], 'what moves by itself says nothing')
  assert.match(no(now, page([blue, OAT, RYE])).join(), /moves something to another place/)
  assert.match(no(now, page([blue, RYE])).join(), /takes away words in another part of the page: “Oat”/)
  assert.deepEqual(no(page([BREAD, RYE, ['p', 'Oat', 'grey', { beside: true }]]), page([blue, RYE])), [], 'right beside it')
  assert.deepEqual(no(page([BREAD, RYE, ['p', 'Bread', 'grey']]), page([['h1', 'Loaf', 'red', own], RYE, ['p', 'Loaf', 'grey']])), [], 'the same words in the copy a page keeps for phones')
  assert.deepEqual(no(now, page([['div', '', 'red', { ...own, holds: true }], blue, RYE, OAT])), [], 'a frame put round it')
  // the phone shows a copy of the piece, and hides the one that was clicked
  const loaf = page([['h1', 'Loaf', 'red', own], RYE]), { at: main } = refuse(page([BREAD, RYE]), loaf), copy = (words) => page([RYE, ['p', words, 'red']])
  assert.deepEqual(refuse(copy('Bread'), copy('Loaf'), undefined, main).why, [])
  assert.match(no(copy('Bread'), copy('Loaf')).join(), /takes away words/)
})

test('refuse: what breaks or hides the clicked piece; what was broken before is not held against it', () => {
  const now = page([BREAD, OAT]), cut = { hard: true, what: 'words cut off', key: 'p|Oat|1', words: 'Oat' }
  assert.match(no(now, page([BREAD, OAT], [cut])).join(), /breaks something: words cut off/)
  assert.deepEqual(no(page([BREAD, OAT], [cut]), page([BREAD, OAT], [cut])), [])
  assert.deepEqual(no(page([BREAD, OAT], [{ ...cut, path: 'p' }]), page([BREAD, OAT], [{ ...cut, path: 'p', key: 'p|Oats|1' }])), [], 'with other words in it')
  assert.match(no(now, { found: [], at: null }).join(), /the piece the person clicked is gone: “Bread”/)
  const hidden = page([OAT])
  hidden.at.shows = false
  assert.match(no(now, hidden).join(), /cannot be seen any more/)
  assert.equal(touched(now, page([BREAD, ['p', 'Oat', 'blue']])), false, 'only another part changed')
  assert.equal(touched(now, page([['h1', 'Bread', 'blue', own], OAT])), true)
  assert.equal(touched(now, page([['h1', 'Bread', 'blue', own], OAT]), page([['h1', 'Bread', 'green', own], OAT])), false, 'its colour changes by itself')
  const count = (n) => page([['p', n, 'red', own]])
  assert.equal(touched(count('3'), count('7'), count('5')), false, 'a number that counts up')
  assert.equal(touched(count('3'), count('7')), true)
  assert.deepEqual(reworded(now, page([['h1', 'Fresh bread', 'red', own], OAT])), [['Bread', 'Fresh bread']])
  assert.deepEqual(reworded(page([['h1', '面包', 'red', own]]), page([['h1', '米饭', 'red', own]])), [['面包', '米饭']])
})

test('story: the two that were left come back; a note does not start the wait again; a choice in the source is taken back by the agent, unless they change their mind', () => {
  const when = (s) => new Date(1e12 + s * 1000).toISOString(), spot = { words: 'Bread' }, two = { type: 'offer', labels: ['a', 'b'], spot }, html = (...l) => story({ kind: 'html' }, l), css = (...l) => story({ kind: 'css' }, l)
  const chosen = [{ type: 'point', ...spot }, two, { type: 'pick', n: 1, css: 'a' }]
  const left = html(...chosen, { type: 'point', words: 'Rye' }, two, { type: 'back' })
  assert.deepEqual([left.stage, left.left.offer.k, left.trail.length], ['idle', 2, 2])
  const again = html(...chosen, { type: 'point', words: 'Rye' }, two, { type: 'back' }, { type: 'forward' })
  assert.deepEqual([again.stage, again.offer.k, again.trail.length, again.left], ['choose', 2, 3, null])
  assert.equal(html(...chosen, { type: 'point', words: 'Rye' }, two, { type: 'back' }, { type: 'back' }).left, null, 'the page is another one now')
  const point = { type: 'point', ...spot, when: when(0) }, note = (s) => ({ type: 'note', text: 'bolder', when: when(s) })
  assert.deepEqual([1, 60].map((s) => html(point, note(s)).call.type), ['note', 'point'])
  assert.deepEqual(html(point, note(1), { ...point, words: 'Rye', when: when(2) }).note, ['bolder'], 'another place, the same note')
  const undone = css(...chosen, { type: 'done' }, { type: 'undo' })
  assert.deepEqual([undone.stage, undone.back.length, css(...chosen, { type: 'done' }, { type: 'undo' }, { type: 'back' }).back.length], ['saving', 0, 1])
})

test('whatever the person clicks, going back step by step ends at the page as it was', () => {
  const file = join(site({ 'index.html': 'start' }), 'index.html'), p = open(file), page = () => readFileSync(file, 'utf8')
  let seed = 7
  const any = (list) => list[(seed = (seed * 48271) % 2147483647) % list.length]
  for (let walk = 0; walk < 150; walk++) {
    const first = page(), log = []
    for (let i = 0; i < 25; i++) {
      const s = story(p), e = any([{ type: 'point', key: 'k', words: 'w' }, { type: 'off' }, { type: 'note', text: 'n', n: 1 }, { type: 'pick', n: 1 }, { type: 'pick', n: 2 }, { type: 'pick', n: 0 }, { type: 'pick', n: null }, { type: 'back' }, { type: 'forward' }, { type: 'pause' }, { type: 'resume' }, 'agent', 'agent'])
      log.push(e)
      if (e !== 'agent') act(p, e)
      else if (s.stage === 'working') {
        prepare(p)
        for (const n of [1, 2]) writeFileSync(join(p.dir, `${n}.html`), `${page()} ${walk}.${i}.${n}`)
        publish(p, ['a', 'b'], { words: 'w' })
      }
      const now = story(p)
      // what is on the screen to be chosen from is always made from the page as it is
      if (now.stage === 'choose') for (const n of [1, 2]) assert.ok(readFileSync(join(p.dir, `${n}.html`), 'utf8').startsWith(`${page()} `), JSON.stringify(log))
    }
    for (let i = 0; story(p).trail.length && i < 99; i++) assert.equal(act(p, { type: 'back' }), undefined, JSON.stringify(log))
    assert.deepEqual([page(), story(p).stage, story(p).chosen], [first, 'idle', []], JSON.stringify(log))
    rmSync(join(p.dir, 'log.jsonl'), { force: true })
  }
})

test('whatever the person clicks while the page is edited by hand, no edit is lost and there is always a way back', () => {
  const file = join(site({ 'index.html': 'start' }), 'index.html'), p = open(file), page = () => readFileSync(file, 'utf8')
  let seed = 11
  const any = (list) => list[(seed = (seed * 48271) % 2147483647) % list.length]
  for (let walk = 0; walk < 150; walk++) {
    const log = [], edits = []
    for (let i = 0; i < 25; i++) {
      const s = story(p), e = any([{ type: 'point', key: 'k', words: 'w' }, { type: 'note', text: 'n', n: 1 }, { type: 'pick', n: 1 }, { type: 'pick', n: 2 }, { type: 'pick', n: 0 }, { type: 'pick', n: null }, { type: 'back' }, { type: 'forward' }, 'agent', 'agent', 'agent', 'edit'])
      log.push(e)
      if (e === 'edit') edits.push(`<${walk}.${i}>`), writeFileSync(file, page() + edits.at(-1))
      else if (e !== 'agent') act(p, e)
      else if (s.stage === 'working') {
        prepare(p)
        for (const n of [1, 2]) writeFileSync(join(p.dir, `${n}.html`), `${page()} ${walk}.${i}.${n}`)
        publish(p, ['a', 'b'], { words: 'w' })
      } else if (s.stage === 'saving') appendFileSync(join(p.dir, 'log.jsonl'), '{"type":"done"}\n')
      const now = story(p)
      for (const edit of edits) assert.ok(page().includes(edit), JSON.stringify(log))
      if (now.stage !== 'idle') assert.ok(now.trail.length, `${now.stage}, and no way back: ${JSON.stringify(log)}`)
    }
    rmSync(join(p.dir, 'log.jsonl'), { force: true })
  }
})

test('what they used of the page is kept, however much it was', () => {
  const p = open(join(site({ 'index.html': 'start' }), 'index.html')), uses = Array.from({ length: 61 }, () => ({ key: 'button|Theme|1', path: 'button', words: 'Theme' }))
  act(p, { type: 'point', key: 'k', words: 'w', dark: false, uses })
  assert.equal(story(p).view.uses.length, 61)
})

test('story: the clicks count again after the page was accepted', () => {
  const spot = { words: 'Bread' }, two = { type: 'offer', labels: ['a', 'b'], spot }
  const s = story({ kind: 'html' }, [{ type: 'point', ...spot }, two, { type: 'pick', n: 1 }, { type: 'accept' }, { type: 'again' }, { type: 'off' }])
  assert.deepEqual([s.stage, s.clicks, s.versions, s.spot], ['working', 1, 1, null])
  const red = { ...two, labels: ['Red', 'Blue'] }, big = { ...two, labels: ['Small', 'Big'] }, back = story({ kind: 'css' }, [red, { type: 'pick', n: 1, css: 'r' }, { type: 'done' }, big, { type: 'pick', n: 2, css: 'b' }, { type: 'done' }, { type: 'undo' }, { type: 'done' }, { type: 'undo' }])
  assert.equal(back.undone, 'Red', 'the second one taken back is the first one chosen')
  const css = story({ kind: 'css' }, [{ type: 'point', ...spot }, two, { type: 'pick', n: 1, css: 'a' }, { type: 'undo' }])
  assert.deepEqual([css.stage, css.css, css.back], ['saving', '', []])
})

test('browser.mjs is the one of site-lookalike', () => {
  assert.equal(readFileSync(join(here, 'browser.mjs'), 'utf8'), readFileSync(join(here, '../site-lookalike/browser.mjs'), 'utf8'))
})
})
