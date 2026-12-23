// npm run test:keys
// لوحة المفاتيح والسجل في متصفح حقيقي (360×740): الأسهم والمسافة وTab وEsc في المشهد، وحفظ أبعد لقطة،
// وأجزاء المشهد 5، وورقة «ارجعي للقطة» (الإغلاق مرة واحدة، زر الرجوع وللأمام، تحديث الصفحة، ?scene=)،
// وتمارين الأكواد وأسئلة الترتيب والمطابقة باللوحة وحدها.
// يحتاج متصفح Chrome أو Edge على الجهاز (أو مساره في BROWSER).
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { preview } from 'vite'
import puppeteer, { type Page } from 'puppeteer-core'
import { root } from './build-content'
import type { Prompter } from '../src/prompter/types'
import type { Booklet } from '../src/content/types'
import { hasIntro } from '../src/components/SceneView'
import { partsOf } from '../src/theater/parts'
import { buildShots } from '../src/theater/shots'

const CANDIDATES = [
  process.env.BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter((p): p is string => !!p)

const P = 'under-the-light:'
const ar = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])
// أعداد لقطات الأجزاء من البيانات (تتغير مع المحتوى)
const booklet = JSON.parse(readFileSync(join(root, 'src', 'data', 'booklet.json'), 'utf8')) as Booklet
const partSizes = (id: string) => {
  for (const u of booklet.units)
    for (const [i, s] of u.scenes.entries()) if (s.id === id) return partsOf(s, buildShots(s, i === 0 && hasIntro(u)))!.map((p) => p.end - p.start + 1)
  throw new Error(id)
}
const S5 = partSizes('s05')
const prompter = JSON.parse(readFileSync(join(root, 'src', 'data', 'prompter.json'), 'utf8')) as Prompter
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const fails: string[] = []
const log: string[] = []
const check = (ok: boolean, what: string, got?: unknown) => {
  log.push(`${ok ? '✓' : '✗'} ${what}${ok || got === undefined ? '' : ` (${JSON.stringify(got)})`}`)
  if (!ok) fails.push(`${what}${got === undefined ? '' : `: ${JSON.stringify(got)}`}`)
}

const count = (page: Page) => page.$eval('[data-c="shot-count"]', (e) => e.textContent ?? '').catch(() => '')
const idx = (page: Page) => page.evaluate(() => (history.state as { idx?: number } | null)?.idx ?? -1)
const sheetOpen = (page: Page) => page.evaluate(() => !!document.querySelector('dialog.sheet[open]'))
const active = (page: Page) =>
  page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null
    return {
      c: a?.dataset.c ?? '',
      text: (a?.textContent ?? '').trim().slice(0, 40),
      label: a?.getAttribute('aria-label') ?? '',
      tag: a?.tagName ?? '',
      inSheet: !!a?.closest('dialog.sheet'),
      inReport: !!a?.closest('dialog.report-sheet'),
    }
  })
const press = async (page: Page, key: Parameters<Page['keyboard']['press']>[0], n = 1) => {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press(key)
    await wait(60)
  }
}
// Tab حتى يصل التركيز إلى عنصر يطابق المحدد (الوصول باللوحة وحدها)
async function tabTo(page: Page, sel: string, max = 120) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate((s) => !!document.activeElement?.matches(s), sel)) return true
    await page.keyboard.press('Tab')
  }
  return page.evaluate((s) => !!document.activeElement?.matches(s), sel)
}
async function raise(page: Page) {
  await page.keyboard.press('Enter')
  await page.waitForSelector('.shot-bar', { timeout: 4000 })
  await wait(200)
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
const passed = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, { best: 5, passed: true }]))

// يجيب «خطأ في البروفة» بالنقر ليظهر «ارجعي للقطة»
async function answerBug(page: Page, id: string, line: number) {
  // نقر DOM مباشر: هذا تجهيز لا اختبار، والشريط الثابت قد يغطي السطر
  await page.$eval(`#drill-${id} .ln-btn:nth-child(${line + 1})`, (e) => (e as HTMLElement).click())
  await page.waitForSelector(`#drill-${id} .fixes button`, { timeout: 3000 })
  await page.$eval(`#drill-${id} .fixes button`, (e) => (e as HTMLElement).click())
  await page.waitForSelector(`#drill-${id} [data-c="back-link"]`, { timeout: 3000 })
}
async function openSheetFrom(page: Page, sel: string) {
  await page.$eval(sel, (e) => (e as HTMLElement).focus())
  await page.keyboard.press('Enter')
  await page.waitForSelector('dialog.sheet[open]', { timeout: 2000 }).catch(() => {})
  await wait(150)
}

async function sceneKeys(page: Page, base: string) {
  await page.goto(`${base}/`, { waitUntil: 'networkidle0' })
  await setStore(page, {})
  await page.goto(`${base}/scene/s01`, { waitUntil: 'networkidle0' })
  await wait(200)
  check((await active(page)).c === 'raise', 'الستارة: التركيز على «ارفعي الستارة»', await active(page))
  await raise(page)
  check((await count(page)).startsWith('اللقطة ١ من'), 'المشهد يبدأ من اللقطة ١', await count(page))
  await press(page, 'ArrowLeft')
  check((await count(page)).startsWith('اللقطة ٢ '), '← للتالي', await count(page))
  await press(page, 'Space')
  check((await count(page)).startsWith('اللقطة ٣ '), 'المسافة للتالي', await count(page))
  await press(page, 'ArrowRight')
  check((await count(page)).startsWith('اللقطة ٢ '), '→ للسابق', await count(page))
  await page.keyboard.down('Shift')
  await press(page, 'Space')
  await page.keyboard.up('Shift')
  check((await count(page)).startsWith('اللقطة ١ '), 'Shift+المسافة للسابق', await count(page))
  const reached = await tabTo(page, '.shot-controls .btn-main')
  check(reached, 'Tab يصل إلى «التالي»')
  await press(page, 'Space')
  check((await count(page)).startsWith('اللقطة ٢ '), 'المسافة على زر «التالي» تتقدم لقطة واحدة', await count(page))

  // أبعد لقطة: 5، ثم الرجوع لا ينقصها
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await press(page, 'ArrowLeft', 3)
  await press(page, 'ArrowRight', 2)
  await page.reload({ waitUntil: 'networkidle0' })
  await wait(200)
  const a1 = await active(page)
  check(a1.c === 'resume' && a1.text === 'أكملي من اللقطة ٥', 'بعد التحديث: «أكملي من اللقطة ٥» رئيسي وعليه التركيز (الرجوع لم ينقصه)', a1)
  await press(page, 'Tab')
  check((await active(page)).c === 'raise', 'Tab إلى «ارفعي الستارة» تحته', await active(page))
  await raise(page)
  check((await count(page)).startsWith('اللقطة ١ '), '«ارفعي الستارة» من البداية', await count(page))
  await page.reload({ waitUntil: 'networkidle0' })
  await wait(200)
  check((await active(page)).text === 'أكملي من اللقطة ٥', '«ارفعي الستارة» لم يمسح الموضع', await active(page))
  await raise(page)
  check((await count(page)).startsWith('اللقطة ٥ '), '«أكملي» يعود إلى اللقطة ٥', await count(page))
}

async function partsKeys(page: Page, base: string) {
  await setStore(page, { rehearsals: passed(['s01', 's02', 's03', 's04']) })
  await page.goto(`${base}/scene/s05`, { waitUntil: 'networkidle0' })
  await wait(200)
  await raise(page)
  check((await count(page)) === `الجزء ١ من ٤ · اللقطة ١ من ${ar(S5[0])}`, 'المشهد ٥: العدّاد للجزء', await count(page))
  const secs = () => page.$$eval('.stage .sec-num', (els) => els.map((e) => e.textContent))
  const seats = () => page.$$eval('.seats .seat', (els) => els.length)
  check((await seats()) === S5[0], 'المقاعد للجزء وحده', await seats())
  check(await tabTo(page, '.part-btn:nth-child(3)'), 'Tab يصل إلى زر الجزء ٣')
  await press(page, 'Enter')
  check((await count(page)) === `الجزء ٣ من ٤ · اللقطة ١ من ${ar(S5[2])}`, 'زر الجزء ٣', await count(page))
  check((await secs()).join() === '4.5', 'الجزء ٣ يعرض أقسامه وحدها', await secs())
  await page.reload({ waitUntil: 'networkidle0' })
  await wait(200)
  check(!(await page.$('[data-c="resume"]')), 'القفز إلى جزء لاحق لا يُحتسب قبل «التالي»')
  await raise(page)
  await tabTo(page, '.part-btn:nth-child(3)')
  await press(page, 'Enter')
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await press(page, 'ArrowLeft', 3)
  check((await count(page)) === `الجزء ٣ من ٤ · اللقطة ٤ من ${ar(S5[2])}`, 'التالي داخل الجزء ٣', await count(page))
  await tabTo(page, '.part-btn:nth-child(1)')
  await press(page, 'Enter')
  check((await count(page)) === `الجزء ١ من ٤ · اللقطة ١ من ${ar(S5[0])}`, 'الجزء ١ زارته في هذه الزيارة عند لقطته الأولى: يعود إليها', await count(page))
  await tabTo(page, '.part-btn:nth-child(3)')
  await press(page, 'Enter')
  check((await count(page)) === `الجزء ٣ من ٤ · اللقطة ٤ من ${ar(S5[2])}`, 'العودة إلى الجزء ٣ تجد مكانها لا أوله', await count(page))
  await page.reload({ waitUntil: 'networkidle0' })
  await wait(200)
  const r = await active(page)
  check(r.c === 'resume' && r.text === 'أكملي من الجزء ٣، اللقطة ٤', '«أكملي من الجزء ٣، اللقطة ٤» (الرجوع إلى الجزء ١ لم يغيّره)', r)
  await raise(page)
  check((await count(page)) === `الجزء ٣ من ٤ · اللقطة ٤ من ${ar(S5[2])}`, '«أكملي» في المشهد ٥', await count(page))
  // زيارة جديدة: الجزء ١ قبل أبعد لقطة ولم تزره بعد، فيظهر كاملًا
  await tabTo(page, '.part-btn:nth-child(1)')
  await press(page, 'Enter')
  check((await count(page)) === `الجزء ١ من ٤ · اللقطة ${ar(S5[0])} من ${ar(S5[0])}`, 'زيارة جديدة: جزء سابق يظهر كاملًا', await count(page))
  check((await page.$eval('.shot-controls .btn-main', (e) => e.textContent)) === 'الجزء التالي', 'آخر الجزء: «الجزء التالي»')
  await tabTo(page, '.part-btn:nth-child(4)')
  await press(page, 'Enter')
  check((await count(page)) === `الجزء ٤ من ٤ · اللقطة ١ من ${ar(S5[3])}`, 'جزء لاحق يبدأ من أوله', await count(page))
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await press(page, 'ArrowRight')
  check((await count(page)) === `الجزء ٣ من ٤ · اللقطة ${ar(S5[2])} من ${ar(S5[2])}`, '«السابق» من أول الجزء إلى آخر الذي قبله', await count(page))
  await press(page, 'ArrowLeft')
  check((await count(page)) === `الجزء ٤ من ٤ · اللقطة ١ من ${ar(S5[3])}`, '← في آخر الجزء ينتقل إلى الجزء التالي', await count(page))
}

// أبعد لقطة في آخر جزء، ثم تحديث و«ارفعي الستارة» من البداية: التقدم يبدأ كل جزء من أوله (إلا ما زارته في هذه الزيارة)،
// وأزرار الأجزاء وحدها تعرض الجزء المقروء كاملًا، والموضع المحفوظ لا ينقص
async function partsFromStart(page: Page, base: string, sid: string, before: string[], sizes: number[]) {
  const m = sizes.length
  const at = (p: number, i: number) => `الجزء ${ar(p)} من ${ar(m)} · اللقطة ${ar(i)} من ${ar(sizes[p - 1])}`
  const blur = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await setStore(page, { rehearsals: passed(before) })
  await page.goto(`${base}/scene/${sid}`, { waitUntil: 'networkidle0' })
  await wait(200)
  await raise(page)
  await tabTo(page, `.part-btn:nth-child(${m})`)
  await press(page, 'Enter')
  await blur()
  await press(page, 'ArrowLeft')
  check((await count(page)) === at(m, 2), `${sid}: أبعد لقطة في الجزء الأخير`, await count(page))
  await page.reload({ waitUntil: 'networkidle0' })
  await wait(200)
  await press(page, 'Tab')
  check((await active(page)).c === 'raise', `${sid}: Tab إلى «ارفعي الستارة»`, await active(page))
  await raise(page)
  await blur()
  await press(page, 'ArrowLeft', sizes[0] - 1)
  check((await count(page)) === at(1, sizes[0]) && (await page.$eval('.shot-controls .btn-main', (e) => e.textContent)) === 'الجزء التالي', `${sid}: آخر الجزء ١`, await count(page))
  // السهم
  await press(page, 'ArrowLeft')
  check((await count(page)) === at(2, 1), `${sid}: السهم من آخر الجزء ١ إلى أول الجزء ٢`, await count(page))
  // المسافة حتى آخر الجزء ٢، ثم زر «الجزء التالي»
  await press(page, 'Space', sizes[1] - 1)
  check((await count(page)) === at(2, sizes[1]), `${sid}: المسافة حتى آخر الجزء ٢`, await count(page))
  await tabTo(page, '.shot-controls .btn-main')
  await press(page, 'Enter')
  check((await count(page)) === at(3, 1), `${sid}: زر «الجزء التالي» إلى أول الجزء ٣`, await count(page))
  if (m > 3) {
    // النقر على اللقطة الحالية في آخر الجزء ٣
    await blur()
    await press(page, 'ArrowLeft', sizes[2] - 1)
    await page.$eval(`[data-shot].is-now`, (e) => (e as HTMLElement).click())
    await wait(100)
    check((await count(page)) === at(4, 1), `${sid}: النقر على اللقطة من آخر الجزء ٣ إلى أول الجزء ٤`, await count(page))
  }
  // جزء زارته في هذه الزيارة: «الجزء التالي» يعود إلى مكانها فيه
  await blur()
  await press(page, 'ArrowLeft', 2)
  const here = m // الجزء الحالي الآن
  check((await count(page)) === at(here, 3), `${sid}: اللقطة ٣ في الجزء ${here}`, await count(page))
  await tabTo(page, `.part-btn:nth-child(${here - 1})`)
  await press(page, 'Enter')
  check((await count(page)) === at(here - 1, sizes[here - 2]), `${sid}: زر الجزء ${here - 1} يعود إلى مكانها فيه`, await count(page))
  await blur()
  await press(page, 'ArrowLeft')
  check((await count(page)) === at(here, 3), `${sid}: «الجزء التالي» إلى جزء زارته يعود إلى مكانها`, await count(page))
  // الموضع المحفوظ لم ينقص، وأزرار الأجزاء تعرض الجزء المقروء كاملًا في زيارة جديدة
  await page.reload({ waitUntil: 'networkidle0' })
  await wait(200)
  const r = await active(page)
  check(r.c === 'resume' && r.text === `أكملي من الجزء ${ar(m)}، اللقطة ${ar(here === m ? 3 : 2)}`, `${sid}: الموضع المحفوظ لم ينقص`, r)
  await press(page, 'Tab')
  await raise(page)
  await tabTo(page, `.part-btn:nth-child(${m - 1})`)
  await press(page, 'Enter')
  check((await count(page)) === at(m - 1, sizes[m - 2]), `${sid}: زر جزء مقروء يعرضه كاملًا`, await count(page))
}

async function sheetKeys(page: Page, base: string) {
  const store = { rehearsals: passed(['s01', 's02', 's03', 's04', 's05']) }
  await page.goto(`${base}/`, { waitUntil: 'networkidle0' })
  await setStore(page, store)
  await page.goto(`${base}/scene/s06`, { waitUntil: 'networkidle0' })
  await wait(200)
  await raise(page)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  for (let i = 0; i < 60 && !(await page.$('.scene-end')); i++) await press(page, 'ArrowLeft')
  await answerBug(page, 'b01', 5)
  const bl = '#drill-b01 [data-c="back-link"]'
  await page.$eval(bl, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await wait(200)
  const y0 = await page.evaluate(() => scrollY)
  const i0 = await idx(page)
  const c0 = await count(page)

  // الفتح: خطوة واحدة في السجل، والتركيز داخل الورقة، والرابط لا يتغير
  await openSheetFrom(page, bl)
  check(await sheetOpen(page), 'Enter على «ارجعي للقطة» يفتح الورقة')
  check((await idx(page)) === i0 + 1, 'الفتح يضيف خطوة واحدة', [i0, await idx(page)])
  check((await active(page)).inSheet, 'التركيز داخل الورقة')
  check(await page.evaluate(() => !document.querySelector('dialog.sheet [id]:not(.sheet-title)')), 'لا id ثابت داخل الورقة')
  check(
    await page.$eval('dialog.sheet .sheet-booklet', (a) => a.getAttribute('target') === '_blank' && (a.getAttribute('rel') ?? '').includes('noopener') && a.textContent!.includes('نافذة جديدة')),
    '«افتحيه في الكتيّب» نافذة جديدة ومذكور لقارئات الشاشة',
  )
  await press(page, 'ArrowRight')
  await press(page, 'Space')
  check((await count(page)) === c0 && (await sheetOpen(page)), 'الأسهم والمسافة لا تحرّك اللقطات والورقة مفتوحة', await count(page))
  check(await tabTo(page, 'dialog.sheet .sheet-close', 20), 'Tab يصل إلى «إغلاق» داخل الورقة')

  // Esc: تُغلق، ويعود التركيز والسجل وموضع الصفحة، والإجابة باقية
  await press(page, 'Escape')
  await wait(250)
  check(!(await sheetOpen(page)), 'Esc يغلق الورقة')
  check((await idx(page)) === i0, 'بعد الإغلاق يعود موضع السجل', [i0, await idx(page)])
  check((await active(page)).c === 'back-link', 'التركيز يعود إلى «ارجعي للقطة»', await active(page))
  check((await page.evaluate(() => scrollY)) === y0, 'موضع الصفحة كما كان', [y0, await page.evaluate(() => scrollY)])
  check(!!(await page.$('#drill-b01 [data-c="feedback"]')), 'الإجابة باقية')

  // الإغلاق مرة واحدة: Esc متكرر، ثم «إغلاق» والنقر خارجها معًا في لحظة واحدة
  await openSheetFrom(page, bl)
  await press(page, 'Escape', 3)
  await wait(300)
  check(!(await sheetOpen(page)) && (await idx(page)) === i0 && page.url().includes('/scene/s06'), 'Esc ثلاث مرات: رجوع واحد فقط', [await idx(page), page.url()])
  await openSheetFrom(page, bl)
  await page.evaluate(() => {
    const d = document.querySelector('dialog.sheet') as HTMLDialogElement
    const b = d.querySelector('.sheet-close') as HTMLButtonElement
    b.click()
    b.click()
    d.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    b.click()
  })
  await wait(300)
  check(!(await sheetOpen(page)) && (await idx(page)) === i0 && !!(await page.$('#drill-b01 [data-c="feedback"]')), '«إغلاق» والنقر خارجها معًا: رجوع واحد فقط', await idx(page))

  // زر رجوع الجهاز يغلقها، و«للأمام» يفتحها سليمة، والإجابة باقية
  await openSheetFrom(page, bl)
  await page.evaluate(() => history.back())
  await wait(300)
  check(!(await sheetOpen(page)) && (await idx(page)) === i0 && !!(await page.$('#drill-b01 [data-c="feedback"]')), 'رجوع الجهاز يغلق الورقة والإجابة باقية', await idx(page))
  await page.evaluate(() => history.forward())
  await wait(300)
  check((await sheetOpen(page)) && !!(await page.$('#drill-b01 [data-c="feedback"]')), '«للأمام» يفتح الورقة سليمة والإجابة باقية')
  await press(page, 'Escape')
  await wait(250)
  check(!(await sheetOpen(page)) && (await idx(page)) === i0, 'الإغلاق بعد «للأمام»', await idx(page))

  // بعد الإغلاق: الأسهم تعمل من جديد
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await press(page, 'ArrowRight')
  check((await count(page)) !== c0, 'بعد الإغلاق تعود الأسهم', await count(page))

  // ضغطة رجوع واحدة بعد الإغلاق تذهب إلى الصفحة السابقة فعلًا
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}), page.evaluate(() => history.back())])
  await wait(200)
  check(new URL(page.url()).pathname === '/', 'رجوع واحد بعد الإغلاق إلى الصفحة السابقة', page.url())

  // تحديث الصفحة والورقة مفتوحة: لا خطوتان متطابقتان
  await page.goto(`${base}/scene/s06`, { waitUntil: 'networkidle0' })
  await wait(200)
  await raise(page) // «أكملي» إلى آخر لقطة
  await answerBug(page, 'b01', 5)
  const j0 = await idx(page)
  await openSheetFrom(page, bl)
  await page.reload({ waitUntil: 'networkidle0' })
  await wait(400)
  check(!(await sheetOpen(page)) && (await idx(page)) === j0, 'بعد التحديث: الورقة مغلقة والسجل في موضعه', [j0, await idx(page)])
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}), page.evaluate(() => history.back())])
  await wait(200)
  check(new URL(page.url()).pathname === '/', 'بعد التحديث: رجوع واحد إلى الصفحة السابقة', page.url())

  // ?scene= في تدريب الأكواد
  await page.goto(`${base}/prompter/code?scene=s07`, { waitUntil: 'networkidle0' })
  await answerBug(page, 'b02', 0)
  await openSheetFrom(page, '#drill-b02 [data-c="back-link"]')
  check((await sheetOpen(page)) && new URL(page.url()).search === '?scene=s07', 'الورقة في تدريب الأكواد تحافظ على ?scene=', page.url())
  await press(page, 'Escape')
  await wait(250)
  check(new URL(page.url()).search === '?scene=s07', 'بعد الإغلاق ?scene= باقٍ', page.url())
}

async function drillKeys(page: Page, base: string) {
  await page.goto(`${base}/prompter/code?scene=s07`, { waitUntil: 'networkidle0' })
  // خطأ في البروفة
  check(await tabTo(page, '#drill-b02 .ln-btn'), 'خطأ في البروفة: Tab إلى السطر')
  await press(page, 'Enter')
  check((await page.$eval('#drill-b02 .drill-status', (e) => e.textContent)) === 'اختاري التصحيح:', 'Enter على السطر الخاطئ')
  check(await tabTo(page, '#drill-b02 .fixes button'), 'Tab إلى التصحيحات')
  await press(page, 'Enter')
  check(!!(await page.$('#drill-b02 [data-c="feedback"]')), 'Enter يختار التصحيح')

  // ترتيب المشهد
  const pid = await page.$eval('[data-c="drill-parsons"]', (e) => e.getAttribute('data-id'))
  const card = `#drill-${pid} .parsons-stage li:first-child`
  const first = await page.$eval(`${card} .parsons-line`, (e) => e.textContent!.trim())
  check(await tabTo(page, `${card} .icon-btn:nth-child(2)`), 'ترتيب المشهد: Tab إلى ↓')
  await press(page, 'Enter')
  const moved = await page.$eval(`#drill-${pid} .parsons-stage li:nth-child(2) .parsons-line`, (e) => e.textContent!.trim())
  check(moved === first && (await active(page)).label.includes(first), '↓ ينقل البطاقة والتركيز يتبعها', await active(page))
  check(await tabTo(page, `#drill-${pid} .parsons-stage li:nth-child(2) .side-btn`, 5), 'Tab إلى ⤓')
  await press(page, 'Enter')
  check((await active(page)).label.startsWith('أعيدي') && (await active(page)).label.includes(first), '⤓ إلى الكواليس والتركيز يتبعها', await active(page))
  check(await tabTo(page, `#drill-${pid} .check-btn`), 'Tab إلى «تحقّقي»')
  await press(page, 'Enter')
  check(!!(await page.$(`#drill-${pid} [data-c="feedback"]`)), 'Enter على «تحقّقي»')

  // الخشبة الحية: Tab يضيف مسافتين، وEsc ثم Tab يخرج
  const ta = '[data-c="drill-live"] textarea'
  check(await tabTo(page, ta), 'الخشبة الحية: Tab إلى المحرر')
  const v0 = await page.$eval(ta, (e) => (e as HTMLTextAreaElement).value.length)
  await press(page, 'Tab')
  const v1 = await page.$eval(ta, (e) => (e as HTMLTextAreaElement).value.length)
  check(v1 === v0 + 2 && (await active(page)).tag === 'TEXTAREA', 'Tab داخل المحرر يضيف مسافتين', [v0, v1])
  await press(page, 'Escape')
  await press(page, 'Tab')
  check((await active(page)).tag !== 'TEXTAREA', 'Esc ثم Tab يخرج من المحرر', await active(page))
}

async function cueKeys(page: Page, base: string) {
  const order = prompter.questions.find((q) => q.type === 'order')!
  const match = prompter.questions.find((q) => q.type === 'match')!
  await setStore(page, { mistakes: { [order.id]: 0, [match.id]: 0 } })
  await page.goto(`${base}/prompter/mistakes`, { waitUntil: 'networkidle0' })
  check(await tabTo(page, 'main .btn-main'), 'أخطائي: Tab إلى «راجعيها مخلوطة»')
  await press(page, 'Enter')
  await wait(200)
  for (let k = 0; k < 2; k++) {
    const type = await page.$eval('[data-c="cue"]', (e) => e.getAttribute('data-type'))
    if (type === 'order') {
      const firstText = await page.$eval('.order-list li:first-child .order-text', (e) => e.textContent)
      check(await tabTo(page, '.order-list li:first-child .icon-btn:nth-child(2)'), 'ترتيب: Tab إلى ↓')
      await press(page, 'Enter')
      check((await page.$eval('.order-list li:nth-child(2) .order-text', (e) => e.textContent)) === firstText, 'ترتيب: Enter ينقل العنصر')
      check(await tabTo(page, '[data-c="cue"] .check-btn'), 'ترتيب: Tab إلى «تحقّقي»')
      await press(page, 'Enter')
    } else {
      check(await tabTo(page, '[data-c="match-left"]'), 'مطابقة: Tab إلى اليسار')
      await press(page, 'Enter')
      for (let i = 0; i < 8 && (await page.$eval('[data-c="cue"] .check-btn', (b) => (b as HTMLButtonElement).disabled)); i++) {
        await tabTo(page, '[data-c="match-right"]:not(.is-used)')
        await press(page, 'Enter')
      }
      check(!(await page.$eval('[data-c="cue"] .check-btn', (b) => (b as HTMLButtonElement).disabled)), 'مطابقة: كل الأزواج باللوحة')
      await tabTo(page, '[data-c="cue"] .check-btn')
      await press(page, 'Enter')
    }
    check(!!(await page.$('[data-c="feedback"]')), `${type}: النتيجة ظاهرة`)
    await tabTo(page, '[data-c="feedback"] .btn-main')
    await press(page, 'Enter')
    await wait(200)
  }
}

// ---------- «تبليغ عن خطأ» ----------
const X_URL = (JSON.parse(readFileSync(join(root, 'src', 'data', 'footer.json'), 'utf8')) as { x: string }).x
const reportOpen = (page: Page) => page.evaluate(() => !!document.querySelector('dialog.report-sheet[open]'))
const note = (page: Page) => page.$eval('[data-c="report-note"]', (e) => e.textContent ?? '').catch(() => '')
const COPIED = 'نُسخ النص، ويُلصق في رسالة خاصة'
const FAILED = 'تعذّر النسخ. النص محدد، انسخيه يدويًا ثم الصقيه في رسالة خاصة.'

async function reportKeys(page: Page, base: string) {
  const store = { rehearsals: passed(['s01', 's02', 's03', 's04', 's05']) }
  await page.goto(`${base}/`, { waitUntil: 'networkidle0' })
  await setStore(page, store)
  await page.goto(`${base}/scene/s06`, { waitUntil: 'networkidle0' })
  await wait(200)
  await raise(page)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  for (let i = 0; i < 60 && !(await page.$('.scene-end')); i++) await press(page, 'ArrowLeft')
  await answerBug(page, 'b01', 5)
  const rb = '#drill-b01 [data-c="feedback"] [data-c="report-btn"]'
  await page.$eval(rb, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await wait(150)
  const y0 = await page.evaluate(() => scrollY)
  const i0 = await idx(page)
  const c0 = await count(page)
  const expected = await page.$eval(rb, (e) => e.getAttribute('data-text'))

  // الفتح والإغلاق
  await openSheetFrom(page, rb)
  await page.waitForSelector('dialog.report-sheet[open]', { timeout: 2000 }).catch(() => {})
  check(await reportOpen(page), 'تبليغ: Enter على الزر يفتح الورقة')
  check((await idx(page)) === i0 + 1, 'تبليغ: الفتح يضيف خطوة واحدة', [i0, await idx(page)])
  check((await active(page)).inReport, 'تبليغ: التركيز داخل الورقة', await active(page))
  check((await page.$eval('[data-c="report-text"]', (e) => (e as HTMLTextAreaElement).value)) === expected, 'تبليغ: النص الجاهز في الحقل')
  check(!/[`]|\*\*/.test(expected ?? '') && (expected ?? '').startsWith('تحت الضوء · المشهد ٦ · القسم '), 'تبليغ: نص تمرين b01 بلا وسوم', expected)
  const link = await page.$eval('[data-c="report-go"]', (a) => ({ href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel') }))
  check(link.href === X_URL && link.target === '_blank' && /noopener/.test(link.rel ?? '') && /noreferrer/.test(link.rel ?? ''), 'تبليغ: رابط X من بيانات التذييل، نافذة جديدة noopener noreferrer', link)
  await press(page, 'ArrowRight')
  await press(page, 'Space')
  check((await count(page)) === c0 && (await reportOpen(page)), 'تبليغ: الأسهم والمسافة لا تحرّك اللقطات والورقة مفتوحة', await count(page))
  await press(page, 'Escape')
  await wait(250)
  check(!(await reportOpen(page)) && (await idx(page)) === i0, 'تبليغ: Esc يغلقها ويعود موضع السجل', await idx(page))
  check((await active(page)).c === 'report-btn', 'تبليغ: التركيز يعود إلى الزر', await active(page))
  check((await page.evaluate(() => scrollY)) === y0, 'تبليغ: موضع الصفحة كما كان', [y0, await page.evaluate(() => scrollY)])
  await openSheetFrom(page, rb)
  await press(page, 'Escape', 3)
  await wait(300)
  check(!(await reportOpen(page)) && (await idx(page)) === i0 && page.url().includes('/scene/s06'), 'تبليغ: Esc ثلاث مرات رجوع واحد فقط', await idx(page))

  // الورقتان معًا: «ارجعي للقطة» ثم «تبليغ عن خطأ» داخلها
  await openSheetFrom(page, '#drill-b01 [data-c="back-link"]')
  await openSheetFrom(page, 'dialog.sheet [data-c="report-btn"]')
  await page.waitForSelector('dialog.report-sheet[open]', { timeout: 2000 }).catch(() => {})
  check((await sheetOpen(page)) && (await reportOpen(page)) && (await idx(page)) === i0 + 2, 'الورقتان: مفتوحتان بخطوتين', await idx(page))
  check(/· القسم 2\.0\.3: /.test(await page.$eval('[data-c="report-text"]', (e) => (e as HTMLTextAreaElement).value)), 'الورقتان: نص القسم في ورقة «ارجعي للقطة»')
  await press(page, 'Escape')
  await wait(250)
  check(!(await reportOpen(page)) && (await sheetOpen(page)) && (await idx(page)) === i0 + 1, 'الورقتان: Esc يغلق العليا وحدها', await idx(page))
  check((await active(page)).c === 'report-btn' && (await active(page)).inSheet, 'الورقتان: التركيز يعود إلى زر التبليغ في ورقة القسم', await active(page))
  await openSheetFrom(page, 'dialog.sheet [data-c="report-btn"]')
  await page.evaluate(() => history.back())
  await wait(300)
  check(!(await reportOpen(page)) && (await sheetOpen(page)) && (await idx(page)) === i0 + 1, 'الورقتان: زر الرجوع يغلق العليا وحدها', await idx(page))
  await page.evaluate(() => history.forward())
  await wait(300)
  const again = await page.$eval('[data-c="report-text"]', (e) => (e as HTMLTextAreaElement).value).catch(() => '')
  check((await reportOpen(page)) && (await sheetOpen(page)) && /· القسم 2\.0\.3: /.test(again), '«للأمام» يعيد ورقة التبليغ بنصها فوق ورقة القسم')
  await press(page, 'Escape')
  await wait(250)
  await press(page, 'Escape')
  await wait(250)
  check(!(await reportOpen(page)) && !(await sheetOpen(page)) && (await idx(page)) === i0, 'الورقتان: Esc مرتين يغلقهما بالترتيب', await idx(page))
  check((await page.evaluate(() => scrollY)) === y0 && !!(await page.$('#drill-b01 [data-c="feedback"]')), 'الورقتان: موضع الصفحة كما كان والإجابة باقية', [y0, await page.evaluate(() => scrollY)])

  // النسخ: لا يُفتح X الحقيقي (x.com موجّه إلى الجهاز نفسه)، ويُتحقق من رابط النافذة الجديدة فقط ثم تُغلق
  await page.browserContext().overridePermissions(base, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write'])
  const cases: [string, string, (p: Page) => Promise<void>][] = [
    ['نجاح execCommand', COPIED, async () => {}],
    [
      'فشل execCommand مع نجاح writeText',
      COPIED,
      (p) =>
        p.evaluate(() => {
          document.execCommand = () => false
        }),
    ],
    [
      'فشل الاثنين',
      FAILED,
      (p) =>
        p.evaluate(() => {
          document.execCommand = () => false
          navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'))
        }),
    ],
  ]
  for (const [name, want, stub] of cases) {
    await page.reload({ waitUntil: 'networkidle0' })
    await wait(200)
    await raise(page) // «أكملي» إلى آخر لقطة
    await answerBug(page, 'b01', 5)
    await page.evaluate(() => navigator.clipboard.writeText('—').catch(() => {}))
    await stub(page)
    // سجل المحاولات وترتيبها، ومع كل محاولة: هل الصفحة في التركيز
    await page.evaluate(() => {
      const w = window as unknown as { __log: string[] }
      w.__log = []
      const ex = document.execCommand.bind(document)
      document.execCommand = (c: string) => {
        const r = ex(c)
        w.__log.push(`exec:${r}:${document.hasFocus()}`)
        return r
      }
      const wt = navigator.clipboard.writeText.bind(navigator.clipboard)
      navigator.clipboard.writeText = (t: string) => {
        w.__log.push(`write:${document.hasFocus()}`)
        return wt(t)
      }
    })
    await openSheetFrom(page, rb)
    await page.waitForSelector('[data-c="report-go"]', { timeout: 2000 })
    const text = await page.$eval('[data-c="report-text"]', (e) => (e as HTMLTextAreaElement).value)
    const popup = new Promise<string>((resolve) =>
      page.browser().once('targetcreated', async (t) => {
        resolve(t.url())
        ;(await t.page())?.close().catch(() => {})
      }),
    )
    await page.click('[data-c="report-go"]')
    const url = await Promise.race([popup, wait(3000).then(() => '')])
    await page.bringToFront()
    await wait(400)
    const log = await page.evaluate(() => (window as unknown as { __log: string[] }).__log)
    const shown = await note(page)
    check(url === X_URL, `نسخ (${name}): نافذة جديدة إلى حساب X`, url)
    check(shown === want, `نسخ (${name}): ${want === COPIED ? 'رسالة النجاح' : 'رسالة الفشل ولا رسالة نجاح'}`, shown)
    check(log.every((l) => l.endsWith(':true')), `نسخ (${name}): كل محاولة والصفحة في التركيز`, log)
    if (name === 'نجاح execCommand') check(log.join() === 'exec:true:true', `نسخ (${name}): execCommand وحده`, log)
    else check(log[0]?.startsWith('exec:false') && log[1]?.startsWith('write'), `نسخ (${name}): execCommand أولًا ثم writeText`, log)
    if (want === COPIED) {
      const clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => `!${e}`))
      check(clip === text, `نسخ (${name}): الحافظة فيها النص بالضبط`, clip)
    } else {
      const sel = await page.$eval('[data-c="report-text"]', (e) => {
        const t = e as HTMLTextAreaElement
        return t.selectionStart === 0 && t.selectionEnd === t.value.length && document.activeElement === t
      })
      check(sel, `نسخ (${name}): النص كله محدد وعليه التركيز`)
    }
    await press(page, 'Escape')
    await wait(200)
  }

  // النص الجاهز كما يُنسخ: سؤال فيه كود (s18-09) وتمرين (l21)
  await setStore(page, { mistakes: { 's18-09': 0 } })
  await page.goto(`${base}/prompter/mistakes`, { waitUntil: 'networkidle0' })
  await page.$eval('main .btn-main', (e) => (e as HTMLElement).click())
  await page.waitForSelector('[data-c="option"]')
  await page.$eval('[data-c="option"]', (e) => (e as HTMLElement).click())
  await openSheetFrom(page, '[data-c="feedback"] [data-c="report-btn"]')
  const q = await page.$eval('[data-c="report-text"]', (e) => (e as HTMLTextAreaElement).value).catch(() => '')
  check(q === 'تحت الضوء · المشهد ١٨ · القسم 4.4.4 · سؤال s18-09: بافتراض x=6 و y=3، ناتج !(x==y):', 'النص الجاهز: سؤال s18-09', q)
  await press(page, 'Escape')
  await page.goto(`${base}/prompter/code?scene=s21`, { waitUntil: 'networkidle0' })
  await openSheetFrom(page, '#drill-l21 [data-c="report-btn"]')
  const l = await page.$eval('[data-c="report-text"]', (e) => (e as HTMLTextAreaElement).value).catch(() => '')
  check(l === 'تحت الضوء · المشهد ٢١ · القسم 4.7.2 · تمرين l21: اعملي نفس الطباعة (0 إلى 5) لكن بحلقة while.', 'النص الجاهز: تمرين l21', l)
  check(new URL(page.url()).search === '?scene=s21', 'تبليغ: ?scene= باقٍ والورقة مفتوحة', page.url())
  await press(page, 'Escape')

  // حقل النص 16px على اللمس
  const cdp = await page.createCDPSession()
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  await cdp.send('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' })
  await page.reload({ waitUntil: 'networkidle0' })
  await openSheetFrom(page, '#drill-l21 [data-c="report-btn"]')
  const touch = await page.evaluate(() => ({
    coarse: matchMedia('(pointer: coarse)').matches,
    size: getComputedStyle(document.querySelector('[data-c="report-text"]')!).fontSize,
  }))
  check(touch.coarse && touch.size === '16px', 'تبليغ: حقل النص 16px على اللمس', touch)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await cdp.send('Emulation.setEmitTouchEventsForMouse', { enabled: false })
  await cdp.detach()
  await press(page, 'Escape')
}

// زر التذييل في المشهد لا يغطيه شريط اللقطات عند آخر الصفحة (والشريط أطول بصف الأجزاء في s05)
async function footerKeys(page: Page, base: string) {
  for (const [w, h] of [
    [360, 740],
    [844, 390],
  ] as const) {
    await page.setViewport({ width: w, height: h })
    for (const sid of ['s01', 's05']) {
      await setStore(page, { rehearsals: passed(['s01', 's02', 's03', 's04']) })
      await page.goto(`${base}/scene/${sid}`, { waitUntil: 'networkidle0' })
      await raise(page)
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      await wait(250)
      const r = await page.evaluate(() => {
        const btn = document.querySelector('.sf-report')!.getBoundingClientRect()
        const bar = document.querySelector('.shot-bar')!.getBoundingClientRect()
        const hit = document.elementFromPoint(btn.left + btn.width / 2, btn.top + btn.height / 2)
        return { btnBottom: Math.round(btn.bottom), barTop: Math.round(bar.top), onTop: !!hit?.closest('.sf-report') }
      })
      check(r.btnBottom <= r.barTop && r.onTop, `${w}×${h} ${sid}: زر التذييل فوق شريط اللقطات`, r)
    }
  }
  await page.setViewport({ width: 360, height: 740 })
}

async function main() {
  const exe = CANDIDATES.find((p) => existsSync(p))
  if (!exe) throw new Error('لا يوجد Chrome أو Edge. ضعي مسار المتصفح في BROWSER.')
  const server = await preview({ root, preview: { port: 4339, strictPort: false }, logLevel: 'silent' })
  const base = server.resolvedUrls!.local[0].replace(/\/$/, '')
  // x.com موجّه إلى الجهاز نفسه: لا يُفتح موقع X الحقيقي في الاختبار
  const browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--host-resolver-rules=MAP x.com 127.0.0.1, MAP *.x.com 127.0.0.1'] })
  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 360, height: 740 })
    const errors: string[] = []
    page.on('pageerror', (e) => !/loop guard/.test((e as Error).message) && errors.push((e as Error).message))
    for (const [name, fn] of [
      ['المشهد', sceneKeys],
      ['الأجزاء', partsKeys],
      ['المشهد ٤ من البداية بعد التحديث', (p: Page, b: string) => partsFromStart(p, b, 's04', ['s01', 's02', 's03'], partSizes('s04'))],
      ['المشهد ٥ من البداية بعد التحديث', (p: Page, b: string) => partsFromStart(p, b, 's05', ['s01', 's02', 's03', 's04'], S5)],
      ['الورقة', sheetKeys],
      ['التمارين', drillKeys],
      ['الأسئلة', cueKeys],
      ['تبليغ عن خطأ', reportKeys],
      ['التذييل في المشهد', footerKeys],
      // لوحة مفاتيح الآيباد: الأسهم والمسافة وTab وEsc على 820×1180 (الورقة لوحة جانبية هنا)
      [
        'الآيباد 820×1180',
        async (p: Page, b: string) => {
          await p.setViewport({ width: 820, height: 1180 })
          await sceneKeys(p, b)
          await sheetKeys(p, b)
          await p.setViewport({ width: 360, height: 740 })
        },
      ],
    ] as const) {
      log.push(`\n— ${name}`)
      try {
        await fn(page, base)
      } catch (e) {
        check(false, `${name}: توقف الاختبار`, (e as Error).message)
      }
    }
    check(!errors.length, 'لا أخطاء JavaScript', errors)
  } finally {
    await browser.close()
    await new Promise<void>((r) => server.httpServer.close(() => r()))
  }
  console.log(log.join('\n'))
  if (fails.length) {
    console.error(`\n✗ test:keys فشل (${fails.length})`)
    process.exit(1)
  }
  console.log('\n✓ test:keys: لوحة المفاتيح والسجل وحفظ اللقطة والأجزاء تعمل.')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
