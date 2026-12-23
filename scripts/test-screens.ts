// npm run test:screens
// الجوال والآيباد (PROMPT-fixes.md 5.3): كل الصفحات وحالاتها على المقاسات التسعة، بمحاكاة اللمس (كلها جوالات وآيبادات).
// يفشل عند: تمرير أفقي للصفحة، أو عنصر خارج الشاشة أفقيًا وليس داخل حاوية تمرير أو قص، أو هدف لمس أصغر من 44×44px،
// أو حقل كتابة خطه أقل من 16px، أو شريط ثابت يغطي زرًا بعد التمرير إلى آخر الصفحة، أو خطأ JavaScript.
// والتدوير وسط مشهد وبروفة وتمرين: لا يضيع شيء، واللقطة الحالية ظاهرة. وتغيّر الارتفاع وحده (شريط عنوان Safari)
// بعد التمرير إلى أعلى لا يحرّك الصفحة.
//
// الاستثناءات (وسببها):
// - رابط داخل جملة (a بعرض inline داخل فقرة أو بند أو خلية أو ملاحظة، مثل [رابط]): مستثنى في معيار أهداف اللمس
//   (WCAG 2.5.8)، وتكبيره يكسر السطر.
// - إطار فحص الخشبة الحية (.live-checker): خارج الشاشة عمدًا ليُحسب فيه النص والأنماط، ومخفي عن قارئات الشاشة.
// - رابط «تخطٍّ إلى المحتوى» (.skip): مخفي حتى يصله التركيز.
// - ما تحت ورقة مفتوحة (inert) لا يُفحص، فالورقة وحدها تقبل اللمس.
// يحتاج متصفح Chrome أو Edge على الجهاز (أو مساره في BROWSER).
import { existsSync } from 'node:fs'
import { preview } from 'vite'
import puppeteer, { type Browser, type Page } from 'puppeteer-core'
import { root } from './build-content'

const CANDIDATES = [
  process.env.BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter((p): p is string => !!p)

export const SIZES: [number, number][] = [
  [320, 568],
  [360, 740],
  [390, 844],
  [430, 932],
  [844, 390],
  [744, 1133],
  [820, 1180],
  [1180, 820],
  [1024, 1366],
]
const P = 'under-the-light:'
const SCENES = Array.from({ length: 21 }, (_, i) => `s${String(i + 1).padStart(2, '0')}`)
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const passed = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, { best: 5, passed: true }]))
const ALL = passed(SCENES)

// ---------- الفحوص داخل الصفحة (نص، فلا يحقن esbuild دوال مساعدة) ----------
const MEASURE = `((atBottom) => {
  const out = []
  const vw = document.documentElement.clientWidth, vh = innerHeight
  const modal = document.querySelector('dialog[open]')
  const scope = (e) => !modal || modal.contains(e) || [...document.querySelectorAll('dialog[open]')].some((d) => d.contains(e))
  const visible = (e) => {
    const r = e.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) return false
    const s = getComputedStyle(e)
    if (s.visibility === 'hidden' || s.display === 'none') return false
    if (e.closest('.sr-only, .live-checker, .skip')) return false
    if (e.closest('[aria-hidden="true"]') && !e.closest('.drag-handle')) return false
    return scope(e)
  }
  const clipped = (e) => {
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return true
    }
    return false
  }
  const name = (e) => (e.dataset.c || (typeof e.className === 'string' && e.className.split(' ')[0]) || e.tagName.toLowerCase())
  // 1) تمرير أفقي للصفحة
  const over = document.documentElement.scrollWidth - vw
  if (over > 0) out.push('تمرير أفقي ' + over + 'px')
  // 2) عنصر خارج الشاشة أفقيًا وليس داخل حاوية تمرير أو قص
  const outside = new Set()
  for (const e of document.querySelectorAll('body *')) {
    if (!visible(e)) continue
    const r = e.getBoundingClientRect()
    if ((r.right > vw + 1 || r.left < -1) && !clipped(e) && getComputedStyle(e).position !== 'fixed') outside.add(name(e))
  }
  if (outside.size) out.push('خارج الشاشة: ' + [...outside].slice(0, 5).join('، '))
  // 3) أهداف اللمس
  const small = new Set()
  const targets = 'button, a[href], [role="button"], [role="tab"], input:not([type=hidden]), select, textarea, summary, .drag-handle'
  for (const e of document.querySelectorAll(targets)) {
    if (!visible(e)) continue
    if (e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.closest('p, li, td, .note, .para')) continue
    const r = e.getBoundingClientRect()
    if (r.width < 43.5 || r.height < 43.5) small.add(name(e) + ' ' + Math.round(r.width) + '×' + Math.round(r.height))
  }
  if (small.size) out.push('هدف لمس صغير: ' + [...small].slice(0, 6).join('، '))
  // 4) حقول الكتابة 16px على الأقل
  const fonts = new Set()
  for (const e of document.querySelectorAll('textarea, select, input:not([type]), input[type=text], input[type=number], input[type=email], input[type=password], input[type=search], input[type=url], input[type=tel]')) {
    if (!visible(e)) continue
    const f = parseFloat(getComputedStyle(e).fontSize)
    if (f < 16) fonts.add(name(e) + ' ' + f + 'px')
  }
  if (fonts.size) out.push('حقل خطه أقل من 16px: ' + [...fonts].join('، '))
  // 5) بعد التمرير إلى آخر الصفحة: لا يغطي شريط اللقطات الثابت زرًا
  if (atBottom && !modal) {
    const covered = new Set()
    for (const e of document.querySelectorAll('button, a[href], [role="button"]')) {
      if (!visible(e)) continue
      const r = e.getBoundingClientRect()
      const x = r.left + r.width / 2, y = r.top + r.height / 2
      if (y < 0 || y > vh || x < 0 || x > vw) continue
      const hit = document.elementFromPoint(x, y)
      if (!hit || e.contains(hit) || hit.contains(e)) continue
      // الشريط السفلي وحده: ما صعد تحت الشريط العلوي يعود بالتمرير، أما آخر الصفحة فلا شيء بعده
      const bar = hit.closest('.shot-bar')
      if (bar && !bar.contains(e)) covered.add(name(e) + ' تحت ' + name(bar))
    }
    if (covered.size) out.push('شريط يغطي زرًا: ' + [...covered].slice(0, 5).join('، '))
  }
  return out
})`

// ---------- فحوص الترتيب (المرحلة 5 في PROMPT-fixes.md وقرارات رغد) ----------
// كل فحص يُطلب في حالته فقط. bars يجمع ارتفاع شريط اللقطات للتقرير
const LAYOUT = `((o) => {
  const out = []
  const vw = document.documentElement.clientWidth, vh = innerHeight
  const lines = (el) => { const lh = parseFloat(getComputedStyle(el).lineHeight); return Math.round(el.getBoundingClientRect().height / lh) }
  const shown = (s) => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0 }
  let bar = 0
  if (o.bar) {
    const b = document.querySelector('.shot-bar')
    if (b) {
      bar = Math.round(b.getBoundingClientRect().height)
      const c = document.querySelector('[data-c="shot-count"]')
      if (c && lines(c) > 1) out.push('العدّاد على ' + lines(c) + ' أسطر: ' + c.textContent.trim())
      const seats = [...b.querySelectorAll('.seat')]
      if (new Set(seats.map((s) => Math.round(s.getBoundingClientRect().top))).size > 1) out.push('المقاعد على أكثر من صف')
      // الشاشة القصيرة (الجوال بالعرض): الشريط سطر واحد
      if (vh <= 500 && bar > 64) out.push('شريط اللقطات ' + bar + 'px على شاشة ارتفاعها ' + vh)
    }
  }
  if (o.picker && vw <= 1024) {
    const p = document.querySelector('.scene-pick')
    const rows = new Set([...p.querySelectorAll('button')].map((x) => Math.round(x.getBoundingClientRect().top))).size
    if (rows > 1) out.push('اختيار المشهد على ' + rows + ' صفوف')
    const sel = p.querySelector('[aria-current], [aria-pressed="true"]')
    if (sel) { const r = sel.getBoundingClientRect(), q = p.getBoundingClientRect(); if (r.left < q.left - 1 || r.right > q.right + 1) out.push('المشهد المختار خارج مجال النظر في الاختيار') }
  }
  if (o.live && vw >= 768) {
    if (shown('.live-tabs')) out.push('الخشبة الحية بتبويبين على ' + vw + 'px')
  }
  if (o.live) {
    // أرقام أسطر المحرر بمحاذاة أسطرها (الخط والارتفاع نفسهما)
    for (const ed of document.querySelectorAll('.editor')) {
      const ta = ed.querySelector('textarea'), g = ed.querySelector('.editor-gutter')
      if (!ta || !g || !ta.getBoundingClientRect().height) continue
      const a = getComputedStyle(ta), b = getComputedStyle(g)
      if (a.fontSize !== b.fontSize || a.lineHeight !== b.lineHeight || a.paddingTop !== b.paddingTop) { out.push('أرقام أسطر المحرر لا تحاذي أسطرها: ' + a.fontSize + '/' + a.lineHeight + ' و' + b.fontSize + '/' + b.lineHeight); break }
    }
  }
  if (o.codes) {
    // كود داخل جملة لا ينقسم بين سطرين (الجداول تمرَّر داخل حاويتها فلا تُعدّ)
    const split = [...document.querySelectorAll('code.ic')].filter((c) => !c.closest('.table-wrap, svg') && c.getClientRects().length > 1)
    if (split.length) out.push('كود منقسم بين سطرين: ' + split.slice(0, 3).map((c) => c.textContent).join(' · ') + (split.length > 3 ? ' … (' + split.length + ')' : ''))
  }
  if (o.reading) {
    // أطول سطر في نص عربي فعلي: يُعدّ كل حرف على سطره (من موضعه على الشاشة)، ولا يُعدّ السطر الأخير من كل بند
    let worst = 0, sample = ''
    const items = [...document.querySelectorAll('[data-c="item"] , .para')].filter((e) => /[؀-ۿ]/.test(e.textContent) && e.textContent.length > 220).slice(0, 12)
    for (const el of items) {
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      const per = new Map()
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        if (n.parentElement.closest('code, ul ul, ol ol, li li')) continue
        for (let i = 0; i < n.length; i++) {
          const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1)
          const q = r.getBoundingClientRect(); if (!q.height) continue
          const k = Math.round(q.top / 4)
          per.set(k, (per.get(k) || 0) + 1)
        }
      }
      const counts = [...per.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, -1)
      const m = Math.max(0, ...counts)
      if (m > worst) { worst = m; sample = el.textContent.slice(0, 30) }
    }
    if (worst > 75) out.push('سطر القراءة ' + worst + ' حرفًا (' + sample + '…)')
  }
  if (o.lobby && vw >= 1024) {
    const u = [...document.querySelectorAll('.schedule-unit')]
    if (u.length >= 2 && Math.round(u[0].getBoundingClientRect().top) !== Math.round(u[1].getBoundingClientRect().top)) out.push('البهو بعمود واحد على ' + vw + 'px')
  }
  if (o.toc) {
    const land = vw > vh
    const side = shown('.toc-side'), toggle = shown('.toc-toggle')
    if (vw >= 1024 && land && (!side || toggle)) out.push('فهرس الكتيّب ليس جانبيًا في الوضع العرضي')
    if (!land && (side || !toggle)) out.push('فهرس الكتيّب ليس درجًا في الوضع الطولي')
  }
  return { out, bar }
})`
const bars = new Map<string, number>()

const fails: string[] = []
let states = 0
// آخر حالة فُحصت في كل مقاس، لمعرفة أين توقف الاختبار إن توقف
const last = new Map<string, string>()

async function measure(page: Page, size: string, state: string, atBottom = false) {
  states++
  last.set(size, state)
  if (atBottom) {
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await wait(150)
  }
  const out = (await page.evaluate(`${MEASURE}(${atBottom})`)) as string[]
  for (const o of out) fails.push(`${size} · ${state}: ${o}`)
}
type LayoutOpts = Partial<Record<'bar' | 'picker' | 'live' | 'codes' | 'reading' | 'lobby' | 'toc', boolean>>
async function layout(page: Page, size: string, state: string, o: LayoutOpts) {
  const r = (await page.evaluate(`${LAYOUT}(${JSON.stringify(o)})`)) as { out: string[]; bar: number }
  for (const x of r.out) fails.push(`${size} · ${state}: ${x}`)
  if (o.bar && r.bar) bars.set(`${size} · ${state}`, r.bar)
}

const setStore = (page: Page, items: Record<string, unknown>) =>
  page.evaluate(
    (p, it) => {
      localStorage.clear()
      for (const [k, v] of Object.entries(it)) localStorage.setItem(p + k, JSON.stringify(v))
    },
    P,
    items,
  )
const click = (page: Page, sel: string) => page.$eval(sel, (e) => (e as HTMLElement).click())
async function raise(page: Page) {
  await page.waitForSelector('[data-c="raise"]')
  await click(page, '[data-c="resume"], [data-c="raise"]')
  await page.waitForSelector('.shot-bar', { timeout: 4000 })
  await wait(150)
}
const next = async (page: Page, n: number) => {
  for (let i = 0; i < n; i++) await page.$eval('.shot-controls .btn-main', (e) => (e as HTMLElement).click())
  await wait(150)
}
const go = (page: Page, base: string, path: string) => page.goto(base + path, { waitUntil: 'networkidle0' })
// يجيب أول إشارة أيًا كان نوعها، ليظهر «ارجعي للقطة» و«تبليغ عن خطأ»
const answer = (page: Page) =>
  page.evaluate(`(() => {
    const o = document.querySelector('.options .option, .light')
    if (o) return o.click()
    document.querySelectorAll('[data-c="match-right"]').forEach((r) => r.click())
    document.querySelectorAll('.drill-bug .ln-btn').forEach((l) => l.click())
    setTimeout(() => { document.querySelector('.fixes button')?.click(); document.querySelector('.check-btn')?.click() }, 50)
  })()`)

async function runSize(browser: Browser, base: string, [w, h]: [number, number]) {
  const size = `${w}×${h}`
  const ctx = await browser.createBrowserContext()
  const page = await ctx.newPage()
  page.on('pageerror', (e) => !/loop guard/.test((e as Error).message) && fails.push(`${size}: خطأ JavaScript: ${(e as Error).message}`))
  page.on('dialog', (d) => void d.dismiss())
  await page.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
  await go(page, base, '/')
  await setStore(page, { rehearsals: ALL, 'spectator-hint': true })

  await go(page, base, '/')
  await layout(page, size, 'البهو', { lobby: true })
  await measure(page, size, 'البهو', true)
  await go(page, base, '/booklet')
  await layout(page, size, 'الكتيّب', { codes: true, reading: true, toc: true })
  await measure(page, size, 'الكتيّب')
  if (await page.$('.toc-toggle')) {
    const shown = await page.$eval('.toc-toggle', (e) => getComputedStyle(e).display !== 'none')
    if (shown) {
      await click(page, '.toc-toggle')
      await wait(300)
      await measure(page, size, 'درج الفهرس')
      await page.keyboard.press('Escape')
      await wait(200)
    }
  }
  await go(page, base, '/opening')
  await measure(page, size, 'ليلة الافتتاح', true)
  await go(page, base, '/prompter')
  await measure(page, size, 'صندوق الملقّن', true)
  await go(page, base, '/prompter/cloze')
  await measure(page, size, 'أكملي السطر')
  await click(page, '.whisper')
  await wait(150)
  await measure(page, size, 'أكملي السطر بعد همسة', true)
  await go(page, base, '/prompter/whose')
  await measure(page, size, 'لمن هذه الجملة؟')
  await click(page, '.group-btn')
  await wait(150)
  await answer(page)
  await wait(200)
  await measure(page, size, 'لمن هذه الجملة؟ بعد الإجابة', true)
  await go(page, base, '/prompter/rehearsal')
  await measure(page, size, 'بروفة مفتوحة')
  await click(page, 'main .btn-main')
  await wait(200)
  await answer(page)
  await wait(250)
  await measure(page, size, 'بروفة مفتوحة بعد الإجابة', true)
  await setStore(page, { rehearsals: ALL, 'spectator-hint': true, mistakes: { 's18-09': 0, 's07-03': 1 } })
  await go(page, base, '/prompter/mistakes')
  await measure(page, size, 'أخطائي', true)
  for (const s of ['s06', 's07', 's11', 's21']) {
    await go(page, base, `/prompter/code?scene=${s}`)
    await answer(page)
    await wait(250)
    await layout(page, size, `تدريب الأكواد ${s}`, { picker: true, live: true })
    await measure(page, size, `تدريب الأكواد ${s}`, true)
  }

  // المشاهد كلها بوضع «من مقعد المتفرّج»
  await setStore(page, { rehearsals: ALL, 'spectator-hint': true, spectator: true })
  for (const s of SCENES) {
    await go(page, base, `/scene/${s}`)
    // في وضع المتفرّج لا شريط لقطات: الستارة ثم المشهد كاملًا
    await click(page, '[data-c="raise"]')
    await wait(1100)
    await measure(page, size, `${s} كاملًا`, true)
  }

  // لقطة لقطة: ستارة s05 بزر «أكملي»، ومنتصف s05 بأجزائه، وآخر s21
  await setStore(page, { rehearsals: ALL, 'spectator-hint': true })
  await go(page, base, '/scene/s05')
  await measure(page, size, 'ستارة s05')
  await raise(page)
  await next(page, 3)
  await go(page, base, '/scene/s05')
  await page.waitForSelector('[data-c="resume"]')
  await measure(page, size, 'ستارة s05 بزر «أكملي»')
  await raise(page)
  await layout(page, size, 'منتصف s05', { bar: true, codes: true })
  await measure(page, size, 'منتصف s05', true)
  // آخر الجزء ١: أكبر رقم لقطة فيه (خانتان من خانتين)
  for (let i = 0; i < 40 && !(await page.$eval('[data-c="shot-count"]', (e) => /٣٦ من ٣٦/.test(e.textContent ?? ''))); i++) await next(page, 1)
  await layout(page, size, 'آخر الجزء ١ في s05', { bar: true })
  await go(page, base, '/scene/s21')
  await raise(page)
  for (let i = 0; i < 40 && !(await page.$('.scene-end')); i++) await next(page, 1)
  await layout(page, size, 'آخر s21', { bar: true, live: true })
  await measure(page, size, 'آخر s21', true)
  await keyboard(page, size)

  // الورقتان
  await go(page, base, '/prompter/code?scene=s06')
  await click(page, '#drill-b01 .ln-btn:nth-child(6)')
  await wait(80)
  await click(page, '#drill-b01 .fixes button')
  await wait(150)
  await click(page, '#drill-b01 [data-c="back-link"]')
  await page.waitForSelector('dialog.sheet[open]')
  await wait(300)
  await measure(page, size, 'ورقة «ارجعي للقطة»')
  await click(page, 'dialog.sheet [data-c="report-btn"]')
  await page.waitForSelector('dialog.report-sheet[open]')
  await wait(300)
  await measure(page, size, 'الورقتان معًا')
  await page.keyboard.press('Escape')
  await wait(200)
  await page.keyboard.press('Escape')
  await wait(200)
  await click(page, '#drill-b01 [data-c="report-btn"]')
  await page.waitForSelector('dialog.report-sheet[open]')
  await wait(300)
  await measure(page, size, 'ورقة التبليغ')
  await page.keyboard.press('Escape')
  await ctx.close()
}

// الكيبورد (على اللمس): التركيز في المحرر يخفي شريط اللقطات، وcheckbox لا يخفيه، والنقرة الأولى على «تلميح»
// تحت المحرر والتركيز فيه تعمل ولا تضيع بعودة الشريط أو تحرك الصفحة
async function keyboard(page: Page, size: string) {
  const ta = '#drill-l21 textarea'
  await page.$eval(ta, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await wait(150)
  const box = await page.$eval(ta, (e) => { const r = e.getBoundingClientRect(); return { x: r.left + 20, y: r.top + 20 } })
  await page.touchscreen.tap(box.x, box.y)
  await wait(200)
  const hidden = await page.evaluate(() => { const b = document.querySelector('.shot-bar'); return !b || getComputedStyle(b).display === 'none' || getComputedStyle(b).visibility === 'hidden' })
  if (!hidden) fails.push(`${size} · الكيبورد: شريط اللقطات ظاهر والتركيز في المحرر`)
  const hint = await page.$eval('#drill-l21 .live-actions .btn[aria-expanded]', (e) => { e.scrollIntoView({ block: 'nearest', behavior: 'instant' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  await page.touchscreen.tap(hint.x, hint.y)
  await wait(250)
  if (!(await page.$('#drill-l21 .live-hint'))) fails.push(`${size} · الكيبورد: النقرة الأولى على «تلميح» والتركيز في المحرر لم تعمل`)
  states++
}

// التدوير وسط مشهد وبروفة وتمرين: لا يضيع شيء، واللقطة الحالية ظاهرة
async function rotation(browser: Browser, base: string, a: [number, number]) {
  const b: [number, number] = [a[1], a[0]]
  const tag = `${a.join('×')} ← ${b.join('×')}`
  const ctx = await browser.createBrowserContext()
  const page = await ctx.newPage()
  const vp = (s: [number, number]) => page.setViewport({ width: s[0], height: s[1], isMobile: true, hasTouch: true })
  await vp(a)
  await go(page, base, '/')
  await setStore(page, { rehearsals: ALL, 'spectator-hint': true })
  // مشهد
  await go(page, base, '/scene/s05')
  await raise(page)
  await next(page, 8)
  const before = await page.$eval('[data-c="shot-count"]', (e) => e.textContent)
  for (const s of [b, a, b]) {
    await vp(s)
    await wait(500)
    const after = await page.$eval('[data-c="shot-count"]', (e) => e.textContent)
    const inView = await page.evaluate(() => {
      const el = document.querySelector('.shot.is-now, [data-shot].is-now')
      if (!el) return false
      const r = el.getBoundingClientRect()
      return r.bottom > 0 && r.top < innerHeight
    })
    if (after !== before) fails.push(`تدوير ${tag}: المشهد تغيّرت لقطته (${before} ← ${after})`)
    if (!inView) fails.push(`تدوير ${tag}: اللقطة الحالية ليست في مجال النظر بعد ${s.join('×')}`)
  }
  // بروفة: الإشارة نفسها والإجابة باقية
  await vp(a)
  await go(page, base, '/prompter/rehearsal')
  await click(page, 'main .btn-main')
  await wait(200)
  await answer(page)
  await wait(250)
  const CUE = '[data-c="cue"], [data-c="whose"], [data-c="drill-bug"], [data-c="drill-parsons"]'
  const cue = await page.$eval(CUE, (e) => e.getAttribute('data-id'))
  await vp(b)
  await wait(400)
  const cue2 = await page.$eval(CUE, (e) => e.getAttribute('data-id')).catch(() => '')
  if (cue !== cue2 || !(await page.$('[data-c="feedback"]'))) fails.push(`تدوير ${tag}: البروفة لم تبقَ كما هي`)
  // تمرين: نص المحرر باقٍ
  await vp(a)
  await go(page, base, '/prompter/code?scene=s21')
  await page.$eval('#drill-l21 textarea', (el) => {
    const ta = el as HTMLTextAreaElement
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(ta, 'var i = 0;')
    ta.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await vp(b)
  await wait(400)
  const code = await page.$eval('#drill-l21 textarea', (e) => (e as HTMLTextAreaElement).value)
  if (code !== 'var i = 0;') fails.push(`تدوير ${tag}: نص المحرر تغيّر`)
  states += 3
  await ctx.close()
}

// تغيّر الارتفاع وحده (شريط عنوان Safari يختفي ويعود أثناء التمرير) لا يحرّك الصفحة بالطالبة وهي تراجع لقطة سابقة،
// والتدوير بعده ما زال يُظهر اللقطة الحالية
async function heightOnly(browser: Browser, base: string) {
  const tag = 'تغيّر الارتفاع وحده'
  const ctx = await browser.createBrowserContext()
  const page = await ctx.newPage()
  const vp = (w: number, h: number) => page.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
  await vp(390, 664)
  await go(page, base, '/')
  await setStore(page, { rehearsals: ALL, 'spectator-hint': true })
  await go(page, base, '/scene/s01')
  await raise(page)
  await next(page, 12)
  await wait(800)
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }))
  await wait(200)
  for (const h of [744, 664, 744]) {
    await vp(390, h)
    await wait(500)
    const y = await page.evaluate(() => Math.round(scrollY))
    if (y !== 300) fails.push(`${tag} 390×${h}: الصفحة تحركت (scrollY من 300 إلى ${y})`)
  }
  await vp(744, 390)
  await wait(500)
  const inView = await page.evaluate(() => {
    const el = document.querySelector('[data-shot].is-now')
    if (!el) return false
    const r = el.getBoundingClientRect()
    return r.bottom > 0 && r.top < innerHeight
  })
  if (!inView) fails.push(`${tag}: اللقطة الحالية ليست في مجال النظر بعد التدوير إلى 744×390`)
  states += 2
  await ctx.close()
}

async function main() {
  const exe = CANDIDATES.find((p) => existsSync(p))
  if (!exe) throw new Error('لا يوجد Chrome أو Edge. ضعي مسار المتصفح في BROWSER.')
  const server = await preview({ root, preview: { port: 4381, strictPort: false }, logLevel: 'silent' })
  const base = server.resolvedUrls!.local[0].replace(/\/$/, '')
  // متصفح مستقل لكل مقاس: لو توقف في مقاس لا يسقط معه الباقي. وعلى ويندوز قد يبقى ملف قفل الملف الشخصي
  // للمتصفح لحظة بعد الإغلاق، فلا يُفشل ذلك الاختبار
  const withBrowser = async (label: string, fn: (b: Browser) => Promise<void>) => {
    const browser = await puppeteer.launch({ executablePath: exe!, headless: true, args: ['--host-resolver-rules=MAP x.com 127.0.0.1'] })
    try {
      await fn(browser)
      console.log(`✓ ${label}`)
    } catch (e) {
      fails.push(`${label}: توقف الاختبار بعد «${last.get(label) ?? 'البداية'}»: ${(e as Error).message.split('\n')[0]}`)
    } finally {
      await browser.close().catch(() => {})
    }
  }
  const t0 = Date.now()
  try {
    // مقاسان في الوقت نفسه
    const queue = [...SIZES]
    await Promise.all(
      [0, 1].map(async () => {
        for (let s = queue.shift(); s; s = queue.shift()) {
          const size = s
          await withBrowser(size.join('×'), (b) => runSize(b, base, size))
        }
      }),
    )
    for (const a of [
      [390, 844],
      [820, 1180],
    ] as [number, number][])
      await withBrowser(`تدوير ${a.join('×')}`, (b) => rotation(b, base, a))
    await withBrowser('تغيّر الارتفاع وحده', (b) => heightOnly(b, base))
  } finally {
    await new Promise<void>((r) => server.httpServer.close(() => r()))
  }
  const secs = Math.round((Date.now() - t0) / 1000)
  console.log('\nارتفاع شريط اللقطات:')
  for (const [k, v] of [...bars].sort()) console.log(`  ${k}: ${v}px`)
  if (fails.length) {
    // تجميع: كل مشكلة مرة واحدة مع المقاسات والحالات التي ظهرت فيها
    const groups = new Map<string, string[]>()
    for (const f of fails) {
      const [where, what] = f.includes(': ') ? [f.slice(0, f.indexOf(': ')), f.slice(f.indexOf(': ') + 2)] : ['', f]
      groups.set(what, [...(groups.get(what) ?? []), where])
    }
    console.error(`\n✗ test:screens فشل: ${fails.length} في ${states} حالة (${secs} ثانية)`)
    for (const [what, where] of groups) console.error(`  - ${what}\n      ${where.slice(0, 4).join(' | ')}${where.length > 4 ? ` … (${where.length})` : ''}`)
    process.exit(1)
  }
  console.log(`\n✓ test:screens: ${states} حالة على ${SIZES.length} مقاسات، والتدوير، بلا مشكلة (${secs} ثانية).`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
