// npm run test:drills
// اختبار حلول «الخشبة الحية» في متصفح حقيقي: لكل تمرين live يضع solution في المحرر كما هو،
// وينتظر أن تتحقق كل شروطه. ويتأكد أن start وحده لا يحقق كل الشروط، وأن «اعرضي الحل» يضع الحل كما هو.
// وحارس الحلقات: تحويل الكود (حالات محددة)، ثم في المتصفح حلقات لا تنتهي في l21 لا تجمّد الصفحة، والعدّ يبدأ من الصفر مع كل حدث.
// يحتاج متصفح Chrome أو Edge على الجهاز (أو مساره في BROWSER). لا يعمل في Vercel.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { preview } from 'vite'
import puppeteer, { type Page } from 'puppeteer-core'
import { root } from './build-content'
import type { Drills, Live } from '../src/drills/types'
import { guardJs, LOOP_MSG, viewDoc } from '../src/drills/guard'

const CANDIDATES = [
  process.env.BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter((p): p is string => !!p)

const SETTLE = 4000 // أقصى انتظار لتحقق الشروط بعد التعديل (الفحص بعد 400ms)

// تحويل الحارس: الشرط وحده يتغير، وما لا يُحرس يبقى كما كتبته الطالبة
const GUARD_CASES: [string, string][] = [
  ['while (i <= 5) {}', 'while (__utg() && (i <= 5)) {}'],
  ['do { i++ } while (i < 3);', 'do { i++ } while (__utg() && (i < 3));'],
  ['for (i = 0; i <= 5; i++) {}', 'for (i = 0;__utg() && ( i <= 5); i++) {}'],
  ['for (;;) {}', 'for (;__utg();) {}'],
  ['for (i = 0; ; i++) {}', 'for (i = 0;__utg() ; i++) {}'],
  ['for (i = 0, i <= 5, i++) {}', 'for (i = 0, i <= 5, i++) {}'],
  ['for (var k in obj) {}', 'for (var k in obj) {}'],
  ['for (const v of arr) {}', 'for (const v of arr) {}'],
  // while وfor داخل نص وتعليق وتعبير نمطي وخاصية: لا تُحرس
  ['document.write("while (true) for (;;)"); // while (1)\n/* for (;;) */ var r = /while(/g; x.for = 1', 'document.write("while (true) for (;;)"); // while (1)\n/* for (;;) */ var r = /while(/g; x.for = 1'],
  ['while /* c */ (x) y()', 'while /* c */ (__utg() && (x)) y()'],
]

const drills = JSON.parse(readFileSync(join(root, 'src', 'data', 'drills.json'), 'utf8')) as Drills

async function conditions(page: Page, id: string) {
  return page.$$eval(`#drill-${id} [data-c="condition"]`, (els) => els.map((e) => e.classList.contains('is-ok')))
}

// يكتب في المحرر كما تكتب المستخدمة (حدث input يصل إلى React)
async function typeInto(page: Page, id: string, value: string) {
  await page.$eval(
    `#drill-${id} textarea`,
    (el, v) => {
      const ta = el as HTMLTextAreaElement
      const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!
      set.call(ta, v)
      ta.dispatchEvent(new Event('input', { bubbles: true }))
    },
    value,
  )
}

async function waitAll(page: Page, id: string, want: boolean) {
  const t0 = Date.now()
  let last: boolean[] = []
  while (Date.now() - t0 < SETTLE) {
    last = await conditions(page, id)
    if (want ? last.every(Boolean) : !last.every(Boolean)) return { ok: true, last }
    await new Promise((r) => setTimeout(r, 150))
  }
  return { ok: false, last }
}

// حلقات لا تنتهي في الخشبة الحية: الرسالة تظهر، والصفحة لا تتجمد، ثم الحل الصحيح يحقق الشروط خلال ثانيتين
const LOOPS = [
  `<!DOCTYPE html>
<html>
<body>
<script type="text/javascript">
var i = 0;
while (i <= 5)
 {
 document.write ("The number is " + i);
 document.write ("<br>");
 }
</script>
</body>
</html>`,
  `<!DOCTYPE html>
<html>
<body>
<script type="text/javascript">
var i = 0;
while (i <= 5) {}
</script>
</body>
</html>`,
  `<!DOCTYPE html>
<html>
<body>
<script type="text/javascript">
for (;;) {}
</script>
</body>
</html>`,
  `<!DOCTYPE html>
<html>
<body>
<script type="text/javascript">
for (i = 0; ; i++) { document.write ("The number is " + i); }
</script>
</body>
</html>`,
]
const GUARD_SETTLE = 2000

async function loopTests(page: Page, base: string, fails: string[], rows: string[]) {
  const d = drills.live.find((x) => x.id === 'l21')!
  await page.goto(`${base}/prompter/code?scene=${d.scene}`, { waitUntil: 'networkidle0' })
  const msg = () => page.$eval(`#drill-${d.id} [data-c="loop-stop"]`, (e) => e.textContent ?? '')
  for (const [k, code] of LOOPS.entries()) {
    await typeInto(page, d.id, code)
    // الرسالة السابقة تُمسح مع التعديل، فما يظهر بعده من هذا الكود
    if (await msg()) fails.push(`حلقة ${k + 1}: بقيت رسالة الكود السابق بعد التعديل`)
    const t0 = Date.now()
    let shown = ''
    while (Date.now() - t0 < GUARD_SETTLE + 400) {
      shown = await msg()
      if (shown) break
      await new Promise((r) => setTimeout(r, 100))
    }
    // الصفحة تستجيب: تقييم بسيط يعود سريعًا
    const r0 = Date.now()
    await page.evaluate(() => 1)
    const lag = Date.now() - r0
    rows.push(`حلقة ${k + 1}: الرسالة بعد ${Date.now() - t0}ms · استجابة الصفحة ${lag}ms`)
    if (shown !== LOOP_MSG) fails.push(`حلقة لا تنتهي ${k + 1}: لم تظهر «${LOOP_MSG}»`)
    if (lag > 500) fails.push(`حلقة لا تنتهي ${k + 1}: الصفحة لم تستجب إلا بعد ${lag}ms`)
  }
  await typeInto(page, d.id, d.solution)
  const t0 = Date.now()
  let ok = false
  while (Date.now() - t0 < GUARD_SETTLE) {
    if ((await conditions(page, d.id)).every(Boolean)) {
      ok = true
      break
    }
    await new Promise((r) => setTimeout(r, 100))
  }
  rows.push(`الحل بعد الحلقات: ${ok ? `تحققت الشروط بعد ${Date.now() - t0}ms` : 'لم تتحقق'}`)
  if (!ok) fails.push(`l21: الحل الصحيح بعد الحلقات لم يحقق الشروط خلال ${GUARD_SETTLE}ms`)
  if (await msg()) fails.push('l21: بقيت رسالة الحلقة بعد الحل الصحيح')

  // العدّ يبدأ من الصفر مع كل حدث، وإذا توقف الحارس يبقى مغلقًا في الصفحة نفسها
  const ev = await page.browser().newPage()
  await ev.setContent(
    viewDoc(
      '<!DOCTYPE html><html><body><button id="a" onclick="window.d = 0; var k = 0; while (k < 6000) k++; window.d = k;">a</button>' +
        '<button id="b" onclick="while (true) {}">b</button><script>var j = 0; while (j < 6000) j++;</script></body></html>',
      'ev',
    ),
  )
  const click = async (id: string) => {
    await ev.click(`#${id}`)
    await new Promise((r) => setTimeout(r, 50))
    return ev.evaluate(() => ({ d: (window as unknown as { d?: number }).d, t: !!(window as unknown as { __utgTripped?: boolean }).__utgTripped }))
  }
  const a1 = await click('a')
  const a2 = await click('a')
  if (a1.d !== 6000 || a2.d !== 6000 || a2.t) fails.push(`الحارس: العدّ لا يبدأ من الصفر مع كل نقرة (${JSON.stringify([a1, a2])})`)
  const b = await click('b')
  if (!b.t) fails.push('الحارس: حلقة while (true) في حدث النقر لم تتوقف')
  const a3 = await click('a')
  if (a3.d !== 0) fails.push('الحارس: بعد التوقف لم يبق مغلقًا (حلقة صغيرة اكتملت)')
  rows.push(`الأحداث: نقرتان ${a1.d}/${a2.d} · بعد while (true) مغلق: ${a3.d === 0 ? 'نعم' : 'لا'}`)
  await ev.close()
}

async function main() {
  const fails: string[] = []
  const rows: string[] = []
  for (const [src, want] of GUARD_CASES) {
    const got = guardJs(src)
    if (got !== want) fails.push(`guardJs: ${JSON.stringify(src)}
      ← ${JSON.stringify(got)}
      المتوقع ${JSON.stringify(want)}`)
  }
  rows.push(`تحويل الحارس: ${GUARD_CASES.length} حالة`)
  const exe = CANDIDATES.find((p) => existsSync(p))
  if (!exe) throw new Error('لا يوجد Chrome أو Edge. ضعي مسار المتصفح في BROWSER.')
  const server = await preview({ root, preview: { port: 4319, strictPort: false }, logLevel: 'silent' })
  const base = server.resolvedUrls!.local[0].replace(/\/$/, '')
  const browser = await puppeteer.launch({ executablePath: exe, headless: true })
  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 1280, height: 900 })
    const errors: string[] = []
    // توقف الحارس خطأ مقصود داخل إطار الخشبة، لا خطأ في الصفحة
    page.on('pageerror', (e) => !/loop guard/.test((e as Error).message) && errors.push((e as Error).message))
    // نافذة حقيقية من إطار «العرض» لا تُوقف الاختبار
    page.on('dialog', (d) => void d.dismiss())

    const byScene = new Map<string, Live[]>()
    for (const d of drills.live) byScene.set(d.scene, [...(byScene.get(d.scene) ?? []), d])

    for (const [scene, list] of byScene) {
      await page.goto(`${base}/prompter/code?scene=${scene}`, { waitUntil: 'networkidle0' })
      for (const d of list) {
        // 1) start وحده لا يحقق كل الشروط
        const start = await waitAll(page, d.id, false)
        if (!start.ok) fails.push(`${d.id}: كود البداية يحقق كل الشروط`)

        // 2) الحل في المحرر كما هو: كل الشروط تتحقق
        await typeInto(page, d.id, d.solution)
        const sol = await waitAll(page, d.id, true)
        const passed = sol.last.filter(Boolean).length
        rows.push(`${d.id} ${scene}  ${passed}/${d.checks.length}  ${sol.ok ? '✓' : '✗'}`)
        if (!sol.ok) {
          const missed = d.checks.filter((_, i) => !sol.last[i]).map((c) => JSON.stringify(c))
          fails.push(`${d.id}: الحل لا يحقق: ${missed.join(' · ')}`)
        }
        const curtain = await page.$eval(`#drill-${d.id} [data-c="drill-live"]`, (e) => e.getAttribute('data-passed'))
        if (sol.ok && curtain !== 'true') fails.push(`${d.id}: لم تظهر «رُفعت الستارة»`)

        // 3) «اعرضي الحل» يضع الحل كما هو
        await typeInto(page, d.id, d.start)
        await page.click(`#drill-${d.id} [data-c="show-solution"]`)
        const value = await page.$eval(`#drill-${d.id} textarea`, (e) => (e as HTMLTextAreaElement).value)
        if (value !== d.solution) fails.push(`${d.id}: «اعرضي الحل» لم يضع الحل كما هو`)
      }
    }
    await loopTests(page, base, fails, rows)
    if (errors.length) fails.push(`أخطاء في الصفحة: ${errors.join(' | ')}`)
  } finally {
    await browser.close()
    await new Promise<void>((r) => server.httpServer.close(() => r()))
  }

  console.log('التمرين المشهد  الشروط المتحققة')
  for (const r of rows) console.log(r)
  if (fails.length) {
    console.error(`\n✗ test:drills فشل (${fails.length}):`)
    for (const f of fails) console.error(`  - ${f}`)
    process.exit(1)
  }
  console.log(`\n✓ test:drills: حلول ${drills.live.length} تمرينًا تحقق كل شروطها، وكود البداية لا يحققها كلها.`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
