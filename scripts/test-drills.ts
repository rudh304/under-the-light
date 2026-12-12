// npm run test:drills
// اختبار حلول «الخشبة الحية» في متصفح حقيقي: لكل تمرين live يضع solution في المحرر كما هو،
// وينتظر أن تتحقق كل شروطه. ويتأكد أن start وحده لا يحقق كل الشروط، وأن «اعرضي الحل» يضع الحل كما هو.
// يحتاج متصفح Chrome أو Edge على الجهاز (أو مساره في BROWSER). لا يعمل في Vercel.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { preview } from 'vite'
import puppeteer, { type Page } from 'puppeteer-core'
import { root } from './build-content'
import type { Drills, Live } from '../src/drills/types'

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

async function main() {
  const exe = CANDIDATES.find((p) => existsSync(p))
  if (!exe) throw new Error('لا يوجد Chrome أو Edge. ضعي مسار المتصفح في BROWSER.')
  const server = await preview({ root, preview: { port: 4319, strictPort: false }, logLevel: 'silent' })
  const base = server.resolvedUrls!.local[0].replace(/\/$/, '')
  const browser = await puppeteer.launch({ executablePath: exe, headless: true })
  const fails: string[] = []
  const rows: string[] = []
  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 1280, height: 900 })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push((e as Error).message))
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
