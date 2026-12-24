// Looks at versions of a page, and says why one may not be shown to a person
import { readFileSync } from 'node:fs'
import { evaluate, go, sleep, viewport, withPage } from './browser.mjs'

export const COMPUTER = { name: 'computer', width: 1440, height: 900, dpr: 1 }, PHONE = { name: 'phone', width: 390, height: 844, mobile: true, dpr: 2 }
const LOOK = readFileSync(new URL('look.mjs', import.meta.url), 'utf8').replace(/^export /gm, '')
const inPage = (send, code) => evaluate(send, `(() => { ${LOOK}\n return ${code} })()`)
export const line = (f) => `- ${f.what}: “${f.words}”${f.detail ? `, ${f.detail}` : ''}  (${f.path || 'page'})`

// What moves is brought to its end, and what moves for ever to its start: two looks at one page see the same
const SETTLE = `(async () => { for (let i = 0; i < 3; i++) { for (const a of document.getAnimations()) if (a.timeline === document.timeline) try { a.finish() } catch { a.pause(); a.currentTime = 0 } await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))) } })()`
// Down the page once, so what only appears on the way has appeared
const WALK = `(async () => { await document.fonts.ready; for (let y = 0; y < Math.min(document.documentElement.scrollHeight, 30000); y += innerHeight * 0.8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30)))) } scrollTo({ top: 0, behavior: 'instant' }) })()`

// What goes on by itself (a carousel, a clock) stands still, so that two looks see the same moment however busy the
// computer is. What a page does once, soon after it opens, still happens: visit waits for that.
const ONCE = 2500
const HOLD = `(() => { const once = setTimeout, again = setInterval; window.setTimeout = (f, ms, ...a) => (ms >= ${ONCE} ? 0 : once(f, ms, ...a)); window.setInterval = (f, ms, ...a) => (ms >= 1000 ? 0 : again(f, ms, ...a)) })()`

// Opens each address at one size, one after the other in one browser, and says what each looks like.
// spot: the piece to compare around, and to take a picture of (css: by its selector). whole: pictures of all of it.
export async function visit(urls, screen, { spot, css, whole } = {}) {
  return withPage(async (send, listen, errors, missing) => {
    const seen = []
    await send('Network.enable') // tells of the style sheets that do not come
    await send('Page.addScriptToEvaluateOnNewDocument', { source: HOLD })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: screen.dark ? 'dark' : 'light' }] })
    for (const url of urls) {
      const said = errors.length, sheets = new Set(missing)
      await viewport(send, screen.width, screen.height, screen.mobile, screen.dpr)
      const until = await go(send, listen, url), shots = []
      // as they had it: a menu open, the dark look on
      for (const u of screen.uses ?? []) await inPage(send, `(() => { const e = find(document, ${JSON.stringify(u)}); if (e) press(e) })()`), await sleep(400)
      await evaluate(send, WALK)
      await until(ONCE + 200)
      await sleep(1000) // numbers that count up when they come in sight
      await evaluate(send, SETTLE)
      const r = await inPage(send, 'look()')
      const shoot = async () => { await sleep(200); await evaluate(send, SETTLE); shots.push((await send('Page.captureScreenshot', { format: 'png' })).data) }
      // a selector may name a copy that does not show (a menu for phones) before the one that does
      const at = spot || css ? await inPage(send, `(() => {
        const all = ${JSON.stringify(css ?? null)} && [...document.querySelectorAll(${JSON.stringify(css ?? '*')})], e = all ? all.find(visible) ?? all[0] : find(document, ${JSON.stringify(spot ?? {})})
        if (!e) return null
        const list = record(e), kin = new Set(pieces(document).filter((p) => p.e.contains(e) || e.contains(p.e)).map((p) => p.key))
        e.scrollIntoView({ block: 'center', behavior: 'instant' })
        const b = e.getBoundingClientRect()
        return { list, kin: [...kin], key: pieces(document).find((p) => p.e === e)?.key, path: pathOf(e), words: (flat(e.textContent) || e.getAttribute('alt') || e.localName).slice(0, 60), look: lookOf(e), shows: visible(e) && b.width > 0 && b.height > 0, box: { x: Math.round(b.x), y: Math.round(b.y + scrollY), w: Math.round(b.width), h: Math.round(b.height) } }
      })()`) : null
      if (spot) await shoot()
      else if (whole) for (let y = 0; y < Math.min(r.height, 10 * screen.height); y += screen.height) { await evaluate(send, `scrollTo({ top: ${y}, behavior: 'instant' })`); await shoot() }
      const fail = (what, words) => ({ hard: true, what, words, detail: '', key: words, path: '' })
      const broken = [...errors.slice(said).filter((e) => /^(Uncaught|\w*Error)\b/.test(e)).map((e) => fail('a script of the page fails', e)), ...[...missing].filter((u) => !sheets.has(u)).map((u) => fail('a style sheet does not come', u))]
      seen.push({ ...r, found: [...broken, ...r.found], at, shots })
    }
    return seen
  })
}

// ---- the judging ------------------------------------------------------------------------------

// The pieces by name, and which one of that name. The ones at the click are counted apart: one more there (a frame
// put round it) must not make every later one another
function byName(v) {
  const n = new Map()
  return new Map((v.at?.list ?? []).map((p) => { const k = `${p.own ? 'own' : 'far'}|${p.name}`; n.set(k, (n.get(k) ?? 0) + 1); return [`${k}|${n.get(k)}`, p] }))
}
const changes = (a, b) => Object.keys({ ...a.look, ...b.look }).filter((k) => a.look[k] !== b.look[k]).map((prop) => ({ prop, to: b.look[prop], text: `${prop}: ${a.look[prop]} → ${b.look[prop]}` }))
const moved = (a, b) => a.box.some((v, i) => Math.abs(v - b.box[i]) > 2 && !(i === 1 && (a.edge || b.edge)))
const short = (p) => (p.words || p.sort).slice(0, 60)
const only = (some, others) => [...some].filter(([k, p]) => p.words && !others.has(k)).map(([, p]) => p)

// Does anything change at the click itself: its look, size, words or room, or the pieces of its sort made like it?
export function touched(now, then, again = now) {
  const was = byName(now), is = byName(then), twice = byName(again)
  const other = (x, y) => [...x.keys(), ...y.keys()].some((k) => k.startsWith('own|') && !(x.has(k) && y.has(k)))
  if (!other(was, twice) && other(was, is)) return true // unless its words change by themselves: a number that counts up
  return [...was].some(([k, a]) => {
    const b = is.get(k)
    if (!b) return a.beside
    const c = twice.get(k) ?? a, itself = new Set(changes(a, c).map((x) => x.prop))
    return (a.own || a.beside || a.alike) && (changes(a, b).some((x) => !itself.has(x.prop)) || (!a.holds && !moved(a, c) && moved(a, { ...b, edge: false })))
  })
}

// The words that are others at the click: only the agent can tell whether they are true
export function reworded(now, then) {
  const was = byName(now), is = byName(then), own = (l) => l.filter((p) => p.own || p.beside).map((p) => p.words).join(' / ')
  const [a, b] = [own(only(was, is)), own(only(is, was))]
  const letters = (s) => s.replace(/[^\p{L}\p{N}]/gu, '')
  return b && letters(a) !== letters(b) ? [[a, b]] : []
}

// What is off in an option (then) and was not before. A piece with other words is the same piece at the same place
export function brings(now, then, again = now) {
  const names = (f) => [`${f.what}|${f.key}`, `${f.what} ${f.path}`], had = new Set([...now.found, ...again.found].flatMap(names))
  return then.found.filter((f) => !names(f).some((n) => had.has(n)))
}

// Why an option (then) may not be shown: it breaks something, or it is more than one change.
// again: the page as it is, looked at a second time. What differs there moves by itself, and says nothing.
// main: what the same option did at the click, on the screen it was made on (at, as given back from there). The page
// may keep a copy of the piece for the other screen
export function refuse(now, then, again = now, main = null) {
  const why = []
  for (const f of brings(now, then, again)) if (f.hard) why.push(`it breaks something: ${line(f).slice(2)}`)
  if (!then.at) return { why: [...why, `the piece the person clicked is gone${now.at ? `: “${now.at.words}”` : ''}`] }
  if (now.at?.shows && !then.at.shows) why.push(`the piece the person clicked cannot be seen any more: “${now.at.words}”`)

  const was = byName(now), is = byName(then), twice = byName(again)
  const still = (k, a) => { const b = twice.get(k); return b && !changes(a, b).length && !moved(a, b) }
  // one change is: what changes at the click, the same change wherever else the old value was, and other pieces of
  // the same sort made like the clicked one. The room to the piece before and after belongs to the click
  const near = new Set(main?.near), like = new Set()
  for (const [k, a] of was) {
    const b = is.get(k)
    if (!b) continue
    if (a.own) for (const c of changes(a, b)) near.add(c.text)
    if (a.beside || a.edge) for (const c of changes(a, b)) if (/^(margin|padding)/.test(c.prop)) near.add(c.text)
    if (a.own) for (const [prop, v] of Object.entries(b.look)) like.add(`${b.sort} ${prop} ${v}`)
  }
  // what stands beside the click makes way for it, and gives up as much as the click takes. Words in less width take more lines
  const grown = Math.max(0, ...[...was].filter(([k, a]) => a.own && is.has(k)).flatMap(([k, a]) => [2, 3].map((i) => Math.abs(a.box[i] - is.get(k).box[i]))))
  const gives = (a, b) => {
    const [x, y, w, h] = a.box.map((v, i) => Math.abs(v - b.box[i])), little = (v) => v <= grown + 2
    if (a.page || a.alike) return true
    if (a.free || b.free) return little(w) && (little(h) || w > 0.5)
    return (a.near || b.near) && [x, y, w, h].every(little)
  }
  const far = new Map(), same = new Set(), elsewhere = []
  for (const [k, a] of was) {
    const b = is.get(k)
    if (!b) continue
    if (a.link !== b.link) why.push(`a link leads somewhere else: “${short(a)}”, ${a.link} → ${b.link}`)
    if (a.own || !still(k, a)) continue
    for (const c of changes(a, b)) near.has(c.text) || like.has(`${b.sort} ${c.prop} ${c.to}`) ? same.add(a.part) : far.set(c.text, [...(far.get(c.text) ?? []), short(a)])
    if (moved(a, b) && !gives(a, b)) elsewhere.push([a, b])
  }
  for (const [c, at] of far) why.push(`it also changes another part of the page: ${c}, at “${at[0]}”${at.length > 1 ? ` and ${at.length - 1} more` : ''}`)
  // words may come, go or be others at the click and right beside it, and in the copies of it that a page keeps
  const gone = only(was, is), come = only(is, was), here = (l, more) => new Set([...l.filter((p) => p.own).map((p) => p.words), ...(more ?? [])])
  const old = here(gone, main?.gone), fresh = here(come, main?.come)
  for (const p of [...gone.filter((p) => old.has(p.words)), ...come.filter((p) => fresh.has(p.words))]) same.add(p.part)
  // where the same change was made, things may move
  const off = elsewhere.filter(([a]) => !same.has(a.part))
  if (off.length) { const [a, b] = off[0], size = (p) => `${Math.round(p.box[2])}×${Math.round(p.box[3])} px`; why.push(`it also moves or resizes another part of the page: “${short(a)}”${size(a) === size(b) ? '' : `, ${size(a)} → ${size(b)}`}${off.length > 1 ? ` and ${off.length - 1} more` : ''}`) }

  const letters = (v) => [...v].filter(([, p]) => !p.own && !p.beside).map(([, p]) => p.words).join('').replace(/\s/g, '').split('').sort().join('')
  if (letters(was) !== letters(is)) for (const [list, what, copies] of [[gone, 'takes away', old], [come, 'puts in', fresh]])
    for (const p of list) if (!p.own && !p.beside && !copies.has(p.words)) why.push(`it also ${what} words in another part of the page: “${short(p)}”`)
  // and everything stays in its order
  const order = (v, o) => {
    const list = []
    let clicked = false
    for (const [k, p] of v) {
      if (p.own && !p.holds && !clicked) list.push((clicked = true) && 'click')
      if (!p.own && p.words && !p.beside && o.has(k) && !o.get(k).beside && twice.has(k)) list.push(k)
    }
    return list
  }
  const [a, b] = [order(was, is), order(is, was)], i = a.findIndex((k, i) => k !== b[i])
  if (i >= 0) why.push(`it moves something to another place on the page: “${[a[i], b[i]].includes('click') ? now.at.words : short(was.get(a[i]))}”`)
  return { why: [...new Set(why)], at: { near, gone: old, come: fresh } }
}
