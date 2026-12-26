// node --test compare.test.mjs     needs a Chromium, no network
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe } from 'node:test'
import { it } from '../shard.mjs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { capture } from '../../skills/site-lookalike/capture.mjs'
import { compare, filesOf, write } from '../../skills/site-lookalike/compare.mjs'

const dir = mkdtempSync(join(tmpdir(), 'compare-test-'))
after(() => rmSync(dir, { recursive: true, force: true }))
const screens = [{ name: 'desktop', width: 1000, height: 700, mobile: false }]
const CSS = `
  * { box-sizing: border-box; margin: 0 } body { background: #efefef; font: 18px/24px Arial, sans-serif; color: #111 }
  .card { width: 384px; margin: 100px auto 0; padding: 24px; border-radius: 15px; background: #fff; border: 1px solid #ccc; box-shadow: 0 0 10px rgba(0,0,0,.15) }
  h1 { font-size: 32px; line-height: 38px; font-weight: 400 } p { margin-top: 20px } b { font-weight: 400; color: #887c71 }
  .tag { display: inline-block; margin-top: 20px; padding: 8px 10px; border-radius: 5px; background: #111; color: #fff }
  .line { height: 20px; margin: 60px 100px 0; outline: 2px solid #111; outline-offset: 4px }
  svg { display: block; margin: 40px 100px 0 } video { display: block; width: 400px; height: 200px; margin: 40px 100px 0; background: #ddd }
  .late { margin: 700px 100px 100px; padding: 20px; background: #fff; opacity: 0; transform: translateY(40px); transition: .3s } .late.on { opacity: 1; transform: none }`
const BODY = `
  <div class="card"><h1>One card, measured</h1><p>The words sit <b>inside</b> it and wrap over more than one line.</p><span class="tag">Open</span></div>
  <div class="line"></div>
  <svg width="60" height="60" viewBox="0 0 60 60"><path d="M5 5h50v50h-50z" fill="none" stroke="#111" stroke-width="4"/></svg>
  <video></video>
  <div class="late">Shown on scroll</div>
  <script>new IntersectionObserver((l) => l.forEach((e) => e.isIntersecting && e.target.classList.add('on')), { threshold: .5 }).observe(document.querySelector('.late'))</script>`
let n = 0
const page = (css = CSS, body = BODY, html = '') => {
  const file = join(dir, `${++n}.html`)
  writeFileSync(file, `<!doctype html><html ${html}><meta charset="utf-8"><title>t</title><style>${css}</style><body>${body}</body></html>`)
  return pathToFileURL(file).href
}
const swap = (text, from, to) => {
  assert.ok(text.includes(from), `fixture has no ${from}`)
  return text.replace(from, to)
}
const base = page()
const against = async (copy, ref = base) => (await compare(ref, copy, { screens, tries: 1 }))[0]
const kinds = (list) => [...new Set(list.map((d) => d.what))]
const refuses = (name, copy, what) => it(name, async () => {
  const r = await against(copy)
  assert.equal(r.identical, false)
  assert.ok(kinds(r.problems).includes(what), `expected “${what}” in ${JSON.stringify(kinds(r.problems))}`)
})

describe('compare', { concurrency: 2 }, () => {
  it('passes a page against itself, and measured what only appears on scroll', async () => {
    const r = await against(base)
    assert.deepEqual(r.problems, [])
    assert.ok(r.pages.reference.marks.some((m) => m.name === 'Shown on scroll' && m.kind === 'text'))
    assert.deepEqual(kinds(r.listed), ['cannot see inside, nor over it', 'pixels not compared'])
  })
  it('passes the same look written with other code', async () => {
    const css = swap(swap(CSS, 'body { background: #efefef;', 'html { background: #efefef } body {'), '.late { margin: 700px', 'i { font-style: normal } .late { margin: 700px')
    const body = swap(BODY, '<h1>One card, measured</h1>', '<div><h1><i>One </i><i style="display:inline-block">card,</i> measured</h1></div>')
    assert.deepEqual((await against(page(css, body))).problems, [])
  })

  refuses('one colour', page(swap(CSS, '#887c71', '#887c81')), 'text colour')
  refuses('one corner', page(swap(CSS, 'border-radius: 15px', 'border-radius: 12px')), 'corner')
  refuses('one letter size', page(swap(CSS, 'h1 { font-size: 32px', 'h1 { font-size: 31px')), 'letter size')
  refuses('one line height', page(swap(CSS, 'line-height: 38px', 'line-height: 39px')), 'line height')
  refuses('one fill', page(swap(CSS, '.tag { display: inline-block; margin-top: 20px; padding: 8px 10px; border-radius: 5px; background: #111', '.tag { display: inline-block; margin-top: 20px; padding: 8px 10px; border-radius: 5px; background: #151515')), 'fill')
  refuses('one border', page(swap(CSS, 'border: 1px solid #ccc', 'border: 1px solid #bbb')), 'border')
  refuses('one shadow', page(swap(CSS, 'rgba(0,0,0,.15)', 'rgba(0,0,0,.25)')), 'shadow')
  refuses('a block 3 px away', page(swap(CSS, 'margin: 100px auto 0', 'margin: 103px auto 0')), 'position')
  refuses('a block that is missing', page(CSS, swap(BODY, '<span class="tag">Open</span>', '')), 'missing')
  refuses('a block too many', page(CSS, swap(BODY, '<video>', '<div class="card">More</div><video>')), 'extra')
  refuses('other words', page(CSS, swap(BODY, 'Open', 'Shut')), 'words')
  refuses('the page colour', page(swap(CSS, '#efefef', '#eeeeee')), 'page colour')
  refuses('a drawn line in a slightly other colour', page(swap(CSS, 'outline: 2px solid #111', 'outline: 2px solid #161616')), 'pixels')
  refuses('an accent on other words', page(CSS, swap(BODY, 'sit <b>inside</b>', '<b>sit inside</b>')), 'styles inside the text')
  refuses('a line no measure sees', page(swap(CSS, 'outline-offset: 4px', 'outline-offset: 9px')), 'pixels')

  it('allows 2 px', async () => {
    assert.deepEqual((await against(page(swap(CSS, 'margin: 100px auto 0', 'margin: 102px auto 0')))).problems, [])
  })
  it('says a push down once, with how many blocks follow', async () => {
    const moved = (await against(page(swap(CSS, 'margin: 100px auto 0', 'margin: 130px auto 0')))).problems.filter((p) => p.what === 'position')
    assert.equal(moved.length, 1)
    assert.ok(moved[0].alsoMoved >= 5)
  })
  it('never keeps quiet about a changed drawing', async () => {
    const r = await against(page(CSS, swap(BODY, 'M5 5h50v50h-50z', 'M5 5l50 50')))
    assert.deepEqual(r.problems, [])
    assert.ok(kinds(r.listed).includes('picture looks different, or what is over it'))
  })
  it('lists a neutral block in place of a video, and refuses one of another size', async () => {
    const block = (h) => page(CSS, swap(BODY, '<video></video>', `<div style="width:400px;height:${h}px;margin:40px 100px 0;background:#ddd"></div>`))
    const [same, other] = await Promise.all([against(block(200)), against(block(180))])
    assert.deepEqual(same.problems, [])
    assert.ok(kinds(same.listed).includes('cannot see inside, nor over it'))
    assert.ok(kinds(other.problems).includes('size'))
  })
  it('lists swapped letters', async () => {
    const r = await against(page(swap(CSS, 'Arial, sans-serif', '"Liberation Sans", Arial, sans-serif')))
    assert.ok(kinds(r.listed).includes('letters'))
    assert.ok(!kinds(r.problems).includes('letters'))
  })
  it('accepts a part that moves by itself, but not in other colours', async () => {
    const moving = (colour) => page(CSS, BODY + `<div id="m" style="height:50px"></div><script>setInterval(() => { document.getElementById('m').style.backgroundImage = 'linear-gradient(90deg, #111 ' + (Date.now() / 50 % 40) + '%, ${colour} 80%)' }, 50)</script>`)
    const ref = moving('#a9c2c2')
    const [same, other] = await Promise.all([against(moving('#a9c2c2'), ref), against(moving('#c2a9a9'), ref)])
    assert.deepEqual(same.problems, [])
    assert.ok(kinds(same.listed).includes('moves by itself'))
    assert.deepEqual(kinds(other.problems), ['colours of a moving part'])
  })
  it('compares everything that stays in a part that moves', async () => {
    const badge = (css, move = 'animation: go 2s linear infinite') => page(CSS + `@keyframes go { to { transform: translateX(200px) } } .m { width: 120px; margin: 20px; border-radius: 4px; background: #fff; ${move}; ${css} }`, BODY + '<div class="m">Moving</div>')
    const ref = badge('')
    const [same, corner, still] = await Promise.all([against(badge(''), ref), against(badge('border-radius: 24px'), ref), against(badge('', ''), ref)])
    assert.deepEqual(same.problems, [])
    assert.ok(kinds(same.listed).includes('moves by itself'))
    assert.deepEqual(kinds(corner.problems), ['corner'])
    assert.deepEqual(still.problems, [])
    assert.ok(still.listed.some((d) => d.what === 'moves by itself' && d.copy.startsWith('still')))
  })
  it('compares what stays in a part that a script moves', async () => {
    const moving = (radius) => page(CSS, BODY + `<div id="m" style="width:120px;border-radius:${radius}px;background:#fff">Moving</div><script>setInterval(() => { document.getElementById('m').style.marginLeft = Date.now() / 20 % 300 + 'px' }, 30)</script>`)
    const ref = moving(4)
    const [same, corner] = await Promise.all([against(moving(4), ref), against(moving(24), ref)])
    assert.deepEqual(same.problems, [])
    assert.ok(same.listed.some((d) => d.what === 'moves by itself' && d.reference.startsWith('position')))
    // its size cannot be compared when that changes too, but the list says how large a still one is
    const grows = page(CSS, BODY + `<div id="m" style="width:120px;height:40px;background:#fff"></div><script>setInterval(() => { document.getElementById('m').style.width = 120 + Date.now() / 20 % 300 + 'px' }, 30)</script>`)
    const still = await against(page(CSS, BODY + '<div style="width:90px;height:40px;background:#fff"></div>'), grows)
    assert.ok(still.listed.some((d) => d.what === 'moves by itself' && /^still · x .* 90×40/.test(d.copy)), JSON.stringify(still.listed))
    assert.deepEqual(kinds(corner.problems), ['corner'])
  })
  it('never approves a page whose content scrolls inside a box, and lists a small one', async () => {
    const box = (h) => page(CSS, `<div style="height:${h}px;overflow:auto">${BODY}</div>`)
    const [whole, small] = [box(700), box(200)]
    const [a, b] = await Promise.all([against(whole, whole), against(small, small)])
    assert.ok(kinds(a.problems).includes('not measured'))
    assert.deepEqual(b.problems, [])
    assert.ok(kinds(b.listed).includes('scrolls inside, the rest not compared'))
  })
  it('finds a picture that a header pushed down after it was measured', async () => {
    const grows = (fill) => page('* { margin: 0 } header { height: 60px; position: sticky; top: 0; background: #ddd } header.on { height: 90px } img { display: block; width: 400px; height: 600px }', `<header></header><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Crect width='100%25' height='100%25' fill='${fill}'/%3E%3C/svg%3E"><div style="height:1500px"></div><script>addEventListener('scroll', () => document.querySelector('header').classList.toggle('on', scrollY > 100))</script>`)
    const r = await against(grows('gray'), grows('teal'))
    assert.deepEqual(r.problems, [])
    assert.ok(kinds(r.listed).includes('picture looks different, or what is over it'))
  })
  it('leaves out a menu that waits closed beside the screen', async () => {
    const menu = (css) => page(CSS + ` .menu { position: fixed; top: 0; width: 900px; height: 600px; overflow: auto; background: #fff; ${css} }`, BODY + `<div class="menu"><div style="height:1400px">Menu</div></div>`)
    for (const closed of ['left: -900px', 'left: 0; top: -600px', 'left: 0; visibility: hidden', 'left: 0; opacity: 0', 'left: 0; clip-path: inset(0 100% 0 0)']) assert.deepEqual((await against(menu(closed), menu(closed))).problems, [], closed)
    assert.deepEqual(kinds((await against(menu('left: 0'), menu('left: 0'))).problems), ['not measured'])
  })
  it('follows a pinned bar down the page when its letters were swapped', async () => {
    const bar = (family, position) => page(CSS, `<div style="position:${position};top:0;padding:10px;background:#fff;font-family:${family}">Menu, always here</div>${BODY}`)
    for (const position of ['fixed', 'sticky']) {
      const r = await against(bar("'Liberation Serif', serif", position), bar("'Liberation Sans', sans-serif", position))
      assert.ok(!kinds(r.problems).includes('pixels'), position)
    }
  })
  it('allows 2 px in the page height, also where it needs one screen more', async () => {
    const tall = (h) => page('* { margin: 0 } body { background: #efefef }', `<div style="height:${h}px;background:#fff;width:300px">Tall</div>`)
    assert.deepEqual((await against(tall(700), tall(702))).problems, [])
  })
  it('measures a phone page that has no viewport tag', async () => {
    const [r] = await compare(base, base, { screens: [{ name: 'phone', width: 390, height: 844, mobile: true }] })
    assert.deepEqual(r.problems, [])
    assert.ok(r.pixelShare > 80)
  })
  it('sees both pages at the same instant, also when only one has cookies to refuse', async () => {
    const changing = `<h1 id="s">State 0</h1><script>setInterval(() => { document.getElementById('s').textContent = 'State ' + Math.floor((performance.now() - performance.getEntriesByType('navigation')[0].loadEventStart) / 900) }, 20)</script><div style="height:900px"></div>`
    const banner = '<div id="c" style="position:fixed;bottom:0">We use cookies to measure how people visit. <button onclick="this.parentNode.remove()">Reject</button></div>'
    const css = '* { margin: 0 } h1 { font: 32px/38px monospace }'
    const server = createServer((_, res) => { res.setHeader('content-type', 'text/html'); res.end(readFileSync(fileURLToPath(page(css, changing + banner)))) }).listen(0).unref()
    const r = await against(page(css, changing), `http://127.0.0.1:${server.address().port}/`)
    server.close()
    assert.deepEqual(r.problems, [])
    assert.ok(kinds(r.listed).includes('cookie banner'))
  })
  it('takes thin letters a fraction of a pixel aside for the same, but not a faint line or dot beside them', async () => {
    const words = (x, more = '') => page('* { margin: 0 } p { position: absolute; top: 40px; font: 14px/17px sans-serif; white-space: nowrap } i { position: absolute }', `<p style="left:${x}px">Partners, minimum illumination, Technology</p>${more}<div style="height:900px"></div>`)
    for (const x of [40.02, 40.3, 40.5]) assert.deepEqual((await against(words(x), words(40))).problems, [], `aside by ${x - 40}`)
    const line = (css) => `<style>p::before { position: absolute; ${css} }</style>`
    // a sign the CSS writes is read as words, and one cut out of a box is seen by its pixels only
    for (const css of ['content: "\\2014\\2014\\2014\\2014"; left: 0; top: -14px; color: #0002', 'content: "."; left: 60px; top: -30px; font-size: 40px; color: #0003']) assert.equal((await against(words(40, line(css)), words(40))).identical, false, css)
    const cut = (shape, colour) => line(`content: ""; left: 0; top: -20px; width: 60px; height: 16px; background: ${colour}; clip-path: polygon(${shape})`)
    for (const [shape, colour] of [['0 45%, 100% 45%, 100% 55%, 0 55%', '#0002'], ['40% 40%, 47% 40%, 47% 65%, 40% 65%', '#0003']]) assert.deepEqual([...new Set(kinds((await against(words(40, cut(shape, colour)), words(40, cut('0 0, 0 0, 0 0', colour)))).problems))], ['pixels'], shape)
  })
  it('measures what the CSS draws with no element, and takes a real one in its place for the same', async () => {
    const css = 'li { position: relative; margin: 60px 0 0 100px; list-style: none } .a::before, i { content: ""; position: absolute; left: -30px; top: 4px; width: 14px; height: 14px; border: solid #c00; border-width: 0 3px 3px 0; transform: rotate(-45deg) }'
    const list = (cls, inside = '') => `<ul><li class="${cls}">${inside}One line</li></ul><div style="height:900px"></div>`
    const drawn = page(css, list('a')), real = page(css, list('b', '<i></i>'))
    const same = await against(real, drawn)
    assert.deepEqual([same.identical, same.problems], [true, []])
    const moved = await against(page(swap(css, 'left: -30px', 'left: -34px'), list('a')), drawn)
    assert.deepEqual(kinds(moved.problems), ['position'])
    assert.ok(kinds((await against(page(css, list('b')), drawn)).problems).includes('missing'))
  })
  it('reads a sign that the CSS writes, and takes the same one in the text for the same', async () => {
    const css = '* { margin: 0 } ul { padding: 80px } li { display: inline-block; font: 18px/24px Arial, sans-serif }'
    const row = (sign = '') => `<ul><li>Social</li> <li>${sign}Mobile</li> <li>${sign}About</li></ul><div style="height:900px"></div>`
    const dots = (sign, more = '') => page(`${css} li + li::before { content: "${sign}"; margin-right: 11px; color: #333; ${more} }`, row())
    const [same, other, colour, real] = await Promise.all([
      against(dots('\u2022'), dots('\u2022')), against(dots('\u00b7', 'margin: 0 12px 0 1px'), dots('\u2022')), against(dots('\u2022', 'color: #343434'), dots('\u2022')),
      against(page(`${css} i { font-style: normal; margin-right: 11px; color: #333 }`, row('<i>\u2022</i>')), dots('\u2022')),
    ])
    assert.deepEqual([same.identical, same.problems], [true, []])
    assert.ok(kinds(other.problems).includes('words'), JSON.stringify(other.problems))
    assert.deepEqual(kinds(colour.problems), ['text colour'])
    assert.deepEqual(real.problems, [])
    const quote = (body, more = '') => page(`p { margin: 80px; font: 18px/24px Arial, sans-serif } ${more}`, `<p>${body}</p><div style="height:900px"></div>`)
    const marks = 'q::before { content: open-quote } q::after { content: close-quote }'
    assert.deepEqual((await against(quote('\u201cSimply put\u201d'), quote('<q>Simply put</q>', marks))).problems, [])
    assert.deepEqual((await against(quote('Simply put'), quote('<q>Simply put</q>', `${marks} q { quotes: none }`))).problems, [])
    // a counter after a word is still a counter, and what an attribute holds is what it says
    const step = (value) => quote('<b>Mix</b>', `b { counter-increment: n } b::before { content: "Step " ${value} " " }`)
    assert.ok(kinds((await against(step(''), step('counter(n)'))).problems).includes('words'))
    const said = (name) => quote(`<b data-a="${name}">Mix</b>`, 'b::before { content: attr(data-a) " " }')
    assert.ok(kinds((await against(said('Hot'), said('Tea'))).problems).includes('words'))
    assert.deepEqual((await against(quote('<b>Tea Mix</b>'), said('Tea'))).problems, [])
    // a box drawn with a space in it is a box, and words kept for screen readers are not shown
    const bar = (colour) => quote('<b>Mix</b>', `b::before { content: " "; display: block; width: 100px; height: 40px; background: ${colour} }`)
    assert.ok(kinds((await against(bar('#c00'), bar('#111'))).problems).includes('fill'))
    assert.deepEqual((await against(quote('<b>Mix</b>'), quote('<b>Mix</b>', 'b::before { content: "New"; position: absolute; clip-path: inset(50%) }'))).problems, [])
  })
  it('takes a sign from a font of signs for a drawing', async () => {
    const css = '* { margin: 0 } a { display: block; position: relative; margin: 80px; padding-left: 40px } a::before { position: absolute; left: 0; top: 0; width: 20px; height: 20px; font: 20px/20px Arial, sans-serif;'
    const glyph = page(`${css} content: "\\f105" }`, '<a>Next</a><div style="height:900px"></div>')
    const shape = page(`${css} content: ""; background: #111; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 9'%3E%3Cpath d='M2 1l4 4-4 4z'/%3E%3C/svg%3E") }`, '<a>Next</a><div style="height:900px"></div>')
    const r = await against(shape, glyph)
    assert.deepEqual(r.problems, [])
    assert.ok(kinds(r.listed).some((k) => /^picture/.test(k)), JSON.stringify(r.listed))
  })
  it('sees an underline that a link draws under the words inside it', async () => {
    const css = 'a { text-decoration: underline; color: #111 } .none { text-decoration: none } p { margin: 80px }'
    const whole = page(css, '<p><a>One link</a></p><div style="height:900px"></div>')
    assert.deepEqual((await against(page(css, '<p><a><span>One link</span></a></p><div style="height:900px"></div>'), whole)).problems, [])
    // the line of a link does not go into a sign that is a block of its own
    const arrow = (body, more = '') => page(`${css} ${more}`, `<p><a>${body}</a></p><div style="height:900px"></div>`)
    assert.deepEqual((await against(arrow('One link<b style="display:inline-block;font-weight:400">\u2192</b>'), arrow('One link', 'a::after { content: "\u2192"; display: inline-block }'))).problems, [])
    assert.ok(kinds((await against(page(css, '<p><a class="none"><span>One link</span></a></p><div style="height:900px"></div>'), whole)).problems).includes('underline'))
  })
  it('takes a colour seen through the shape of a picture for a picture', async () => {
    const css = '* { margin: 0 } a { display: block; position: relative; width: 125px; margin: 80px; padding-top: 112px } a::before, img { content: ""; position: absolute; left: 0; top: 0; width: 125px; height: 102px }'
    const shape = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Ccircle cx='.5' cy='.5' r='.4'/%3E%3C/svg%3E")`
    const crest = page(`${css} .m::before { background: #111; mask: ${shape} center / contain no-repeat }`, '<a class="m">Rights</a><div style="height:900px"></div>')
    const flat = page(swap(css, 'a::before, img', 'img'), `<a><img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1' preserveAspectRatio='none'%3E%3Crect width='1' height='1' fill='gray'/%3E%3C/svg%3E">Rights</a><div style="height:900px"></div>`)
    const r = await against(flat, crest)
    assert.deepEqual(r.problems, [])
    assert.ok(kinds(r.listed).includes('picture looks different, or what is over it'))
  })
  it('sees no label that is there for screen readers only', async () => {
    const label = (css) => `<p>One line</p><span style="position:absolute;${css}">Said, not shown</span><div style="height:900px"></div>`
    for (const css of ['width:1px;height:1px;overflow:hidden;clip-path:inset(50%)', 'clip:rect(0,0,0,0)', 'width:1px;height:1px;overflow:hidden;white-space:nowrap']) assert.deepEqual((await against(page(CSS, label(css)), page(CSS, '<p>One line</p><div style="height:900px"></div>'))).problems, [], css)
  })
  describe('never approves in silence', { concurrency: 2 }, () => {
    const photo = (c, css) => `<img alt="" style="position:absolute;${css}" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1' preserveAspectRatio='none'%3E%3Crect width='1' height='1' fill='${c}'/%3E%3C/svg%3E">`
    const cutout = { X: 'polygon(0 0, 100% 0, 0 100%)', O: 'polygon(100% 0, 100% 100%, 0 100%)' } // two signs that measure the same
    const tall = '<div style="height:900px"></div>', bare = '* { margin: 0 } body { font: 18px/24px Arial, sans-serif } '
    it('a sign beside a picture that looks different', async () => {
      const css = (sign) => `${bare} b { position: absolute; left: 303px; top: 180px; width: 14px; height: 14px; background: #111; clip-path: ${cutout[sign]} }`
      const r = await against(page(css('X'), `${photo('silver', 'left:100px;top:100px;width:200px;height:200px')}<b></b>${tall}`), page(css('O'), `${photo('navy', 'left:100px;top:100px;width:200px;height:200px')}<b></b>${tall}`))
      assert.ok(kinds(r.problems).includes('pixels'))
      assert.ok(kinds(r.listed).includes('picture looks different, or what is over it'))
    })
    it('a sign beside a picture that lies on a glass, not under it', async () => {
      const css = (sign) => `${bare} nav { position: absolute; top: 20px; left: 0; width: 900px; height: 60px; backdrop-filter: blur(20px) } b { position: absolute; left: 76px; top: 18px; width: 14px; height: 14px; background: #111; clip-path: ${cutout[sign]} }`
      const r = await against(page(css('X'), `<nav>${photo('silver', 'left:20px;top:10px;width:40px;height:40px')}<b></b></nav>${tall}`), page(css('O'), `<nav>${photo('navy', 'left:20px;top:10px;width:40px;height:40px')}<b></b></nav>${tall}`))
      assert.ok(kinds(r.problems).includes('pixels'))
    })
    it('several numbers that count up side by side on one page only', async () => {
      const numbers = (counts) => page(bare, `${[100, 400, 700].map((x) => `<p style="position:absolute;top:40px;left:${x}px">${x + 11}</p>`).join('')}${tall}${counts ? `<script>const all = [...document.querySelectorAll('p')].map((p) => [p, +p.textContent]); const t = setInterval(() => { const s = performance.now() - performance.getEntriesByType('navigation')[0].loadEventEnd; all.forEach(([p, n]) => p.textContent = s > 4900 ? n : n - 1 - Math.round(s) % 9); if (s > 4900) clearInterval(t) }, 40)</script>` : ''}`)
      const r = await against(numbers(false), numbers(true))
      assert.deepEqual(r.problems, [])
      assert.equal(r.listed.filter((d) => d.what === 'changes by itself').length, 3, JSON.stringify(r.listed))
    })
    it('letters that did not load, though the computer has some of the same name', async () => {
      const r = await against(page(`@font-face { font-family: Arial; src: url("missing.woff2") } ${CSS}`))
      assert.ok(kinds(r.problems).includes('letters did not load'))
    })
    it('nothing, when the letters come from a site that keeps them for itself', async (t) => {
      const font = ['/usr/share/fonts', '/System/Library/Fonts', 'C:/Windows/Fonts'].filter(existsSync).flatMap((d) => readdirSync(d, { recursive: true }).map((f) => join(d, String(f)))).find((f) => /\.ttf$/i.test(f))
      if (!font) return t.skip('no font file to serve')
      const server = createServer((req, res) => res.writeHead(200, { 'content-type': 'font/ttf' }).end(readFileSync(font))).listen(0, '127.0.0.1').unref()
      await new Promise((ok) => server.once('listening', ok))
      const mine = page(`@font-face { font-family: Theirs; src: url("http://127.0.0.1:${server.address().port}/a.ttf") } ${bare} p { font-family: Theirs }`, `<p>One line</p>${tall}`)
      const r = await against(mine, mine)
      server.close()
      assert.deepEqual([r.problems, r.listed], [[], []])
    })
    it('words put into a slot', async () => {
      const slot = (words) => page(CSS, `<x-menu>${words}</x-menu>${tall}<script>document.querySelector('x-menu').attachShadow({ mode: 'open' }).innerHTML = '<button><slot></slot></button>'</script>`)
      assert.ok(kinds((await against(slot('Shut'), slot('Open'))).problems).includes('words'))
      assert.deepEqual((await against(page(CSS, `<button>Open</button>${tall}`), slot('Open'))).problems, [])
    })
    it('words written inside a drawing', async () => {
      const menu = (word) => page(CSS, `<svg width="400" height="80" viewBox="0 0 200 40" style="margin:20px"><rect width="200" height="40" fill="#ddd"/><g><text x="10" y="25" font-size="12">${word}</text></g></svg>${tall}`)
      const r = await against(menu('Shut'), menu('Open'))
      assert.ok(kinds(r.problems).includes('words'), JSON.stringify(r.problems))
      const m = r.marks?.reference ?? r.pages.reference.marks
      assert.equal(m.find((x) => x.name === 'Open').runs[0].style.size, 24)
    })
    it('a header that shows on opening and hides for good on the way down', async () => {
      const head = (html) => page(`${CSS} header { position: fixed; top: 0; left: 0; width: 100%; height: 60px; background: #111; color: #fff } .gone { display: none }`, `${html}<h1 style="margin-top:100px">One line</h1><div style="height:2400px"></div><script>addEventListener('scroll', () => scrollY > 50 && document.querySelector('header')?.classList.add('gone'))</script>`)
      assert.ok(kinds((await against(head(''), head('<header>Shop and cart</header>'))).problems).includes('missing'))
    })
    it('words drawn by their outline, and words on a line of no height', async () => {
      const css = `${bare} h1 { color: transparent; -webkit-text-stroke: 1px #000 } p { line-height: 0; margin: 40px }`
      const r = await against(page(css, `<h1>Shut</h1><p>Low</p>${tall}`), page(css, `<h1>Open</h1><p>Flat</p>${tall}`))
      assert.equal(r.problems.filter((d) => d.what === 'words').length, 2, JSON.stringify(r.problems))
    })
  })
  it('says which words went with a logo made of letters, when a picture stands for it', async () => {
    const tall = '<div style="height:900px"></div>', at = 'width="200" height="60" style="position:absolute;top:60px;left:60px"'
    const logo = (inside) => page('body { margin: 0 }', `<svg ${at} viewBox="0 0 200 60"><rect width="200" height="60" fill="#ddd"/>${inside}</svg>${tall}`)
    const r = await against(page('body { margin: 0 }', `<img alt="" ${at} src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='60'%3E%3Crect width='200' height='60' fill='%23ddd'/%3E%3C/svg%3E">${tall}`), logo('<text x="20" y="35">Acme</text>'))
    assert.deepEqual(r.problems, [])
    assert.ok(r.listed.some((d) => d.what === 'words in a replaced picture' && d.reference === 'Acme'), JSON.stringify(r.listed))
    // drawn again without them, nothing says it is a stand-in
    assert.ok(kinds((await against(logo(''), logo('<text x="20" y="35">Acme</text>'))).problems).includes('missing'))
  })
  it('sees a line move that the CSS draws', async () => {
    const line = (js) => page('body { margin: 0 } p { position: absolute; top: 60px; left: 60px; width: 240px; height: 4px; margin: 0; background: #ddd } p::after { content: ""; position: absolute; left: 0; top: 0; height: 4px; width: var(--w, 90px); background: #a00 }', `<p></p>${js}`)
    const r = await against(line(''), line('<script>const p = document.querySelector("p"); setInterval(() => p.style.setProperty("--w", 40 + performance.now() / 20 + "px"), 30)</script>'))
    assert.deepEqual(r.problems, [])
    assert.ok(kinds(r.listed).includes('moves by itself'), JSON.stringify(r.listed))
  })
  it('measures a corner as large as it is shown', async () => {
    const box = (css) => page('body { margin: 0 } p { position: absolute; top: 60px; left: 60px; margin: 0; background: #a00; transform-origin: 0 0 }', `<p style="${css}"></p>`)
    assert.deepEqual((await against(box('width:80px;height:80px;border-radius:10px'), box('width:160px;height:160px;border-radius:20px;transform:scale(.5)'))).problems, [])
  })
  it('reads a sentence the same however its spaces are split', async () => {
    const say = (html) => page(CSS, `<p>${html}</p><div style="height:900px"></div>`)
    assert.deepEqual((await against(say('See <a>this page</a>.'), say('See<!-- --> <a>this page</a>.'))).problems, [])
  })
  it('puts on the list what the reference itself shows at another moment, and nothing else', async () => {
    // two parts that turn by themselves, never both as in the copy
    const both = (a, b) => `<p style="position:absolute;top:40px;left:40px">${a}</p><p style="position:absolute;top:400px;left:40px">${b}</p>`
    let n = 0
    const server = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(req.url === '/' ? readFileSync(fileURLToPath(page('body { margin: 0 }', n++ % 2 ? both('Two', 'Blue') : both('One', 'Red')))) : '') }).listen(0).unref()
    const turning = `http://127.0.0.1:${server.address().port}/`
    const often = async (copy) => (await compare(turning, page('body { margin: 0 }', copy), { screens }))[0]
    const r = await often(both('One', 'Blue'))
    assert.deepEqual(r.problems, [])
    assert.ok(r.listed.some((d) => d.what === 'as in the reference at another moment'), JSON.stringify(r.listed))
    assert.ok((await often(both('One', 'Green'))).problems.length)
  })
  it('still compares what lies on a ground whose colour changes from visit to visit', async () => {
    const all = (colour, word, offset = 4) => `<p style="height:60px;margin:0">${word}</p><div style="background:${colour};height:640px;position:relative"><div style="position:absolute;top:200px;left:100px;width:300px;height:20px;outline:2px solid #111;outline-offset:${offset}px"></div></div>`
    const drawn = async (offset) => {
      let n = 0
      const server = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(req.url === '/' ? readFileSync(fileURLToPath(page('body { margin: 0 }', n++ % 2 ? all('#fdf2f2', 'One') : all('#fff8f0', 'Two')))) : '') }).listen(0).unref()
      return (await compare(`http://127.0.0.1:${server.address().port}/`, page('body { margin: 0 }', all('#fff8f0', 'One', offset)), { screens }))[0]
    }
    const [same, other] = await Promise.all([drawn(4), drawn(9)])
    assert.deepEqual(same.problems, [])
    assert.ok(same.listed.some((d) => d.what === 'as in the reference at another moment'))
    assert.ok(same.pixelShare > 90, `${same.pixelShare}% compared`)
    assert.deepEqual(kinds(other.problems), ['pixels'])
  })
  it('compares that ground in its own place when the visits hold different pieces', async () => {
    const all = (colour, word, extra, offset = 4) => `<p style="height:60px;margin:0">${word}</p>${extra ? '<i style="position:absolute;top:10px;left:900px;width:30px;height:30px;background:#ccc"></i>' : ''}<div style="background:${colour};height:400px;margin-top:0;position:relative"><div style="position:absolute;top:200px;left:100px;width:300px;height:20px;outline:2px solid #111;outline-offset:${offset}px"></div></div><div style="height:180px"></div>`
    let n = 0
    const server = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(req.url === '/' ? readFileSync(fileURLToPath(page('body { margin: 0 }', n++ % 2 ? all('#fdf2f2', 'One') : all('#fff8f0', 'Two', true)))) : '') }).listen(0).unref()
    const [r] = await compare(`http://127.0.0.1:${server.address().port}/`, page('body { margin: 0 }', all('#fff8f0', 'One', false, 9)), { screens })
    assert.deepEqual(kinds(r.problems), ['pixels'], JSON.stringify([r.problems, r.listed, r.pixelShare]))
    assert.ok(r.pixelShare <= 100)
  })
  it('shows the pixels that differ, not the visit that stopped before looking at them', async () => {
    const all = (word, offset, more = '') => `<p style="height:60px;margin:0">${word}</p>${[100, 400, 700].map((x) => `<div style="position:absolute;top:200px;left:${x}px;width:100px;height:20px;outline:2px solid #111;outline-offset:${offset}px"></div>`).join('')}<div style="height:900px"></div>${more}`
    let n = 0
    const server = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(req.url === '/' ? readFileSync(fileURLToPath(page('body { margin: 0 }', all('One', 4, n++ ? '' : '<div style="height:30px"></div>')))) : '') }).listen(0).unref()
    const [r] = await compare(`http://127.0.0.1:${server.address().port}/`, page('body { margin: 0 }', all('One', 9)), { screens })
    assert.deepEqual([...new Set(kinds(r.problems))], ['pixels'], JSON.stringify(r.problems))
    assert.ok(r.problems.length > 1)
  })
  it('does not take a missing block for a matter of moment because something else turns', async () => {
    const all = (card, late) => `<p style="position:absolute;top:50px;left:40px;margin:0">Hello</p>${card ? '<div style="position:absolute;top:200px;left:40px;width:200px;height:90px;background:#a00"></div>' : ''}${late ? '<p style="position:absolute;top:500px;left:40px;margin:0">Late</p>' : ''}`
    let n = 0
    const server = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(req.url === '/' ? readFileSync(fileURLToPath(page('body { margin: 0 }', all(true, n++ % 2 === 0)))) : '') }).listen(0).unref()
    const r = (await compare(`http://127.0.0.1:${server.address().port}/`, page('body { margin: 0 }', all(false, true)), { screens }))[0]
    const card = r.problems.find((d) => d.what === 'missing')
    assert.ok(card, JSON.stringify([r.problems, r.listed]))
    assert.deepEqual([card.at[0].x, card.at[0].y], [40, 200])
  })
  it('puts what turns in a pinned bar on the list, on every screen', async () => {
    const tall = '<div style="height:900px"></div>'
    const all = (word) => `<div style="position:fixed;top:0;left:0;width:100%;height:60px;background:#ddd"><b style="position:absolute;left:40px;top:20px;font:20px monospace">${word}</b></div><p style="margin:100px 40px">Hello</p><i style="position:absolute;top:300px;left:40px;font:20px monospace">${word === 'One' ? 'Red' : 'Tan'}</i>${tall}${tall}`
    let n = 0
    const server = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(req.url === '/' ? readFileSync(fileURLToPath(page('body { margin: 0 }', all(n++ % 2 ? 'Two' : 'One')))) : '') }).listen(0).unref()
    const mixed = all('One').replace('Red', 'Tan')
    assert.deepEqual((await compare(`http://127.0.0.1:${server.address().port}/`, page('body { margin: 0 }', mixed), { screens }))[0].problems, [])
  })
  it('takes a block put in the place of another between two screens for the same one', async () => {
    const card = (js) => page('body { margin: 0 } div { height: 3000px } b { position: absolute; top: 300px; left: 40px; width: 300px; height: 700px; background: #a00 }', `<div></div><b></b>${js}`)
    const r = await against(card(''), card('<script>addEventListener("scroll", () => { const b = document.querySelector("b"); b.replaceWith(b.cloneNode()) }, { once: true })</script>'))
    assert.deepEqual(r.problems, [])
    assert.ok(kinds(r.listed).includes('changes by itself'), JSON.stringify(r.listed))
  })
  it('still compares what was put in the place of another between two screens', async () => {
    const turn = (word) => page('body { margin: 0; font: 20px monospace } div { height: 3000px } p { position: absolute; top: 540px; left: 40px; margin: 0; line-height: 24px }', `<div></div><p>more<br>One</p><script>addEventListener("scroll", () => { const p = document.querySelector("p"), q = p.cloneNode(true); q.lastChild.data = "${word}"; p.replaceWith(q) }, { once: true })</script>`)
    assert.deepEqual((await against(turn('Two'), turn('Two'))).problems, [])
    const r = await against(turn('Two'), turn('Tvo'))
    assert.ok(r.problems.length || kinds(r.listed).includes('changes by itself'), JSON.stringify(r.listed))
    assert.ok(kinds(r.problems).includes('words'), JSON.stringify(r.problems))
  })
  it('says that a page is wider than the phone, though the phone zooms out to show it all', async () => {
    const phone = [{ name: 'phone', width: 390, height: 844, mobile: true }], wide = (w) => page('body { margin: 0 }', `<meta name="viewport" content="width=device-width"><p style="width:${w}px">Hello</p>`)
    const r = (await compare(wide(390), wide(420), { screens: phone }))[0]
    assert.ok(kinds(r.problems).includes('page width'), JSON.stringify(r.problems))
  })
  it('keeps the reference as first seen, for a site that changes meanwhile', async () => {
    const live = page(CSS, swap(BODY, 'Open', 'Monday')), copy = page(CSS, swap(BODY, 'Open', 'Monday')), keep = join(dir, 'kept')
    const once = async () => (await compare(live, copy, { screens, tries: 1, keep }))[0]
    assert.equal((await once()).identical, true)
    writeFileSync(fileURLToPath(live), readFileSync(fileURLToPath(live), 'utf8').replace('Monday', 'Tuesday'))
    const later = await once()
    assert.deepEqual([later.identical, later.problems], [true, []])
    await assert.rejects(compare(base, copy, { screens, tries: 1, keep }), /keeps/)
  })
  it('is not held up by a first visit that caught something rare', async () => {
    const survey = Array.from({ length: 45 }, (_, i) => `<p>Question ${i}</p>`).join(''), keep = join(dir, 'rare')
    let n = 0
    const server = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(req.url === '/' ? readFileSync(fileURLToPath(page(CSS, (n++ ? '' : survey) + BODY))) : '') }).listen(0).unref()
    const again = async () => (await compare(`http://127.0.0.1:${server.address().port}/`, base, { screens, keep }))[0]
    assert.deepEqual((await again()).problems, [])
    assert.deepEqual((await again()).problems, [])
  })
  it('looks at both pages at the same instants, also after one of them needed more looks', async () => {
    const clock = (restless) => page('* { margin: 0 } p { position: absolute }', `<p id="a" style="top:20px">Still</p><p id="b" style="top:1000px">0</p><div style="height:2400px"></div><script>const t = () => performance.now() - performance.getEntriesByType('navigation')[0].loadEventEnd; setInterval(() => document.getElementById('b').textContent = Math.floor((t() + 200) / 1200), 20)${restless ? "; setInterval(() => document.getElementById('a').style.color = `rgb(${Math.round(t() / 30) % 200}, 0, 0)`, 30)" : ''}</script>`)
    const number = (p) => p.marks.find((m) => m.type === 'text' && /^\d+$/.test(m.name)).name
    const first = await capture(clock(true), screens[0])
    const [without, with_] = await Promise.all([capture(clock(false), screens[0]), capture(clock(false), screens[0], { turns: first.turns })])
    assert.notEqual(number(without), number(first))
    assert.equal(number(with_), number(first))
  })
  it('blames a picture for what a glass over its edge shows of it', async () => {
    const glass = (src) => page('* { margin: 0 } img, i { position: absolute; top: 0; left: 0; width: 300px; height: 300px } i { left: 200px; top: 100px; backdrop-filter: blur(20px); background: rgb(255 255 255 / .4) }', `<img src="${src}"><i></i><div style="height:900px"></div>`)
    const flat = (c) => `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1' fill='${c}'/%3E%3C/svg%3E`
    const r = await against(glass(flat('navy')), glass(flat('silver')))
    assert.deepEqual(r.problems, [])
    assert.ok(kinds(r.listed).includes('picture looks different, or what is over it'))
  })
  it('says what changed on its way in on one page only', async () => {
    const counts = (js) => page('* { margin: 0 } h1 { font: 32px/38px monospace }', `<h1 id="n">1000</h1><script>${js}</script>`)
    const up = 'const n = document.getElementById("n"), t = setInterval(() => { const left = Math.ceil((3000 - performance.now()) / 160); n.textContent = 1000 - Math.max(0, left); if (left <= 0) clearInterval(t) }, 40)'
    const r = await against(counts(''), counts(up))
    assert.deepEqual(r.problems, [])
    assert.ok(r.listed.some((d) => d.what === 'changes by itself' && /words/.test(d.reference)), JSON.stringify(r.listed))
  })
  it('refuses a page wider than its reference', async () => {
    const wide = (w) => page(CSS, BODY + `<div style="position:absolute;top:0;left:0;height:1px;width:${w}px"></div>`)
    assert.ok(kinds((await against(wide(1400), wide(1000))).problems).includes('page width'))
  })
  it('stops when a page does not open, answers an error or is empty', async () => {
    const server = createServer((_, res) => { res.statusCode = 503; res.end('<h1>Down</h1>') }).listen(0).unref()
    await assert.rejects(against('http://127.0.0.1:9/'), /Could not open/)
    await assert.rejects(against(`http://127.0.0.1:${server.address().port}/`), /answered 503/)
    await assert.rejects(against(page('', '')), /nothing to measure/i)
    await assert.rejects(against(base, page('', '')), /nothing to measure/i)
    server.close()
  })
  it('answers a script: 1 refused, 2 not measured, and never hangs on a dead browser', async () => {
    const run = (args, env = {}) => new Promise((ok) => execFile(process.execPath, [fileURLToPath(new URL('../../skills/site-lookalike/compare.mjs', import.meta.url)), ...args], { env: { ...process.env, ...env }, timeout: 60_000 }, (e, out, err) => ok({ code: e?.code ?? 0, text: out + err })))
    const [refused, absent, dead, nowhere] = await Promise.all([run([base, page(swap(CSS, '#887c71', '#887c81')), join(dir, 'out')]), run([base, join(dir, 'none.html'), dir]), run([base, base, dir], { CHROME_PATH: '/bin/false' }), run([base, base, dir, '--keep'])])
    assert.equal(refused.code, 1)
    assert.match(readFileSync(join(dir, 'out', 'report.md'), 'utf8'), /^# Not identical/)
    assert.deepEqual([absent.code, dead.code, nowhere.code], [2, 2, 2])
    assert.match(dead.text, /browser stopped/)
  })
  it('knows a file beside the page from a page that only speaks of one', () => {
    for (const v of [
      '<p>Write <code>background: url(hero.svg)</code> or src=hero.png here</p>',
      `<img src="data:image/svg+xml,%3Csvg fill='url(%23g)'/%3E" alt="see src=hero.png">`,
      `<img src='data:image/svg+xml,<svg><rect fill="url(#g)"/></svg>'>`,
      `<style>.a { background: url("data:image/svg+xml,<svg xmlns=\\"x\\"><rect fill='url(#a)'/></svg>") } /* url(old.png) */ .b { mask: url(#m) }</style>`,
      `<!-- <img src="old.png"> --><script>el.innerHTML = '<img src="x.png">'; const src = a.src</script><img src="https://a.example/b.png"><img src="//a.example/b.png">`,
      '<img srcset="data:image/png;base64,AAAA 1x"><img src=""><a href="other.html">x</a>',
      '<style>.b::before { content: "<img src=no.png>" } /* <img src="old.png"> */</style><svg><use href="#a"/></svg><link rel="stylesheet" href="beside.css"><link rel="icon" href="/icon.png">',
    ]) assert.deepEqual(filesOf(v), [], v)
    for (const [v, want] of [
      ['<IMG SRC=photo.png>', ['photo.png']],
      ['<video poster="p.jpg"><source src="v.mp4"></video>', ['p.jpg', 'v.mp4']],
      [`<style>a>b { background: url( 'h one.svg' ) } @import "o.css"; @font-face { src: url(f.woff2) }</style>`, ['h one.svg', 'o.css', 'f.woff2']],
      ['<img srcset="s.png 1x, https://a.example/l.png 2x, m.png 3x">', ['s.png', 'm.png']],
      ['<img src="/abs/x.png"><img src="file:///x.png">', ['/abs/x.png', 'file:///x.png']],
      ['<img srcset="https://a.example/s.png 1x,local.png 2x, last.png">', ['local.png', 'last.png']],
      ['<img srcset="data:image/png;base64,AAAA 1x, local.png 2x">', ['local.png']],
      ['<svg><image href="p.png"/><image xlink:href="q.png"/><use href="icons.svg#a"/></svg><object data="d.svg"></object>', ['p.png', 'q.png', 'icons.svg#a', 'd.svg']],
      ['<link rel="stylesheet" href="/abs.css"><link href="file:///x.css" rel=stylesheet>', ['/abs.css', 'file:///x.css']],
    ]) assert.deepEqual(filesOf(v), want, v)
    assert.deepEqual(filesOf('.a { background: url(in.svg) } .b::before { content: "<img src=no.png>" }', true), ['in.svg'])
  })
  it('approves only what it compared, whole, and says when it could not keep it', async () => {
    const run = (args) => new Promise((ok) => execFile(process.execPath, [fileURLToPath(new URL('../../skills/site-lookalike/compare.mjs', import.meta.url)), ...args], { timeout: 60_000 }, (e, out, err) => ok({ code: e?.code ?? 0, text: out + err })))
    const html = readFileSync(fileURLToPath(base), 'utf8'), at = (name) => join(dir, name, 'approved', 'page.html')
    // a page that takes files from beside it would lose them
    writeFileSync(join(dir, 'parts.css'), '.late { background: url(in-the-sheet.svg) }')
    const parts = page(`${CSS} @import "other.css"; .card { background: url("hero one.svg") } .line { mask: url(#m) }`, `${BODY}<img src="photo.png" srcset="small.png 1x, https://a.example/large.png 2x"><p style="background: url(&quot;inline.svg&quot;)">a</p><script src="slides.js"></script><script>const src = place.src, u = 'url(' + src + ')'</script><img src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>"><link rel="stylesheet" href="parts.css">`)
    const lost = await run([base, parts, join(dir, 'lost')])
    assert.equal(lost.code, 2)
    assert.deepEqual(lost.text.match(/[\w -]+\.(svg|png|js|css)/g).map((v) => v.trim()).sort(), ['hero one.svg', 'in-the-sheet.svg', 'inline.svg', 'other.css', 'photo.png', 'slides.js', 'small.png'])
    // a page that is written to while it is looked at
    const busy = fileURLToPath(page()), writing = setInterval(() => writeFileSync(busy, `${html}<!-- ${++n} -->`), 100)
    const changed = await run([base, busy, join(dir, 'changed')])
    clearInterval(writing)
    assert.deepEqual([changed.code, existsSync(at('changed'))], [2, false], changed.text)
    assert.match(changed.text, /changed while/)
    // a file by its address is still a file, a page on a server is not
    const server = createServer((_, res) => { res.setHeader('content-type', 'text/html'); res.end(html) }).listen(0).unref()
    const [file, served] = await Promise.all([run([base, base, join(dir, 'file')]), run([base, `http://127.0.0.1:${server.address().port}/`, join(dir, 'served')])])
    server.close()
    assert.deepEqual([file.code, readFileSync(at('file'), 'utf8')], [0, html])
    assert.deepEqual([served.code, existsSync(at('served'))], [0, false], served.text)
    assert.match(served.text, /not kept/)
    assert.doesNotMatch(file.text, /not kept/)
  })
  it('writes the verdict, the list and what was never looked at', async () => {
    const md = write([await against(base)], 'a', 'b')
    assert.match(md, /^# No difference outside the list/)
    assert.match(md, /video 400×200/)
    assert.match(md, /Never looked at: hover/)
  })
})
