// What a program can see of a page: where every piece is, how it looks, and what is off.
// Runs in a page: in the person's browser (shell.html) and in the one that checks the options (check.mjs).

const flat = (t) => t.replace(/\s+/g, ' ').trim()
const own = (e) => flat([...e.childNodes].filter((c) => c.nodeType === 3).map((c) => c.data).join(' '))
const sign = (e) => [e.localName, ...[...e.classList].sort()].join('.')
const up = (e) => e.parentElement ?? e.getRootNode().host ?? null
const every = (root) => [...root.children].flatMap((e) => [e, ...(e.shadowRoot ? every(e.shadowRoot) : []), ...every(e)])

// The way to a piece, also inside a shadow root (">>>")
export function pathOf(e) {
  const steps = []
  for (let at = e; at && at.localName !== 'body' && at.localName !== 'html'; ) {
    const up = at.parentNode
    steps.unshift(`${at.localName}:nth-child(${[...up.children].indexOf(at) + 1})`)
    if (up.host) steps.unshift('>>>')
    at = up.host ?? up
  }
  return ['body', ...steps].join(' > ').replaceAll('> >>> >', '>>>')
}

// Every piece by a name that stays when another one is put in before it: what it is, what it says, and which one of those
export function pieces(doc) {
  const seen = new Map()
  if (!doc?.body) return [] // still on its way
  return every(doc.body).filter((e) => !/^(script|style|template|link|meta|br|noscript)$/.test(e.localName)).map((e) => {
    const words = own(e), name = `${words ? e.localName : sign(e)}|${words}`, n = (seen.get(name) ?? 0) + 1
    seen.set(name, n)
    return { e, words, name, key: `${name}|${n}` }
  })
}

// The piece a person clicked, in another version of the page
export function find(doc, { key, path }) {
  const same = pieces(doc).find((p) => p.key === key)?.e
  if (same) return same
  let at = doc.body
  for (const [, way, tag, n] of (path ?? '').matchAll(/(>>>|>) ([\w-]+):nth-child\((\d+)\)/g)) {
    at = (way === '>>>' ? at.shadowRoot : at)?.children[n - 1]
    if (at?.localName !== tag) return null // another piece stands there now
  }
  return at
}

// What a finger or a mouse does to it, for the page's own programs
export function press(e) {
  const on = { bubbles: true, cancelable: true, composed: true }
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup']) e.dispatchEvent(new (type[0] === 'p' ? PointerEvent : MouseEvent)(type, on))
  e.dispatchEvent(new MouseEvent('click', on))
}

const PROPS = ['color', 'backgroundColor', 'backgroundImage', 'borderTopWidth', 'borderTopColor', 'borderTopLeftRadius', 'boxShadow', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'textTransform', 'textDecorationLine', 'opacity', 'objectFit', 'filter', 'textAlign', 'display', 'maxWidth', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap', 'overflowX', 'overflowY', 'pointerEvents']
export function lookOf(e) {
  const s = getComputedStyle(e), look = Object.fromEntries(PROPS.map((k) => [k, s[k]]))
  // as a share of the letters: one rule gives each size its own number of pixels
  if (s.lineHeight !== 'normal') look.lineHeight = `${Math.round((100 * parseFloat(s.lineHeight)) / parseFloat(s.fontSize)) / 100} of the letters`
  // what the styles draw in it: a dot, a line, a mark
  for (const k of ['before', 'after']) {
    const d = getComputedStyle(e, `::${k}`)
    if (d.content === 'none' || d.content === 'normal') continue
    // one laid over the piece grows with it: its size says nothing
    look[k] = ['content', 'color', 'backgroundColor', 'backgroundImage', 'borderTopWidth', 'borderTopColor', 'borderTopLeftRadius', 'boxShadow', 'opacity', ...(d.position === 'static' ? ['width', 'height'] : [])].map((v) => d[v]).join(' ')
  }
  return look
}

const visible = (e) => {
  let seen = 1
  for (let p = e; p; p = up(p)) seen *= +getComputedStyle(p).opacity
  const s = getComputedStyle(e)
  return seen > 0.05 && s.visibility === 'visible' && (s.display === 'contents' || e.getClientRects().length > 0)
}
const pinned = (e) => { for (let p = e; p; p = up(p)) if (/fixed|sticky/.test(getComputedStyle(p).position)) return true; return false }
const painted = (e) => { const s = getComputedStyle(e); return s.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor) || /^(img|video|canvas|svg|iframe)$/.test(e.localName) }

// Where a piece is and how big, seen from what holds it and what stands before it: the same however far the page moved it
function place(e) {
  const r = e.getBoundingClientRect(), p = up(e)?.getBoundingClientRect() ?? { left: 0, top: 0 }
  let before = e.previousElementSibling
  while (before && (!before.getClientRects().length || /absolute|fixed/.test(getComputedStyle(before).position))) before = before.previousElementSibling
  return [r.left - p.left, r.top - (before ? before.getBoundingClientRect().bottom : p.top), r.width, r.height].map((v) => Math.round(v * 10) / 10)
}

// Every piece that shows, with the page itself, for one version of the page to be compared with another.
// spot: the piece the person clicked, which says of each other piece how it stands to it.
export function record(spot) {
  const doc = document, chain = []
  for (let p = spot; p; p = up(p)) chain.push(p)
  // the piece right before or after, past what does not show or floats over the page
  const beside = (e, way) => { let s = e[way]; while (s && (!s.getClientRects().length || /absolute|fixed/.test(getComputedStyle(s).position))) s = s[way]; return s }
  const next = (a, b) => ['previousElementSibling', 'nextElementSibling'].some((way) => a === beside(b, way) || a === b[way])
  const bare = (e) => !e.classList.length && /^(div|section|main|header|footer|nav|aside)$/.test(e.localName)
  const list = [doc.documentElement, doc.body].map((e) => ({ e, words: '', name: `${e.localName}|` })).concat(pieces(doc).filter((p) => visible(p.e)))
  return list.map(({ e, words, name }) => {
    const piece = { name, words, sort: sign(e), look: lookOf(e), link: e.getAttribute('href'), box: place(e) }
    if (!spot) return piece
    const page = /^(html|body)$/.test(e.localName)
    if (chain.includes(e) && (!page || e === spot)) return { ...piece, own: true, holds: e !== spot }
    if (page) return { ...piece, page }
    // the part of the page it is in, beside the part with the click
    let part = e, holder = up(e)
    while (!chain.includes(holder)) (part = holder), (holder = up(holder))
    const i = chain.indexOf(holder)
    if (i === 0) return { ...piece, own: true }
    const mine = chain[i - 1], [a, b] = [part, mine].map((x) => x.getBoundingClientRect()), alike = sign(part) === sign(mine) && !bare(part)
    return {
      ...piece, alike, part: pathOf(part),
      beside: i === 1 && next(part, spot), // in the piece right before or after the clicked one
      near: next(part, mine), edge: e === part && next(part, mine), // its distance to the clicked part may change
      free: pinned(e) || Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2, // in the same row: makes way
    }
  })
}

// Everything that is off on the page as it stands, the worst first.
// hard: nobody wants it, so an option that brings one is refused. The others are only a hint at what a person may have seen.
export function look() {
  const found = [], doc = document, W = doc.documentElement.clientWidth, all = pieces(doc)
  const keys = new Map(all.map((p) => [p.e, p.key]))
  const say = (hard, what, e, detail = '') => found.push({ hard, what, detail, key: keys.get(e) ?? 'page', path: e ? pathOf(e) : '', words: e ? (flat(e.textContent) || e.getAttribute('alt') || e.localName).slice(0, 60) : 'the page' })

  // the words, line by line
  const texts = []
  for (const { e } of all) {
    if (!own(e) || !visible(e)) continue
    const s = getComputedStyle(e), size = parseFloat(s.fontSize), rects = []
    for (const c of e.childNodes) if (c.nodeType === 3 && c.data.trim()) {
      const range = doc.createRange()
      range.selectNodeContents(c)
      // only where the letters are, not the room above and below them
      for (const r of range.getClientRects()) if (r.width > 1) { const m = (r.top + r.bottom) / 2; rects.push({ l: r.left, r: r.right, t: m - size * 0.35, b: m + size * 0.35 }) }
    }
    if (!rects.length) continue
    const box = { l: Math.min(...rects.map((r) => r.l)), r: Math.max(...rects.map((r) => r.r)), t: Math.min(...rects.map((r) => r.t)), b: Math.max(...rects.map((r) => r.b)) }
    let away = box.l >= W || box.r <= 0, cut = 0, slides = false
    for (let p = e; p && p !== doc.body && !away; p = up(p)) {
      const c = getComputedStyle(p), b = p.getBoundingClientRect(), [x, y] = [c.overflowX, c.overflowY].map((v) => /hidden|clip/.test(v))
      if (c.display === 'inline') continue
      if (/auto|scroll/.test(c.overflowX)) slides = true // what does not fit is reached by scrolling it
      if (!x && !y) continue
      // a slide waiting beside its window, or words only for a screen reader: not to be seen, and not cut.
      // Words that end in "…" were cut on purpose
      if ((x && y && b.width <= 2 && b.height <= 2) || (x && (box.l >= b.right || box.r <= b.left)) || (y && (box.t >= b.bottom || box.b <= b.top))) away = true
      else if (!cut && !slides && c.textOverflow !== 'ellipsis' && c.webkitLineClamp === 'none') cut = Math.max(x ? Math.max(b.left - box.l, box.r - b.right) : 0, y ? Math.max(b.top - box.t, box.b - b.bottom) : 0, 0)
    }
    if (!away) texts.push({ e, s, size, rects, box, cut, slides, pinned: pinned(e) })
  }

  const [html, body] = [doc.documentElement, doc.body].map((e) => getComputedStyle(e).overflowX)
  const wide = doc.documentElement.scrollWidth - W
  if (wide > 2 && !/hidden|clip/.test(html === 'visible' ? body : html)) say(true, 'the page is wider than the screen', null, `${wide} px`)
  for (const { e: i } of all) if (i.localName === 'img' && i.complete && !i.naturalWidth && i.getAttribute('src')) say(true, 'a picture does not open', i, i.getAttribute('src').slice(-80))
  for (const { e, s, size, rects, box, cut, slides } of texts) {
    if (cut > 2) say(true, 'words cut off', e, `${Math.round(cut)} px`)
    if (!slides && (box.l < -2 || box.r > W + 2)) say(true, 'words off the screen', e, `${Math.round(Math.max(-box.l, box.r - W))} px`)
    if (parseFloat(s.letterSpacing) < size * -0.1) say(true, 'letters over each other', e)
    const mids = [...new Set(rects.map((r) => Math.round((r.t + r.b) / 2)))].sort((a, b) => a - b)
    if (mids.some((m, i) => i && m - mids[i - 1] > size * 0.2 && m - mids[i - 1] < size * 0.75)) say(true, 'lines over each other', e)
    // a button, a bar, a card: what has a ground of its own holds its words
    for (let p = e; p && p !== doc.body && !/absolute|fixed/.test(getComputedStyle(p).position); p = up(p)) {
      const c = getComputedStyle(p), b = p.getBoundingClientRect()
      if (c.display === 'inline' || !(painted(p) || parseFloat(c.borderBottomWidth) + parseFloat(c.borderRightWidth) > 0)) continue
      const out = Math.max(b.left - box.l, box.r - b.right, b.top - box.t, box.b - b.bottom)
      if (out > 2 && !slides && !cut) say(true, 'words out of their box', e, `${Math.round(out)} px`)
      break
    }
    if (s.whiteSpace === 'nowrap' || s.display === 'inline') continue
    // its lines, with the links and bold words in them
    const range = doc.createRange(), lines = []
    range.selectNodeContents(e)
    for (const r of [...range.getClientRects()].filter((r) => r.width > 1).sort((a, b) => a.top - b.top)) {
      const m = (r.top + r.bottom) / 2, l = lines.find((l) => Math.abs(l.m - m) < size * 0.6)
      l ? ((l.l = Math.min(l.l, r.left)), (l.r = Math.max(l.r, r.right))) : lines.push({ m, l: r.left, r: r.right })
    }
    if (lines.length < 2) continue
    const last = lines.at(-1), said = flat(e.textContent).length
    if (said < 200 && (last.r - last.l) / Math.max(...lines.map((l) => l.r - l.l)) < 0.25) say(false, 'one short word alone on the last line', e)
    if (said / lines.length > 95) say(false, 'lines too long to read with ease', e, `about ${Math.round(said / lines.length)} letters`)
  }
  for (const [i, v] of texts.entries()) for (const w of texts.slice(i + 1)) {
    if (v.pinned !== w.pinned || v.e.contains(w.e) || w.e.contains(v.e)) continue
    if (v.rects.some((r) => w.rects.some((q) => Math.min(r.r, q.r) - Math.max(r.l, q.l) > 2 && Math.min(r.b, q.b) - Math.max(r.t, q.t) > 2))) say(true, 'words over other words', v.e, `“${flat(w.e.textContent).slice(0, 40)}”`)
  }

  const rgb = (c) => { const m = c.match(/^rgba?\(([\d.]+),? ([\d.]+),? ([\d.]+)(?:[,/ ]+([\d.]+))?\)$/); return m && [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] }
  // words under something: what is on top at the middle of each line. shortcut: the first 600 texts, enough for a page people read
  const from = scrollY
  for (const { e, rects, slides } of texts.filter((t) => !t.pinned).slice(0, 600)) for (const r of rects) {
    const x = (r.l + r.r) / 2, y = (r.t + r.b) / 2 + from
    if (slides || x < 0 || x >= W) continue
    if (y - scrollY < 0 || y - scrollY >= innerHeight) scrollTo({ top: y - innerHeight / 2, behavior: 'instant' })
    let on = doc.elementFromPoint(x, y - scrollY)
    for (let deep; (deep = on?.shadowRoot?.elementFromPoint(x, y - scrollY)) && deep !== on; ) on = deep
    const holds = new Set()
    for (let p = e; p; p = up(p)) holds.add(p)
    // up from what is on top to where the two meet: is any of it more than air?
    let cover = null
    for (let p = on; p && !holds.has(p); p = up(p)) if (p !== e && painted(p) && getComputedStyle(p).mixBlendMode === 'normal') cover = p // a tint on the letters hides nothing
    // it is the piece that holds the words: something it draws itself, ::before or ::after, lies over them
    if (on && on !== e && holds.has(on) && getComputedStyle(e).pointerEvents !== 'none' && ['::before', '::after'].some((k) => { const c = getComputedStyle(on, k); return c.content !== 'none' && /absolute|fixed/.test(c.position) && (rgb(c.backgroundColor)?.[3] > 0.5 || c.backgroundImage !== 'none') })) { say(true, 'words under another piece', e, 'a layer over it'); break }
    if (on && cover && !e.contains(on) && !pinned(on)) { say(true, 'words under another piece', e, `“${(flat(cover.textContent) || cover.localName).slice(0, 40)}”`); break }
  }
  scrollTo({ top: from, behavior: 'instant' })

  // colour of the words against the ground, where the ground is a colour, or goes from one to another
  const light = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  // the ground under everything: white, or dark on a page that says it is dark
  const probe = doc.documentElement.appendChild(doc.createElement('i'))
  probe.style.background = 'Canvas'
  const canvas = rgb(getComputedStyle(probe).backgroundColor)
  probe.remove()
  for (const { e, s, size } of texts) {
    let grounds = [canvas]
    for (let p = e; p; p = up(p)) {
      const c = getComputedStyle(p), v = rgb(c.backgroundColor), stops = c.backgroundImage === 'none' ? [] : /url\(/.test(c.backgroundImage) ? [null] : (c.backgroundImage.match(/rgba?\([^)]+\)/g) ?? ['']).map(rgb)
      if (stops.length ? stops.every((x) => x?.[3] === 1) : v?.[3] === 1) { grounds = stops.length ? stops : [v]; break }
      if (stops.length || !v || v[3] > 0 || /absolute|fixed/.test(c.position)) { grounds = null; break }
    }
    const ink = rgb(s.color)
    if (!grounds || ink?.[3] !== 1) continue
    const apart = (g) => { const [a, b] = [light(ink.slice(0, 3)), light(g.slice(0, 3))].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05) }
    const ratio = Math.max(...grounds.map(apart)), least = size >= 24 || (size >= 18.6 && +s.fontWeight >= 700) ? 3 : 4.5
    if (ratio < least) say(ratio < 2, 'words hard to tell from the ground', e, `${ratio.toFixed(1)} to 1, ${least} is the least`)
  }

  // pieces that stand together and should agree: a column or a row of brothers
  for (const parent of new Set(all.map((p) => p.e.parentNode))) {
    const kids = [...parent.children].filter((e) => keys.has(e) && visible(e) && !/absolute|fixed|sticky/.test(getComputedStyle(e).position)).map((e) => ({ e, s: getComputedStyle(e), r: e.getBoundingClientRect() })).filter(({ r }) => r.width > 2 && r.height > 2)
    if (kids.length < 3 || parent.localName === 'tr') continue // each column of a table has its own look
    const follow = (from, to) => kids.slice(1).every((k, i) => k.r[from] >= kids[i].r[to] - 1), column = follow('top', 'bottom'), row = !column && follow('left', 'right')
    // what most of them share, and the one that is off by a little
    const odd = (values, near, far, what, unit = 'px') => {
      const count = new Map()
      for (const v of values) count.set(v, (count.get(v) ?? 0) + 1)
      const [most, n] = [...count].sort((a, b) => b[1] - a[1])[0]
      if (n < 2 || n < values.length * 0.6 || n === values.length) return
      for (const [i, v] of values.entries()) if (Math.abs(v - most) >= near && Math.abs(v - most) <= far) say(false, what, kids[i].e, `${v} ${unit}, the others ${most} ${unit}`)
    }
    const alike = kids.every((k) => sign(k.e) === sign(kids[0].e))
    if (column) odd(kids.map((k) => Math.round(k.r.left)), 1, 10, 'starts a little beside the others')
    if (row) odd(kids.map((k) => Math.round(k.r.top)), 1, 10, 'sits a little higher or lower than the others')
    if ((column || row) && alike && kids.length > 3) odd([...kids.slice(1).map((k, i) => Math.round(column ? k.r.top - kids[i].r.bottom : k.r.left - kids[i].r.right))], 2, 400, 'more or less room after it than after the others')
    if (alike) {
      odd(kids.map((k) => parseFloat(k.s.borderTopLeftRadius)), 1, 1e4, 'another corner than the others')
      odd(kids.map((k) => parseFloat(k.s.fontSize)), 0.5, 1e4, 'another letter size than the others')
      for (const side of ['Top', 'Left']) odd(kids.map((k) => parseFloat(k.s[`padding${side}`])), 1, 1e4, 'what is in it starts nearer to its edge, or farther, than in the others')
      if (row) odd(kids.map((k) => Math.round(k.r.height)), 2, 1e4, 'another height than the others')
    }
  }
  if (W < 500) for (const { e } of all) {
    const r = e.getBoundingClientRect()
    if (/^(a|button|input|select|summary)$/.test(e.localName) && visible(e) && getComputedStyle(e).display !== 'inline' && r.width > 2 && r.height > 2 && r.height < 32 && r.width < 200) say(false, 'small for a finger', e, `${Math.round(r.width)}×${Math.round(r.height)} px`)
  }
  return { found: found.sort((a, b) => b.hard - a.hard), height: doc.documentElement.scrollHeight }
}
