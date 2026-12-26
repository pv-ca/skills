import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe } from 'node:test'
import { it } from '../shard.mjs'
import { fileURLToPath } from 'node:url'
import { brandIn, check, judge, nearest, usesOf } from '../../skills/site-lookalike/handover.mjs'

const dir = mkdtempSync(join(tmpdir(), 'handover-test-'))
after(() => rmSync(dir, { recursive: true, force: true }))
let n = 0

const CSS = `@font-face { font-family: "Paid Sans"; src: url("https://letters.example/paid.woff2") }
* { box-sizing: border-box; margin: 0 } :root { --letters: "Paid Sans", Arial, sans-serif; --ink: #222 }
body { font: 400 18px/1.4 var(--letters); color: var(--ink); background: #fff }
nav { display: flex; gap: 8px; padding: 20px } nav a { padding: 10px; background: #eee; border-radius: 6px }
h1 { width: 600px; max-width: calc(100% - 40px); margin: 40px 20px; font-size: 40px; line-height: 1.1; letter-spacing: -1px }
.cards { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; padding: 20px; list-style: none }
.cards li { height: 120px; padding: 20px; background: #dde; border-radius: 12px }
.say { margin: 20px; width: 300px } .go { display: block; margin: 20px; width: 160px; height: 44px; padding: 10px; background: #000; color: #fff; overflow: hidden }`
const BODY = `<nav><a href="#">Products</a><a href="#">About</a></nav>
<h1>Bespoke credit cards for every single company</h1>
<ul class="cards"><li>Cards made for people who travel</li><li>Loans that take ten minutes</li><li>Support</li></ul>
<p class="say">We answer the phone on every day of the year.</p><a class="go" href="#">Learn more</a>
<img alt="" width="200" height="700" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E">
<script>document.querySelector('.say').title = 'x'</script>`
const html = (css, body) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page</title><style>${css}</style></head><body>${body}</body></html>`

// what compare.mjs leaves when it approves a page
function approved(css = CSS, body = BODY) {
  const at = join(dir, `approved-${++n}`)
  mkdirSync(join(at, 'approved'), { recursive: true })
  writeFileSync(join(at, 'approved', 'page.html'), html(css, body))
  writeFileSync(join(at, 'report.json'), JSON.stringify([{ screen: 'desktop', url: 'https://www.source.example/', when: '2026-01-01T00:00:00Z', identical: true, listed: [{ what: 'cannot see inside, nor over it', where: 'video 300×200', y: 0, reference: 'video', copy: 'image' }] }]))
  return at
}
const swap = (text, ...pairs) => pairs.reduce((t, [a, b]) => { assert.ok(t.includes(a), a); return t.replace(a, b) }, text)
const FREE = swap(CSS, [/@font-face.*\n/.exec(CSS)[0], ''], ['"Paid Sans", ', ''])
const OWN = swap(BODY, ['Products', 'Repairs'], ['Bespoke credit cards for every single company', 'Your bicycle ready by tomorrow morning'], ['Cards made for people who travel', 'Full service with parts included'], ['Loans that take ten minutes', 'Wheels trued by hand'], ['Support', 'Rental'], ['We answer the phone on every day of the year.', 'The shop opens from Monday to Saturday.'], ['Learn more', 'Book a visit'])
async function hand(css, body, at = approved()) {
  const page = join(dir, `page-${++n}.html`)
  writeFileSync(page, html(css, body))
  return check(at, page)
}
const kinds = (list) => list.map((d) => d.what)
const found = (list, what) => list.find((d) => d.what === what)

// the rules alone, on what a page could have looked like: no browser, so they can be tried after every edit
//   node --test --test-name-pattern=judge handover.test.mjs
describe('judge', () => {
  const piece = (more = {}) => ({ name: 'Some words', lines: 1, cut: 0, spill: 0, off: 0, away: false, button: false, over: [], up: [], glued: false, seen: true, ...more })
  // the same look three times: at the top, half way down, at the top again
  const page = (pieces, more = {}) => [0, 1, 2].map(() => ({ pieces, names: { 9: 'div.fade' }, wide: 0, ...more }))
  const said = (was, now, fresh = true, more = [{}, {}]) => { const r = judge(page(was, more[0]), page(now, more[1]), 'phone', fresh); return [r.problems, r.listed].map((l) => l.map((d) => d.what)) }
  const one = (was, now, fresh) => said({ 1: piece(was) }, { 1: piece(now) }, fresh)
  it('leaves two pixels of slack, and no more', () => {
    for (const [k, what] of [['cut', 'words cut off'], ['off', 'words off the screen'], ['spill', 'words out of their box']]) {
      assert.deepEqual(one({}, { [k]: 2 }), [[], []], k)
      assert.deepEqual(one({}, { [k]: 3 }), [[what], []], k)
    }
    assert.deepEqual(said({}, {}, true, [{}, { wide: 2 }]), [[], []])
    assert.deepEqual(said({}, {}, true, [{}, { wide: 3 }]), [['page wider than the screen'], []])
    assert.deepEqual(said({}, {}, true, [{ wide: 40 }, { wide: 42 }]), [[], []])
    // also when it only shows further down
    const later = page({})
    later[1] = { ...later[1], wide: 3 }
    assert.equal(judge(page({}), later, 'phone', true).problems.length, 1)
  })
  it('excuses what the source does too, up to twice as much', () => {
    assert.deepEqual(one({ cut: 10 }, { cut: 12 }), [[], []])
    assert.deepEqual(one({ cut: 10 }, { cut: 28 }), [[], ['words cut off, as in the source']])
    assert.deepEqual(one({ cut: 10 }, { cut: 29 }), [['words cut off'], []])
  })
  it('leaves a slide waiting out of sight alone, unless it leaves its own box', () => {
    assert.deepEqual(one({ away: true }, { away: true, cut: 300, off: 300 }), [[], []])
    assert.deepEqual(one({ away: true }, { away: true, spill: 300 }), [['words out of their box'], []])
    assert.deepEqual(one({}, { away: true, off: 300 }), [['words off the screen'], []])
  })
  it('refuses words over something only when they were not over it before, whichever of the two is named', () => {
    assert.deepEqual(one({}, { over: ['9'] }), [['words over something else'], []])
    assert.deepEqual(one({ over: ['9'] }, { over: ['9'] }), [[], []])
    assert.deepEqual(said({ 1: piece(), 2: piece({ over: ['1'] }) }, { 1: piece({ over: ['2'] }), 2: piece() }), [[], []])
    assert.equal(judge(page({ 1: piece() }), page({ 1: piece({ over: ['9'] }) }), 'phone', true).problems[0].now, 'div.fade')
  })
  it('refuses glued words and a button that broke, and lists the lines of the others', () => {
    assert.deepEqual(one({}, { glued: true }), [['space not shown'], []])
    assert.deepEqual(one({ glued: true }, { glued: true }), [[], []])
    assert.deepEqual(one({ button: true }, { button: true, lines: 2 }), [['button on more lines'], []])
    assert.deepEqual(one({ button: true, lines: 2 }, { button: true, lines: 3 }), [[], ['number of lines']])
    assert.deepEqual(one({}, { lines: 2 }), [[], ['number of lines']])
    // at a size nobody compared, other lines are no news
    assert.deepEqual(one({}, { lines: 2 }, false), [[], []])
  })
  it('holds words that are new against the ones nearest to them in the code', () => {
    const was = { 1: piece({ up: ['7'], over: ['9'] }) }
    assert.deepEqual(said(was, { 2: piece({ up: ['7'], over: ['9'] }) }), [[], []])
    assert.deepEqual(said(was, { 2: piece({ up: ['8'], over: ['9'] }) }), [['words over something else'], []])
  })
  it('does not count what is hidden half way down', () => {
    const now = page({ 1: piece() })
    now[1] = { ...now[1], pieces: { 1: piece({ cut: 50, seen: false }) } }
    assert.deepEqual(judge(page({ 1: piece() }), now, 'phone', true).problems, [])
    now[1] = { ...now[1], pieces: { 1: piece({ cut: 50 }) } }
    assert.equal(judge(page({ 1: piece() }), now, 'phone', true).problems.length, 1)
  })
})

describe('handover', { concurrency: 2 }, () => {
  it('passes the same page with other words, and says what is still not the same', async () => {
    const r = await hand(FREE, OWN)
    assert.deepEqual(r.problems, [])
    const google = await check(approved(), (() => { const page = join(dir, `page-${++n}.html`); writeFileSync(page, html(FREE, OWN).replace('<title>', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter"><title>')); return page })())
    assert.deepEqual(google.problems, [])
    assert.match(found(r.listed, 'letters').now, /Arial/)
    assert.match(found(r.listed, 'short words kept from the source').where, /About/)
    assert.match(r.report, /video 300×200/)
    assert.match(r.report, /own rules[^\n]*not applied/i)
    assert.match(r.report, /legal/)
    assert.match(r.report, /360, 768, 1024 and 1280/)
  })
  it('refuses a look that words cannot change, and lists the room made for them', async () => {
    const r = await hand(swap(FREE, ['#dde', '#ddf'], ['font-size: 40px', 'font-size: 38px'], ['--ink: #222', '--ink: #333'], ['height: 120px', 'min-height: 120px'], ['letter-spacing: -1px', 'letter-spacing: -.5px']), OWN)
    assert.deepEqual(r.problems.map((d) => d.what), ['look changed', 'look changed', 'look changed'])
    assert.deepEqual(r.problems.map((d) => d.where).sort(), ['--ink in :root', 'background in .cards li', 'font-size in h1'])
    assert.ok(r.listed.some((d) => d.what === 'room made for the words' && /min-height in \.cards li/.test(d.where)))
    assert.ok(r.listed.some((d) => d.what === 'letter spacing' && d.now === '-0.5px'))
    assert.ok(kinds((await hand(FREE, swap(OWN, ['class="say"', 'class="say big"']))).problems).includes('look changed'))
  })
  it('refuses what was left of the source: a sentence, most of one, its letters, its addresses', async () => {
    const whole = await hand(FREE, swap(OWN, ['Wheels trued by hand', 'Loans that take ten minutes']))
    assert.deepEqual(kinds(whole.problems), ['words of the source'])
    const most = await hand(FREE, swap(OWN, ['The shop opens from Monday to Saturday.', 'We answer the phone on every weekday, always.']))
    assert.deepEqual(kinds(most.problems), ['words of the source'])
    const hidden = await hand(FREE, swap(OWN, ["title = 'x'", "title = 'Cards made for people who travel'"]))
    assert.ok(kinds(hidden.problems).includes('words of the source'))
    const letters = await hand(CSS, OWN)
    assert.ok(letters.problems.some((d) => d.what === 'letters of the source'), JSON.stringify(letters.problems))
    assert.ok(letters.problems.some((d) => d.what === 'address of the source' && /letters\.example/.test(d.where)))
    const copied = await hand(swap(CSS, ['https://letters.example/', '']), OWN)
    assert.ok(kinds(copied.problems).includes('letters of the source'))
    const link = await hand(FREE, swap(OWN, ['href="#">About', 'href="https://source.example/about">About']))
    assert.deepEqual(kinds(link.problems), ['address of the source'])
  })
  it('refuses what the words break: cut, out of its box, one button on two lines, over another', async () => {
    const long = 'Book a visit to the workshop for the whole family today'
    const cut = await hand(FREE, swap(OWN, ['Book a visit', long]))
    assert.ok(found(cut.problems, 'words cut off'), JSON.stringify(cut.problems))
    assert.ok(found(cut.problems, 'button on more lines'))
    const spill = await hand(FREE, swap(OWN, ['Wheels trued by hand', 'Wheels trued by hand, one spoke after the other, until nothing moves. '.repeat(9)]))
    assert.ok(found(spill.problems, 'words out of their box'), JSON.stringify(spill.problems))
    const wide = await hand(FREE, swap(OWN, ['Repairs', 'Repairsandmaintenanceofeverykindofbicycleyoucanthinkof']))
    assert.ok(wide.problems.some((d) => d.screen === 'phone' && /page wider than the screen|off the screen/.test(d.what)), JSON.stringify(wide.problems))
    const css = `${CSS} .say { height: 26px; margin-bottom: 0 } .go { margin-top: 0 }`, own = `${FREE} .say { height: 26px; margin-bottom: 0 } .go { margin-top: 0 }`, short = swap(BODY, ['We answer the phone on every day of the year.', 'We answer the phone'])
    const over = await hand(own, swap(OWN, ['from Monday to Saturday.', 'from Monday to Saturday, and also on some Sundays.']), approved(css, short))
    assert.ok(found(over.problems, 'words over something else'), JSON.stringify(over.problems))
  })
  it('does not blame the words for what the source does too', async () => {
    const css = `${CSS} .turn { height: 26px; overflow: hidden } .stack { display: grid } .stack p { grid-area: 1/1 }`
    const more = (a, b, c) => `<div class="turn"><p>${a}</p><p>${b}</p></div><div class="stack"><p>${b}</p><p style="opacity:0">${c}</p></div>`
    const r = await hand(css.replace(CSS, FREE), OWN + more('Uno', 'Dos', 'Tres'), approved(css, BODY + more('One', 'Two', 'Three')))
    assert.deepEqual(r.problems, [])
  })
  it('says how many lines each text gained, and how much the page grew', async () => {
    const r = await hand(FREE, swap(OWN, ['The shop opens from Monday to Saturday.', 'The shop opens from Monday to Saturday. On Sundays we ride together, whatever the weather, and everybody is welcome to come along.']))
    assert.deepEqual(r.problems, [])
    const d = r.listed.find((v) => v.what === 'number of lines' && v.screen === 'desktop')
    assert.match(d.where, /The shop opens/)
    assert.ok(d.now > d.before)
    assert.ok(found(r.listed, 'page height'))
  })
  it('lists a piece taken out, a piece added, a picture put in and a program changed', async () => {
    const r = await hand(FREE, swap(OWN, ['<li>Rental</li>', ''], ['<a href="#">About</a>', '<a href="#">About</a><a href="#">Prices</a>'], ["svg'/%3E", "svg' id='mine'/%3E"], ['document.', 'if (1) document.']))
    assert.deepEqual(r.problems, [])
    assert.match(found(r.listed, 'taken out').where, /Support/)
    assert.match(found(r.listed, 'added').where, /Prices/)
    assert.ok(found(r.listed, 'picture put in'))
    assert.ok(found(r.listed, 'program changed'))
  })
  it('is never silent about what else can change', async () => {
    const head = async (extra, body = OWN) => { const page = join(dir, `page-${++n}.html`); writeFileSync(page, html(FREE, body).replace('<title>', `${extra}<title>`)); return check(approved(), page) }
    const sheet = await head('<link rel="stylesheet" href="https://elsewhere.example/a.css">')
    assert.ok(found(sheet.problems, 'style sheet from elsewhere'), JSON.stringify(sheet.problems))
    const phone = await check(approved(), (() => { const page = join(dir, `page-${++n}.html`); writeFileSync(page, html(FREE, OWN).replace(/<meta name="viewport"[^>]*>/, '')); return page })())
    assert.ok(found(phone.problems, 'look changed'), JSON.stringify(phone.problems))
    const mute = await check(approved(), (() => { const page = join(dir, `page-${++n}.html`); writeFileSync(page, html(FREE, OWN).replace('<meta charset="utf-8">', '')); return page })())
    assert.ok(found(mute.problems, 'no charset'), JSON.stringify(mute.problems))
    const comment = await head('<!-- We answer the phone on every day of the year. -->')
    assert.ok(found(comment.problems, 'words of the source'))
    const lost = await head('', swap(OWN, ["data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E", 'not-there.png']))
    assert.ok(found(lost.problems, 'picture does not open'), JSON.stringify(lost.problems))
    const bigger = await hand(`@font-face { font-family: Mine; src: local(Arial); size-adjust: 120% } ${swap(FREE, ['--letters: Arial', '--letters: Mine, Arial'])}`, OWN)
    assert.ok(bigger.listed.some((d) => d.what === 'letters' && /size-adjust/.test(d.now)), JSON.stringify(bigger.listed))
    const empty = await hand(FREE, swap(OWN, ['Wheels trued by hand', '']))
    assert.match(found(empty.listed, 'left without words').where, /Loans that take/)
    assert.equal(found(empty.listed, 'links that lead nowhere yet').now, 3)
    const inside = await hand(FREE, swap(OWN, ["title = 'x'", "style.color = 'red'"]))
    assert.ok(inside.listed.some((d) => d.what === 'program changed' && /red/.test(d.now)), JSON.stringify(inside.listed))
  })
  it('sees words slip under the next piece, touch a neighbour, or leave a bar that folds on the way down', async () => {
    const extra = ' .slip { height: 40px } .next { height: 80px; background: #cfc } .row { display: flex; gap: 6px } .row span { width: 90px; white-space: nowrap } .bar { position: fixed; top: 0; right: 0; width: 200px; background: #ffc } .down .bar { height: 24px; overflow: hidden }'
    const more = (a, b, c) => `<div class="slip"><p>${a}</p></div><div class="next"></div><div class="row"><span>${b}</span><span>Two</span></div><div class="bar"><p>${c}</p></div><script>addEventListener('scroll', () => document.body.classList.toggle('down', scrollY > 60))</script>`
    const at = approved(CSS + extra, BODY + more('One', 'Three', 'Hello')), base = (...v) => hand(FREE + extra, OWN + more(...v), at)
    const [fine, slip, touch, bar] = await Promise.all([base('Uno', 'Tres', 'Hola'), base('Uno dos tres. '.repeat(40), 'Tres', 'Hola'), base('Uno', 'Trescientos', 'Hola'), base('Uno', 'Tres', 'Hola a todos los que vienen de lejos')])
    assert.deepEqual(fine.problems, [])
    for (const [r, what] of [[slip, 'words over something else'], [touch, 'words over something else'], [bar, 'words cut off']]) assert.ok(found(r.problems, what), what + JSON.stringify(r.problems))
  })
  it('sees a size hidden in the font shorthand, or in a variable it uses', async () => {
    for (const [a, b] of [['font: 400 18px/1.4', 'font: 400 16px/1.4'], ['font: 400 18px/1.4', 'font: 400 18px/1.6'], ['font: 400 18px/1.4', 'font: 500 18px/1.4']]) assert.deepEqual(kinds((await hand(swap(FREE, [a, b]), OWN)).problems), ['look changed'], b)
    const sized = (v) => ` :root { --big: ${v} } h1 { font: 700 var(--big)/1.1 Arial }`
    const r = await hand(FREE + sized('24px'), OWN, approved(CSS + sized('40px')))
    assert.deepEqual(r.problems.map((d) => d.where), ['--big in :root'])
  })
  it('measures a piece that was added like the others', async () => {
    const r = await hand(FREE, swap(OWN, ['<a href="#">About</a>', '<a href="#">About</a><a href="#" style="width: 90px; color: red">Everything there is to know about us</a>']))
    assert.ok(found(r.problems, 'button on more lines'), JSON.stringify(r.problems))
    assert.ok(r.problems.some((d) => d.what === 'look changed' && /color/.test(d.where)))
  })
  it('refuses the short sentence, the mail and the telephone of the source, also inside something longer', async () => {
    const contact = (mail, tel, words) => `<p><a href="mailto:${mail}">${words}</a> <a href="tel:${tel}">Call</a></p>`
    const at = approved(CSS, BODY + '<p>Wheels trued by hand</p>' + contact('hello@source.example', '+15550100', 'Mail us'))
    const own = swap(OWN, ['Wheels trued by hand', 'Rims made straight'])
    const good = await hand(FREE, own + '<p>Every rim made straight</p>' + contact('me@mine.example', '+15550199', 'Write to me'), at)
    assert.deepEqual(good.problems, [])
    const bad = await hand(FREE, own + '<p>Wheels trued by hand, one after the other</p>' + contact('hello@source.example', '+15550100', 'Write to me'), at)
    assert.deepEqual(kinds(bad.problems).sort(), ['address of the source', 'address of the source', 'address of the source', 'words of the source'], JSON.stringify(bad.problems))
  })
  it('knows a family from a word, and a bought file from a free one', async () => {
    const named = CSS.replaceAll('Paid Sans', 'Circular'), free = FREE.replace('--letters: Arial', '--letters: "Open Sans", Arial')
    const word = await hand(FREE, swap(OWN, ['Your bicycle ready', 'Circular rides, ready']), approved(named))
    assert.deepEqual(word.problems, [])
    const kept = await hand(`@import url("https://fonts.googleapis.com/css2?family=Open+Sans"); @font-face { font-family: Sans; src: url("paid.woff2") } ${free}`, OWN, approved(CSS.replaceAll('Paid Sans', 'Sans')))
    assert.ok(found(kept.problems, 'letters of the source'), JSON.stringify(kept.problems))
    const imported = await hand(`@import url("https://elsewhere.example/a.css"); ${FREE}`, OWN)
    assert.ok(found(imported.problems, 'style sheet from elsewhere'))
  })
  it('sees a bar that grew over the page, a label beside an icon on two lines, and leaves a slide out of sight alone', async () => {
    const css = ' body { padding-top: 60px } .bar { position: fixed; top: 0; left: 0; width: 220px; padding: 8px; background: #ffc } .go2 { display: inline-flex; width: 200px; gap: 8px; background: #cfc } .view { overflow: hidden; width: 300px } .track { display: flex; width: 900px } .track p { flex: 0 0 300px }'
    const more = (a, b, c) => `<div class="bar">${a}</div><button class="go2"><span>${b}</span><i>→</i></button><div class="view"><div class="track"><p>Uno</p><p>${c}</p></div></div>`
    const at = approved(CSS + css, more('Hello', 'Book', 'Two') + BODY), base = (...v) => hand(FREE + css, more(...v) + OWN, at)
    const [fine, bar, label] = await Promise.all([base('Hola', 'Reserva', 'Dos palabras de sobra aqui'), base('Hola a todos los que vienen de lejos a visitarnos hoy mismo', 'Reserva', 'Dos'), base('Hola', 'Reserva una visita para toda la familia', 'Dos')])
    assert.deepEqual(fine.problems, [])
    assert.ok(found(bar.problems, 'words over something else'), JSON.stringify(bar.problems))
    assert.ok(found(label.problems, 'button on more lines'), JSON.stringify(label.problems))
  })
  it('says every thing on its own line', async () => {
    const r = await hand(FREE, swap(OWN, ['Wheels trued by hand', 'Loans that take ten minutes'], ['The shop opens from Monday to Saturday.', 'We answer the phone on every day of the year.']))
    assert.match(r.report, /loans that take ten minutes/)
    assert.match(r.report, /we answer the phone on every day of the year/)
  })
  it('refuses a button left without words, words that are not shown, a colour set by the program', async () => {
    const mute = await hand(FREE, swap(OWN, ['Book a visit', '']))
    assert.ok(found(mute.problems, 'button without words'), JSON.stringify(mute.problems))
    const gone = await hand(`${FREE} .say { display: none }`, OWN)
    assert.match(found(gone.problems, 'words not shown').where, /The shop opens/)
    const painted = await hand(FREE, swap(OWN, ["title = 'x'", "style.setProperty('color', 'rgb(200, 0, 0)')"]))
    assert.ok(painted.problems.some((d) => d.what === 'look changed' && /200, 0, 0/.test(d.now)), JSON.stringify(painted.problems))
    const piled = await hand(swap(FREE, ['letter-spacing: -1px', 'letter-spacing: -9px']), OWN)
    assert.ok(found(piled.problems, 'look changed'), JSON.stringify(piled.problems))
    assert.deepEqual((await hand(`${FREE} h1 { scroll-margin-top: 80px }`, OWN)).problems, [])
  })
  it('keeps refusing a colour the program sets on more and more pieces', async () => {
    const more = "<script>const red = (s) => document.querySelectorAll(s).forEach((e) => { e.style.color = 'rgb(200, 0, 0)' }); red('h1'); setTimeout(() => red('.cards li'), 2200)</script>"
    const r = await hand(FREE, OWN + more)
    assert.ok(r.problems.some((d) => d.what === 'look changed' && /200, 0, 0/.test(d.now)), JSON.stringify(r.listed))
  })
  it('finds the name of the source from its address, however that is made', () => {
    for (const [url, source, page, name] of [
      ['https://imprint.co/', 'Imprint Core and more', 'Ask Imprint Core', 'Imprint'],
      ['https://www.mozilla.org/en-US/', 'Why Mozilla', 'Mozilla', 'Mozilla'],
      ['https://www.bbc.co.uk/', 'The BBC today', 'on the BBC', 'BBC'],
      ['https://teenage.engineering/', 'Teenage Engineering', 'Teenage shop', 'Teenage'],
      ['https://www.redhat.com/', 'Work at Red Hat now', 'From Red Hat', 'Red Hat'],
      ['https://www.redhat.com/', 'Work at Red Hat now', 'FROM RED HAT', 'RED HAT'],
      ['https://stripe.com/', 'Stripe payments', 'STRIPE payments', 'STRIPE'],
      ['https://myshop.com/', 'At My Shop', 'At MyShop', 'MyShop'],
      ['https://acme.vercel.app/', 'Acme, made with Vercel', 'Acme on Vercel', 'Acme'],
      ['https://acme.webflow.io/', 'Acme cards', 'Ask Acme', 'Acme'],
      ['https://www.acme.github.io/site/', 'Acme cards', 'Ask Acme', 'Acme'],
      ['https://docs.github.com/', 'GitHub Docs', 'GitHub Docs', 'GitHub'],
      ['https://vercel.com/', 'Vercel ships', 'Vercel ships', 'Vercel'],
    ]) assert.deepEqual(brandIn(url, [source], [page]).refused, [name], url)
    // a word anybody may use, and an address that names nobody
    assert.deepEqual(brandIn('https://square.com/', ['Square', 'a square table'], ['A square room']), { refused: [], word: ['square'] })
    assert.deepEqual(brandIn('https://www.gov.uk/', ['Gov news'], ['Gov news']), { refused: [], word: [] })
  })
  it('knows a sentence with some words swapped, and the name of the source', async () => {
    const near = await hand(FREE, swap(OWN, ['The shop opens from Monday to Saturday.', 'We answer every phone on any day of this year.']))
    assert.deepEqual(kinds(near.problems), ['words of the source'], JSON.stringify(near.problems))
    const long = 'Individually personalized marketing connects with your customers at the right place, at the right time, and with exactly the right offers.'
    const less = await hand(FREE, swap(OWN, ['Rental', 'Individually personalized marketing helps your customers at every right place and time.']), approved(CSS, swap(BODY, ['Support', long])))
    assert.ok(found(less.problems, 'words of the source'), JSON.stringify(less.problems))
    const named = await hand(FREE, swap(OWN, ['Rental', 'Source rental']), approved(CSS, swap(BODY, ['Support', 'Source support'])))
    assert.ok(found(named.problems, 'name of the source'), JSON.stringify(named.problems))
    const code = "<script>addEventListener('x', () => { document.body.style.transform = `translateX(${-1 * document.body.offsetWidth}px)` })</script>"
    const same = await hand(FREE, OWN + code, approved(CSS, BODY + code))
    assert.deepEqual(same.problems, [])
    assert.doesNotMatch(found(same.listed, 'short words kept from the source').where, /translate|say/)
  })
  it('sees a space that is written and not shown', async () => {
    const css = ' .figure { display: flex; margin: 20px } .line b { font-weight: 400 }', at = approved(CSS + css, BODY + '<div class="figure"><span>99</span><span>%</span></div><p class="line"><b>One</b><b> two</b></p>')
    const r = await hand(FREE + css, OWN + '<div class="figure"><span>6</span><span> dias</span></div><p class="line"><b>Uno</b><b> dos</b></p>', at)
    assert.deepEqual([...new Set(r.problems.map((d) => `${d.what} ${d.where}`))], ['space not shown “dias”'], JSON.stringify(r.problems))
  })
  it('loses nothing that shows at only one of its two looks', async () => {
    const blink = (s, css, from, to) => `setTimeout(() => { document.querySelector('${s}').style.cssText = '${css}' }, ${from}); setTimeout(() => { document.querySelector('${s}').style.cssText = '' }, ${to});`
    const r = await hand(FREE, `${OWN}<script>${blink('h1', 'position: relative; left: -300px', 1400, 2150)}${blink('.say', 'position: relative; left: -200px', 2250, 2950)}</script>`)
    assert.deepEqual(r.problems, [])
    for (const words of [/Your bicycle/, /The shop opens/]) assert.ok(r.listed.some((d) => /one of two moments/.test(d.what) && words.test(d.where)), JSON.stringify(r.listed))
  })
  it('sees a colour the program sets late, or on the page itself', async () => {
    const late = await hand(FREE, `${OWN}<script>setTimeout(() => { document.querySelector('h1').style.color = 'rgb(200, 0, 0)' }, 3000); document.body.style.backgroundColor = 'rgb(0, 200, 0)'</script>`)
    for (const c of [/200, 0, 0/, /0, 200, 0/]) assert.ok(late.problems.some((d) => d.what === 'look changed' && c.test(d.now)), JSON.stringify(late.problems))
    // a menu that marks the part of the page on the screen marks another one when the page is longer
    const spy = "<script>addEventListener('scroll', () => { document.querySelector('nav a').style.color = scrollY > 500 && scrollY < 700 ? 'red' : '' })</script>"
    const r = await hand(`${FREE} .more { height: 1600px }`, `${OWN}<div class="more"></div>${spy}`, approved(`${CSS} .more { height: 1000px }`, `${BODY}<div class="more"></div>${spy}`))
    assert.deepEqual(r.problems, [])
  })
  it('knows the short sentence, the hidden one and the one from a paragraph with a word swapped, and no other', async () => {
    const said = 'With this card you travel further. Our people help your customers find exactly what they came for. From here on, some of your work will be done by those who know it well, every single day.'
    const at = approved(CSS, swap(BODY, ['Support', said]))
    for (const [a, b] of [['Rental', 'Loans that take nine minutes'], ['</ul>', '</ul><!-- Loans that take nine minutes -->'], ['Rental', 'Call us. Our people help your visitors find exactly what they need. Come by.']]) {
      const r = await hand(FREE, swap(OWN, [a, b]), at)
      assert.ok(found(r.problems, 'words of the source'), `${b}: ${JSON.stringify(r.problems)}`)
    }
    assert.deepEqual((await hand(FREE, swap(OWN, ['Rental', 'Some repairs will wait, every wheel done well']), at)).problems, [])
  })
  it('sees what hides behind something else that was there', async () => {
    const css = ' .fig { display: flex; margin: 20px } .mark { position: relative; height: 90px } .mark::before { content: ""; position: absolute; left: 300px; top: 0; width: 80px; height: 80px; background: #d00 } .mark p { width: 280px; white-space: nowrap } .low { height: 1500px } .tag { width: 200px; height: 18px; padding: 2px; margin: 20px; background: #eee } .tag p { width: 400px; height: 14px; overflow: hidden; white-space: nowrap } .view { overflow: hidden; width: 300px; margin: 20px } .track { display: flex; width: 600px } .track p { flex: 0 0 300px } .far { position: absolute; left: 95%; white-space: nowrap }'
    const more = (a, b, c, d, far, src) => `<div class="fig"><span>${a}</span>${b}</div><div class="mark"><p>${c}</p></div><div class="tag"><p>${d}</p></div><section><div class="view"><div class="track"><p>Uno</p><p>Dos</p></div></div>${far}</section><div class="low"></div><img alt="" loading="lazy" width="50" height="50" src="${src}">`
    const dot = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"
    const r = await hand(`${FREE} ${css}` + ' @font-face { font-family: "paid sans"; src: url("paid.woff2") }', OWN + more('6', ' <span>dias</span>', 'Una frase que ya es mucho mas larga que la otra', 'Tres palabras cortas y otras mas que salen muy lejos de su caja', '<p class="far">Muy lejos de todo lo demas aqui</p>', 'nada.png'), approved(CSS + css, BODY + more('99', '<span>%</span>', 'Corta', 'Tres', '', dot)))
    const has = (what, where) => assert.ok(r.problems.some((d) => d.what === what && where.test(d.where)), `${what} ${where}: ${JSON.stringify(r.problems)}`)
    has('space not shown', /dias/)
    has('letters of the source', /paid sans/i)
    has('words over something else', /Una frase/)
    has('picture does not open', /nada/)
    has('words off the screen', /Muy lejos/)
    assert.ok(r.problems.some((d) => /cut off|out of their box/.test(d.what) && /Tres palabras/.test(d.where) && d.screen === 'desktop'), JSON.stringify(r.problems))
  })
  it('keeps the weights of one file apart when it holds them all', () => {
    const uses = (face) => usesOf([face], [{ marks: { copy: [{ runs: [{ text: 'ab', style: { family: '"Paid"', weight: 400 } }, { text: 'c', style: { family: 'Paid', weight: 700 } }] }] } }]).map((u) => u.weights)
    assert.deepEqual(uses('@font-face { font-family: "Paid"; src: url(a.woff2) }'), [['400', '700']])
    assert.deepEqual(uses('@font-face { font-family: "Paid"; font-weight: 100 900; src: url(a.woff2) }'), [['400'], ['700']])
  })
  it('names each picture by what is beside it, and says when a box was left empty', async () => {
    const css = ' .foot { height: 700px; background: #eee; padding: 20px }', more = (t) => `<div class="foot">${t}</div>`
    const r = await hand(FREE + css, OWN.replace(/<img[^>]*>/, '') + more('<p>Uno dos</p>'), approved(CSS + css, `<div>${BODY}</div>`.slice(5, -6) + more('<p>One two</p>'.repeat(20))))
    assert.match(found(r.listed, 'taken out').where, /img/)
    assert.ok(r.listed.some((d) => d.what === 'room left empty' && d.now - d.before > 300), JSON.stringify(r.listed))
    assert.ok(found(r.listed, 'language'))
  })
  it('does not count a picture behind a whole list as something the words ran over', async () => {
    const css = ' .back { position: relative; height: 300px } .back img { position: absolute; inset: 0; width: 100%; height: 100% } .back ul { position: relative }'
    const more = (a, b) => `<div class="back"><img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"><ul>${a}${b}</ul></div>`
    const r = await hand(FREE + css, OWN + more('<li>Uno</li>', '<li>Dos</li>'), approved(CSS + css, BODY + more('<li><a href="#">One</a></li>', '<li><a href="#">Two</a></li>')))
    assert.deepEqual(r.problems, [])
  })
  it('looks at a row that turns by itself at the same moment on both pages', async () => {
    // 1500 ms keeps every turn away from the moments looked at (1800, 4200, 5600, and each 700 later): on a turn, one page shows the next row
    const css = ' .view { overflow: hidden; width: 300px } .track { display: flex; width: 900px } .track p { flex: 0 0 300px }'
    const more = (a, b, c) => `<div class="view"><div class="track"><p>${a}</p><p>${b}</p><p>${c}</p></div></div><script>addEventListener('load', () => { let k = 0; setInterval(() => { document.querySelector('.track').style.transform = 'translateX(' + -300 * (++k % 3) + 'px)' }, 1500) })</script>`
    const r = await hand(FREE + css, OWN + more('Uno dos tres', 'Cuatro cinco', 'Seis siete ocho'), approved(CSS + css, BODY + more('One', 'Two', 'Three')))
    assert.deepEqual(r.problems, [])
  })
  it('sees what breaks between the two sizes that were compared', async () => {
    const css = ' .fixed { width: 380px; background: #eee } @media (min-width: 1100px) { .pair { width: 1100px } } .pair { display: flex } .pair p { flex: none; width: 620px }'
    const more = (a) => `<div class="fixed">${a}</div><div class="pair"><p>${a}</p><p>${a}</p></div>`
    const at = approved(CSS + css.replace(/ \.pair p.*/, ' .pair p { flex: 1 }'), BODY + more('One'))
    const fine = await hand(FREE + css.replace(/ \.fixed { width: 380px/, ' .fixed { max-width: 380px').replace(/ \.pair p.*/, ' .pair p { flex: 1 }'), OWN + more('Uno'), at)
    assert.deepEqual(fine.problems, [])
    const r = await hand(FREE + css, OWN + more('Uno'), at)
    assert.ok(r.problems.some((d) => d.screen === '360 px wide' && d.what === 'page wider than the screen'), JSON.stringify(r.problems))
    assert.ok(r.problems.some((d) => d.screen === '1024 px wide'), JSON.stringify(r.problems))
  })
  it('refuses letters that only this computer has', async () => {
    const r = await hand(swap(FREE, ['--letters: Arial', '--letters: "Somebody Sans", Arial']), OWN)
    assert.ok(r.problems.some((d) => d.what === 'letters not in the page' && /Somebody Sans/.test(d.where)), JSON.stringify(r.problems))
  })
  it('counts a link to a part the page does not have', async () => {
    const r = await hand(FREE, swap(OWN, ['href="#">Repairs', 'href="#nowhere">Repairs'], ['href="#">About', 'href="#abertura%20">About'], ['class="say"', 'class="say" id="abertura "'], ['class="go" href="#"', 'class="go" href="#top"']))
    assert.equal(found(r.listed, 'links that lead nowhere yet').now, 1)
    // the name of a field is no place to go to, the old name of a link is
    const names = await hand(FREE, swap(OWN, ['href="#">Repairs', 'href="#viewport">Repairs'], ['href="#">About', 'href="#old">About'], ['class="go" href="#"', 'class="go" name="old" href="#top"']))
    assert.equal(found(names.listed, 'links that lead nowhere yet').now, 1)
  })
  it('sees a picture that does not open, however the page paints it, and says which one never came', async () => {
    const dot = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E", css = ` .say { background: url("${dot}") } .go { mask-image: url(#m) } .go::before { content: url("${dot}") "url(\\"no.png\\")" } body::before { content: ""; background: url("${dot}") }`
    const names = ['say.jpg', 'go.jpg', 'body.jpg'], lost = names.reduce((t, v) => t.replace(dot, v), css)
    const born = swap(OWN, ["title = 'x'", `append(Object.assign(document.createElement('i'), { style: 'background: url(born.jpg)' }))`])
    const [r, clean] = [await hand(FREE + lost, born, approved(CSS + css)), await hand(FREE + css, OWN, approved(CSS + css))]
    const said = (r) => [...new Set(r.problems.filter((d) => d.what === 'picture does not open').map((d) => d.where.split('/').pop()))].sort()
    assert.deepEqual(said(r), [...names, 'born.jpg'].sort(), JSON.stringify(r.problems))
    assert.deepEqual(said(clean), [])
    // one asked for once the page was open, and that takes too long, was not seen: it is told, not passed over
    const server = createServer(() => {}).listen(0).unref(), at = `http://127.0.0.1:${server.address().port}`
    const slow = await hand(FREE, swap(OWN, ["title = 'x'", `title = 'x'; addEventListener('load', () => setTimeout(() => { document.body.append(Object.assign(new Image(), { src: '${at}/never.png' }), Object.assign(document.createElement('i'), { style: 'background: url(${at}/never-too.png)' })) }, 200))`]))
    server.closeAllConnections()
    server.close()
    assert.equal(new Set(slow.listed.filter((d) => d.what === 'picture too slow to check').map((d) => d.where)).size, 2, JSON.stringify(slow.listed))
  })
  it('leaves nothing of the source on the disk when it is stopped, whatever it was doing', { skip: process.platform === 'win32' }, async () => {
    for (const stop of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
      const own = mkdtempSync(join(dir, 'left-'))
      const p = spawn(process.execPath, ['--input-type=module', '-e', `import { folder } from ${JSON.stringify(new URL('../../skills/site-lookalike/browser.mjs', import.meta.url).href)}; folder(); setInterval(() => {}, 1000); console.log('ready')`], { env: { ...process.env, TMPDIR: own }, stdio: ['ignore', 'pipe', 'inherit'] })
      await new Promise((ok) => { p.stdout.on('data', ok); p.on('exit', ok) })
      assert.equal(readdirSync(own).length, 1)
      p.kill(stop)
      await new Promise((ok) => p.on('exit', ok))
      assert.deepEqual(readdirSync(own), [], stop)
    }
  })
  it('starts no browser while it is being stopped, and does not wait for one that never started', { skip: process.platform === 'win32' }, async () => {
    const own = mkdtempSync(join(dir, 'late-')), lib = JSON.stringify(new URL('../../skills/site-lookalike/browser.mjs', import.meta.url).href), dud = join(own, 'dud')
    writeFileSync(dud, 'not a program', { mode: 0o644 })
    const run = async (code, env, stop) => {
      const tmp = mkdtempSync(join(own, 'tmp-')), p = spawn(process.execPath, ['--input-type=module', '-e', `import { folder, withPage } from ${lib}; ${code}`], { env: { ...process.env, TMPDIR: tmp, ...env }, stdio: ['ignore', 'pipe', 'ignore'] })
      const ended = new Promise((ok) => p.on('exit', () => ok(true)))
      await new Promise((ok) => p.stdout.once('data', ok))
      p.kill(stop)
      const over = await Promise.race([ended, new Promise((ok) => setTimeout(ok, 8000, false))])
      p.kill('SIGKILL')
      return [over, readdirSync(tmp)]
    }
    assert.deepEqual(await run(`folder(); setInterval(() => withPage(() => new Promise(() => {})).catch(() => {}), 1000); process.on('SIGINT', () => setTimeout(() => withPage(() => new Promise(() => {})).catch(() => {}), 100)); console.log('ready')`, {}, 'SIGINT'), [true, []])
    assert.deepEqual(await run(`folder(); process.on('SIGINT', () => {}); withPage(() => {}).catch(() => {}); process.kill(process.pid, 'SIGINT'); setInterval(() => {}, 1000); console.log('ready')`, { CHROME_PATH: dud }, 'SIGINT'), [true, []])
  })
  it('asks for the letters of the source as an ordinary browser', async () => {
    const font = ['/usr/share/fonts', '/System/Library/Fonts', 'C:/Windows/Fonts'].filter(existsSync).flatMap((d) => readdirSync(d, { recursive: true }).map((f) => join(d, String(f)))).find((f) => /\.ttf$/i.test(f))
    const server = createServer((req, res) => { res.setHeader('access-control-allow-origin', '*'); /Headless/.test(req.headers['user-agent']) ? res.writeHead(403).end() : res.end(readFileSync(font)) }).listen(0).unref()
    const [found] = await nearest(`@font-face { font-family: Theirs; src: url(http://127.0.0.1:${server.address().port}/f.ttf) }`, [{ family: 'Theirs', weights: ['400'], chars: { a: 5, e: 5 } }], [{ family: 'Arial' }])
    assert.ok(!found.missing, JSON.stringify(found))
  })
  it('puts the nearest letters first', async () => {
    const uses = [{ family: 'Arial', weights: ['400'], chars: { a: 5, e: 5, n: 3, g: 1, R: 1 } }]
    const [{ list }] = await nearest('', uses, [{ family: 'monospace' }, { family: 'serif' }, { family: 'Arial' }])
    assert.equal(list[0].family, 'Arial')
    assert.ok(list[0].alike > 99 && list[1].alike < 95, JSON.stringify(list))
    assert.ok(Math.abs(list[0].tracking) < 0.001)
  })
  it('only starts from a page that was approved, and works from the command line', async () => {
    const run = (prog, args) => new Promise((ok) => execFile(process.execPath, [fileURLToPath(new URL('../../skills/site-lookalike/' + prog, import.meta.url)), ...args], { timeout: 90_000 }, (e, out, err) => ok({ code: e?.code ?? 0, text: out + err })))
    const css = FREE, base = join(dir, 'base.html'), page = join(dir, 'mine.html'), bad = join(dir, 'bad.html')
    writeFileSync(join(dir, 'more.css'), '.x { color: red }')
    writeFileSync(base, html(css, BODY).replace('<title>', "<link rel='stylesheet' href='more.css?v=1'><title>"))
    writeFileSync(page, html(css, OWN).replace('<title>', "<link rel='stylesheet' href='more.css'><title>"))
    writeFileSync(bad, html(swap(css, ['#dde', '#a00']), BODY))
    const [yes, no] = await Promise.all([run('compare.mjs', [base, base, join(dir, 'yes')]), run('compare.mjs', [base, bad, join(dir, 'no')])])
    assert.deepEqual([yes.code, no.code], [0, 1], yes.text + no.text)
    const [good, never] = await Promise.all([run('handover.mjs', ['check', join(dir, 'yes'), page, join(dir, 'out')]), run('handover.mjs', ['check', join(dir, 'no'), page, join(dir, 'out-no')])])
    assert.equal(good.code, 0, good.text)
    assert.match(readFileSync(join(dir, 'out', 'report.md'), 'utf8'), /^# Ready/)
    assert.ok(existsSync(join(dir, 'out', 'phone-1.png')))
    assert.equal(never.code, 2)
    assert.match(never.text, /not approved/)
    // refused, it may still go out as alike, and then the first thing it says is what differs
    const like = join(dir, 'like.html')
    writeFileSync(like, html(swap(css, ['#dde', '#a00']), OWN))
    const only = await run('handover.mjs', ['check', join(dir, 'no'), like, join(dir, 'out-like'), '--alike'])
    assert.equal(only.code, 0, only.text)
    assert.match(only.text, /as alike, NOT identical/)
    assert.match(readFileSync(join(dir, 'out-like', 'report.md'), 'utf8'), /^# Ready to hand over as alike, NOT identical[\s\S]*## Why it is not identical[\s\S]*rgb\(170, 0, 0\)[\s\S]*## What changed/)
    assert.equal(JSON.parse(readFileSync(join(dir, 'out-like', 'report.json'), 'utf8')).identical, false)
  })
})
