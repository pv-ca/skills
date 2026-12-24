// Drives a headless Chromium over its debugging pipe, with no dependencies.
// Adapted from extract-taste by Julien Thibeaut (github.com/ibelick/skills), MIT licence.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Any Chromium works: CHROME_PATH, then the usual installs on macOS, Linux and Windows, then
// the copies Playwright and Puppeteer download.
function findChrome() {
  const home = homedir()
  const win = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)
  const cached = (dir, match, tail) => {
    try {
      return readdirSync(dir).filter((d) => match.test(d)).sort().reverse().map((d) => join(dir, d, ...tail))
    } catch {
      return []
    }
  }
  const candidates = [
    process.env.CHROME_PATH,
    ...['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser', 'Google Chrome Canary'].flatMap((n) => [`/Applications/${n}.app/Contents/MacOS/${n}`, `${home}/Applications/${n}.app/Contents/MacOS/${n}`]),
    ...['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'].flatMap((n) => [`/usr/bin/${n}`, `/snap/bin/${n}`, `/usr/local/bin/${n}`]),
    ...win.flatMap((d) => [join(d, 'Google/Chrome/Application/chrome.exe'), join(d, 'Microsoft/Edge/Application/msedge.exe'), join(d, 'BraveSoftware/Brave-Browser/Application/brave.exe')]),
    ...cached(join(home, 'Library/Caches/ms-playwright'), /^chromium-\d/, ['chrome-mac/Chromium.app/Contents/MacOS/Chromium']),
    ...cached(join(home, 'Library/Caches/ms-playwright'), /^chromium-\d/, ['chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium']),
    ...cached(join(home, '.cache/ms-playwright'), /^chromium-\d/, ['chrome-linux/chrome']),
    ...cached(join(process.env.LOCALAPPDATA ?? home, 'ms-playwright'), /^chromium-\d/, ['chrome-win/chrome.exe']),
  ]
  return candidates.find((p) => p && existsSync(p)) ?? null
}

// Stopped from outside, or one page failed while others are open: leave no browser and no folder behind
const open = new Set(), STOPS = ['SIGINT', 'SIGTERM', 'SIGHUP']
let closing
export const closeAll = () => (closing ??= (async () => {
  const all = [...open]
  await Promise.all(all.map((o) => (o.end(), o.gone)))
  if (all.length) await sleep(300)
  for (const o of all) o.clean()
  closing = undefined
})())
let stopping = false // from here on nothing new may start: it would outlive the program
const quit = async () => { stopping = true; await closeAll(); process.exit(130) }
const start = () => { if (stopping) throw new Error('Stopped') }
const erase = (path) => { try { rmSync(path, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }) } catch (e) { console.error(`Left behind, delete it by hand: ${path} (${e.code})`) } }
const hold = (me) => { if (!open.size) for (const s of STOPS) process.on(s, quit); open.add(me) }
const release = (me) => { open.delete(me); if (!open.size) for (const s of STOPS) process.off(s, quit) }

// A folder for what is only needed while the program runs: gone when it is stopped too
export function folder() {
  start()
  const path = mkdtempSync(join(tmpdir(), 'taste-'))
  const me = { end() {}, clean: () => erase(path) }
  hold(me)
  return { path, clean: () => { me.clean(); release(me) } }
}

export async function withPage(fn) {
  start()
  const chrome = findChrome()
  if (!chrome) throw new Error('No Chrome, Chromium, Edge or Brave found. Install one, or set CHROME_PATH to its binary.')
  // Its own temporary folder too, which goes with it. The address of a socket has some hundred letters at most: with a
  // longer one Chrome stops at once
  const profile = mkdtempSync(join(process.platform !== 'win32' && tmpdir().length > 45 ? '/tmp' : tmpdir(), 'taste-'))
  // Drawn by the processor, not the graphics card: on a card Chrome left out parts of large pictures (half of a carousel
  // on a real site), and the same page must look the same on any computer
  const browser = spawn(chrome, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-mock-keychain', '--password-store=basic', `--user-data-dir=${profile}`, '--remote-debugging-pipe', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-component-update', '--hide-scrollbars', '--mute-audio', '--disable-lcd-text', 'about:blank'], { env: { ...process.env, TMPDIR: profile, DBUS_SESSION_BUS_ADDRESS: 'disabled:' }, stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32' })
  const lost = (why) => { for (const p of pending.values()) p.fail(new Error(`The browser stopped (${why}): ${chrome}`)); pending.clear() }
  browser.stdio[3].on('error', () => {}) // writing to a browser that is gone: 'exit' says it better
  // one that could not start never exits
  const gone = new Promise((r) => { browser.on('exit', (code) => { lost(`exit ${code}`); r() }); browser.on('error', (e) => { lost(e.message); r() }) })
  const clean = () => erase(profile)
  // with all its helpers: one left alive goes on writing in the folder
  const end = () => { try { process.platform === 'win32' ? browser.kill('SIGKILL') : process.kill(-browser.pid, 'SIGKILL') } catch {} }
  const me = { end, gone, clean }
  hold(me)
  const input = browser.stdio[3]
  const output = browser.stdio[4]
  const pending = new Map()
  const waiters = new Map()
  const errors = []
  const sheets = new Map(), missing = new Set() // style sheets asked for, and those that did not come
  let id = 0
  let buf = []
  output.on('data', (chunk) => {
    let from = 0
    for (let at = chunk.indexOf(0); at >= 0; at = chunk.indexOf(0, from)) {
      buf.push(chunk.subarray(from, at))
      const msg = JSON.parse(Buffer.concat(buf).toString('utf8'))
      buf = []
      from = at + 1
      if (msg.method === 'Runtime.exceptionThrown') errors.push(String(msg.params?.exceptionDetails?.exception?.description ?? msg.params?.exceptionDetails?.text).split('\n')[0])
      if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params?.type)) errors.push((msg.params.args ?? []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300))
      // an alert stops the page, and every question asked of it, until someone answers
      if (msg.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: false }).catch(() => {})
      if (msg.method === 'Network.requestWillBeSent' && msg.params.type === 'Stylesheet') sheets.set(msg.params.requestId, msg.params.request.url)
      if ((msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) || (msg.method === 'Network.loadingFailed' && !msg.params.canceled)) {
        const url = sheets.get(msg.params.requestId)
        if (url) missing.add(url)
      }
      if (msg.method === 'Fetch.requestPaused') {
        const { requestId, responseStatusCode: responseCode, responseHeaders = [] } = msg.params
        send(...(responseCode ? ['Fetch.continueResponse', { requestId, responseCode, responseHeaders: [...responseHeaders.filter((h) => !/^access-control-allow-origin$/i.test(h.name)), { name: 'Access-Control-Allow-Origin', value: '*' }] }] : ['Fetch.continueRequest', { requestId }])).catch(() => {})
      }
      if (msg.method) {
        const w = waiters.get(msg.method)
        if (w) {
          waiters.delete(msg.method)
          w.forEach((f) => f())
        }
      }
      const p = msg.id === undefined ? undefined : pending.get(msg.id)
      if (!p) continue
      pending.delete(msg.id)
      if (msg.error) p.fail(new Error(msg.error.message))
      else p.ok(msg.result ?? {})
    }
    buf.push(chunk.subarray(from))
  })
  let session
  const raw = (method, params = {}, sessionId) =>
    new Promise((ok, fail) => {
      if (browser.exitCode !== null || browser.signalCode) return fail(new Error(`The browser stopped: ${chrome}`))
      pending.set(++id, { ok, fail })
      input.write(JSON.stringify({ id, method, params, sessionId }) + '\0')
    })
  const send = (method, params = {}) => raw(method, params, session)
  const events = (method) => new Promise((ok) => waiters.set(method, [...(waiters.get(method) ?? []), ok]))
  try {
    const { targetId } = await raw('Target.createTarget', { url: 'about:blank' })
    session = (await raw('Target.attachToTarget', { targetId, flatten: true })).sessionId
    await send('Page.enable')
    await send('Runtime.enable')
    return await fn(send, events, errors, missing)
  } finally {
    // Asked to close, it clears its own things away; killed, it leaves them in the temporary folder. The profile goes
    // last: a browser that is still closing writes in it again.
    raw('Browser.close').catch(() => {})
    if (browser.pid) await timeout(gone, 5000)
    end()
    if (browser.pid) await timeout(gone, 1000)
    clean()
    release(me)
  }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
// unref: a page that opened at once must not keep the program waiting for the rest of the time
const timeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms).unref())])

// Opens a page and returns until(ms), which waits for that moment of the page's own time: measured by the clock,
// a slide that changes alone is caught at the same instant on every visit.
// (Chrome's virtual time would be exact, but the new headless keeps animations on real time: they stay half done.)
// A page that never opened looks like any other page to a measuring tool, so stop here instead.
export async function go(send, events, url) {
  // a page on disk may ask for the letters of the site it is compared with, which only that site may use
  if (/^file:|^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url)) await send('Fetch.enable', { patterns: [{ resourceType: 'Font', requestStage: 'Response' }] })
  const loaded = events('Page.loadEventFired').then(() => true)
  const late = () => new Error(`Could not open ${url}: still loading after 30 s`)
  const opened = await timeout(send('Page.navigate', { url }), 30_000)
  if (!opened) throw late()
  if (opened.errorText) throw new Error(`Could not open ${url}: ${opened.errorText}`)
  if (!(await timeout(loaded, 30_000))) throw late()
  if (/^https?:/.test(url)) {
    const status = await evaluate(send, `performance.getEntriesByType('navigation')[0]?.responseStatus ?? 0`)
    if (!status) throw new Error(`Could not tell whether ${url} opened: this browser does not say. Use Chrome 109 or later.`)
    if (status >= 400) throw new Error(`Could not open ${url}: the site answered ${status}`)
  }
  // counted from the end of loading: a slow network must not shift what a page does by itself
  return async (ms) => sleep(Math.max(0, ms - (await evaluate(send, `performance.now() - (performance.getEntriesByType('navigation')[0]?.loadEventStart ?? 0)`))))
}

export async function evaluate(send, expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
  return r.result.value
}

// An address as given, or a file on disk with its ?query
export function address(target) {
  if (/^[a-z]+:\/\//i.test(target)) return target
  const [path, query] = target.split('?')
  return pathToFileURL(resolve(path)).href + (query ? '?' + query : '')
}

export const viewport = (send, width, height, mobile = false, dpr = 1) =>
  Promise.all([
    send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile }),
    send('Emulation.setTouchEmulationEnabled', { enabled: mobile }),
    send('Emulation.setUserAgentOverride', {
      userAgent: mobile
        ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
        : 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    }),
  ])
