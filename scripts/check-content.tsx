// npm run check:content
// يعدّ ما في content/u*.md سطرًا سطرًا (مستقلًا عن المحلل) ويقارنه بما يظهر فعلًا في الكتيّب المرسوم بالمكونات نفسها،
// لكل مشهد: الأقسام والبنود وصفوف الجداول وكتل الكود والوسوم والأوصاف، والكود حرفيًا، وكل كلمة بعددها.
// ويتأكد ألا يظهر رقم صفحة، وأن كل كود داخل نص عربي بين ` (check-bidi)، وأن الوحدات 1 ← 4، وأن page كل سؤال داخل صفحات مشهده في جدول CLAUDE.md. يفشل عند أي نقص.
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { loadQuestions, readClaude, readContent } from './build-content'
import { isSeparatorRow, parseSceneTable, sectionForPage, UNIT_FILES } from '../src/content/parse'
import { DESC_RE } from '../src/content/inline'
import type { Booklet } from '../src/content/types'
import { BookletView } from '../src/components/BookletView'
import { SceneView, UnitIntro } from '../src/components/SceneView'
import { checkPrompter, PAGE_LEAK, TYPES } from './check-prompter'
import { checkTheater } from './check-theater'
import { checkMaps } from './check-maps'
import { checkBidi } from './check-bidi'
import { checkShown } from './check-shown'
import { loadBookletWithIcons, loadDrillsData, loadPrompter } from './build-content'

const errors: string[] = []
const err = (m: string) => errors.push(m)
// تنبيه لا يفشل: تعارض للعرض على رغد، لا نقص في المحتوى
const warnings: string[] = []
const warn = (m: string) => warnings.push(m)

// ---------- العد من الملف ----------
interface Counts {
  sections: number
  items: number
  rows: number
  code: number
  trap: number
  link: number
  study: number
  desc: number
}
const KEYS: (keyof Counts)[] = ['sections', 'items', 'rows', 'code', 'trap', 'link', 'study', 'desc']
const zero = (): Counts => ({ sections: 0, items: 0, rows: 0, code: 0, trap: 0, link: 0, study: 0, desc: 0 })
const TAG_KIND: Record<string, 'trap' | 'link' | 'study'> = { 'فخ': 'trap', 'رابط': 'link', 'مذاكرة': 'study' }
const DESC_G = new RegExp(DESC_RE.source.slice(1), 'g')

const specs = parseSceneTable(readClaude())

interface FileScan {
  counts: Map<string, Counts> // مشهد أو «uN» لمقدمة الوحدة
  codes: Map<string, string[]>
  headings: number // عناوين # (السطر الأول في أول ملف الوحدة: وحدة + فصل)
}

function scanFile(name: string, firstInUnit: boolean, unit: number): FileScan {
  const lines = readContent(name).split('\n')
  const counts = new Map<string, Counts>()
  const codes = new Map<string, string[]>()
  let headings = 0
  let bucket: string | null = firstInUnit ? `u${unit}` : null
  let pending = zero() // سطور بعد عنوان فصل وقبل أول قسم: تتبع المشهد التالي
  const target = () => {
    if (!bucket) return pending
    if (!counts.has(bucket)) counts.set(bucket, zero())
    return counts.get(bucket)!
  }
  let fence: string[] | null = null
  lines.forEach((line, i) => {
    if (fence) {
      if (line.trim() === '```') {
        const b = bucket ?? '?'
        codes.set(b, [...(codes.get(b) ?? []), fence.join('\n')])
        fence = null
      } else fence.push(line)
      return
    }
    if (/^\s*```/.test(line)) {
      target().code += 1
      fence = []
      return
    }
    if (/^# /.test(line)) {
      headings += i === 0 && firstInUnit && line.includes(' · ') ? 2 : 1
      if (i > 0) bucket = null
      return
    }
    const sm = line.match(/^## (\d+(?:\.\d+)+) /)
    if (sm) {
      const hit = specs.filter((s) => s.file === name && s.match(sm[1]))
      if (hit.length !== 1) return err(`${name}.md:${i + 1}: القسم ${sm[1]} ليس في مشهد واحد`)
      bucket = hit[0].id
      const c = target()
      KEYS.forEach((k) => (c[k] += pending[k]))
      pending = zero()
      c.sections += 1
      return
    }
    // «أهداف الوحدة» لا تُعرض، فلا يُعدّ ما فيها
    if (/^أهداف الوحدة /.test(line)) return
    const c = target()
    c.desc += (line.match(DESC_G) ?? []).length
    const tm = line.match(/^\[(فخ|رابط|مذاكرة)\]/)
    if (tm) c[TAG_KIND[tm[1]]] += 1
    else if (/^\s*(-|\d+\.) /.test(line)) c.items += 1
    else if (/^\s*\|/.test(line) && !isSeparatorRow(line) && !isSeparatorRow(lines[i + 1] ?? '')) c.rows += 1
  })
  return { counts, codes, headings }
}

// ---------- العد من الصفحة ----------
const render = (el: JSX.Element) => renderToStaticMarkup(<StaticRouter location="/booklet">{el}</StaticRouter>)
const countAttr = (html: string, v: string) => (html.match(new RegExp(`data-c="${v}"`, 'g')) ?? []).length
const decode = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, '&')

function countRendered(html: string): Counts {
  return {
    sections: countAttr(html, 'sec'),
    items: countAttr(html, 'item'),
    rows: (html.match(/data-row="/g) ?? []).length,
    code: countAttr(html, 'code'),
    trap: countAttr(html, 'note-trap'),
    link: countAttr(html, 'note-link'),
    study: countAttr(html, 'note-study'),
    desc: countAttr(html, 'desc'),
  }
}

const renderedCodes = (html: string) =>
  [...html.matchAll(/<pre><code>([\s\S]*?)<\/code><\/pre>/g)].map((m) => decode(m[1].replace(/<[^>]+>/g, '')).replace(/\n$/, ''))

// ---------- الكلمات: كل كلمة في ملفات الوحدة تظهر في صفحتها بعددها على الأقل ----------
const PAGE_PAREN = /\(ص\d+(?:[–-]\d+)?(?:\s*(?:،|و)\s*ص\d+(?:[–-]\d+)?)*\)/g
const tokens = (s: string) => s.match(/[\p{L}\p{N}\p{M}]+/gu) ?? []
const bag = (words: string[]) => {
  const m = new Map<string, number>()
  for (const w of words) m.set(w, (m.get(w) ?? 0) + 1)
  return m
}
function checkWords(label: string, src: string, html: string) {
  const srcText = src
    .split('\n')
    .filter((l) => !isSeparatorRow(l))
    // رقم البند المرقم يرسمه <li value> ولغة الكود تظهر عنوانًا (HTML)، فلا يُطلبان نصًا
    .map((l) => l.replace(/^(\s*)\d+\.\s/, '$1').replace(/^(\s*)```\w*$/, ''))
    .join('\n')
    .replace(/\*\*/g, '')
    .replace(PAGE_PAREN, ' ')
    .replace(/\[(فخ|رابط|مذاكرة)\]/g, ' ')
  // العريض لا يفصل الكلمات (** محذوفة من الملف أيضًا)، وبقية الوسوم تفصلها كما تفصل ` في الملف
  const shown = bag(tokens(decode(html.replace(/<\/?strong\b[^>]*>/g, '').replace(/<[^>]+>/g, ' '))))
  const missing: string[] = []
  for (const [w, k] of bag(tokens(srcText))) {
    const have = shown.get(w) ?? 0
    if (have < k) missing.push(`«${w}» ${have}/${k}`)
  }
  if (missing.length) err(`${label}: كلمات من الملف لا تظهر بعددها: ${missing.slice(0, 20).join('، ')}${missing.length > 20 ? ' …' : ''}`)
}

// ---------- الأسئلة ----------
interface Q {
  id: string
  scene: string
  type: string
  page: number
}
interface Whose {
  id: string
  lines: { text: string; page: number }[]
}

function checkQuestions(b: Booklet) {
  const { questions, whose } = loadQuestions() as { questions: Q[]; whose: Whose[] }
  const byScene = new Map<string, Record<string, number>>()
  const ids = new Set<string>()
  for (const q of questions) {
    if (ids.has(q.id)) err(`سؤال ${q.id}: id مكرر`)
    ids.add(q.id)
    const s = specs.find((x) => x.id === q.scene)
    if (!s) {
      err(`سؤال ${q.id}: المشهد ${q.scene} غير موجود`)
      continue
    }
    if (!Number.isInteger(q.page)) err(`سؤال ${q.id}: بلا page`)
    else if (q.page < s.pages[0] || q.page > s.pages[1]) err(`سؤال ${q.id}: ص${q.page} خارج صفحات ${q.scene} (${s.pages.join('–')})`)
    else if (!sectionForPage(b.units, q.page, q.scene)) err(`سؤال ${q.id}: ص${q.page} لا تقع في أي قسم من ${q.scene}`)
    const r = byScene.get(q.scene) ?? {}
    r[q.type] = (r[q.type] ?? 0) + 1
    byScene.set(q.scene, r)
  }
  let wl = 0
  for (const w of whose)
    for (const l of w.lines) {
      wl += 1
      if (!sectionForPage(b.units, l.page)) err(`لمن هذه الجملة؟ ${w.id}: ص${l.page} «${l.text}» لا تقع في أي قسم`)
    }
  return { questions: questions.length, whose: whose.length, whoseLines: wl }
}

// ---------- التشغيل ----------
const { booklet, icons } = loadBookletWithIcons()

// أيقونات المحتوى (content/icons.json): كل مفتاح في sections له قسم، وكل match وُجد في قسمه
for (const m of icons.missingSections) err(`icons.json: لا يوجد قسم ${m}`)
for (const m of icons.missingMatches) err(`icons.json: لم يوجد ${m}`)
for (const m of icons.repeated) warn(`icons.json: ${m}، والأيقونة على أولها`)
const full = render(<BookletView booklet={booklet} />)

// كل أيقونة ربطها icons.json تُرسم في الكتيّب (22px للعناوين و18px للبنود)، وكلها aria-hidden
const iconTags = [...full.matchAll(/<svg class="ci" data-icon="([^"]+)" width="(\d+)"[^>]*>/g)]
const secIcons = iconTags.filter((m) => m[2] === '22').length
const itemIcons = iconTags.filter((m) => m[2] === '18').length
if (secIcons !== icons.placed.sections) err(`أيقونات الأقسام في الكتيّب ${secIcons} من ${icons.placed.sections}`)
if (itemIcons !== icons.placed.items) err(`أيقونات البنود في الكتيّب ${itemIcons} من ${icons.placed.items}`)
if (iconTags.some((m) => !m[0].includes('aria-hidden="true"'))) err('أيقونة محتوى بلا aria-hidden')

// لا أرقام صفحات في أي مكان معروض
const pageLeaks = [...full.replace(/<[^>]+>/g, ' ').matchAll(new RegExp(`.{0,30}${PAGE_LEAK.source}.{0,20}`, 'gu'))].map((m) => m[0])
if (pageLeaks.length) err(`أرقام صفحات ظاهرة في الكتيّب: ${pageLeaks.slice(0, 5).join(' | ')}`)

// ترتيب الوحدات والمشاهد
const unitOrder = [...full.matchAll(/data-c="unit"[^>]*>([^<]+)</g)].map((m) => m[1])
const ORDINALS = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة']
if (unitOrder.length !== 4 || unitOrder.some((t, i) => !t.startsWith(`الوحدة ${ORDINALS[i]}`))) err(`ترتيب الوحدات: ${unitOrder.join(' ← ')}`)
const sceneOrder = [...full.matchAll(/<article class="scene" id="(s\d{2})"/g)].map((m) => m[1])
if (sceneOrder.join() !== specs.map((s) => s.id).join()) err(`ترتيب المشاهد: ${sceneOrder.join(' ')}`)
// «أهداف الوحدة» لا تُعرض في أي مكان (قرار رغد)
if (countAttr(full, 'obj') || full.includes('أهداف الوحدة')) err('أهداف الوحدة ظاهرة في الكتيّب')

interface Row {
  id: string
  title: string
  file: Counts
  site: Counts
}
const rows: Row[] = []
let headingsFile = 0
UNIT_FILES.forEach((files, ui) => {
  const unit = booklet.units[ui]
  const scans = files.map((f, i) => scanFile(f, i === 0, ui + 1))
  headingsFile += scans.reduce((a, s) => a + s.headings, 0)
  const merged = new Map<string, Counts>()
  const codes = new Map<string, string[]>()
  for (const s of scans) {
    for (const [k, c] of s.counts) {
      const m = merged.get(k) ?? zero()
      KEYS.forEach((key) => (m[key] += c[key]))
      merged.set(k, m)
    }
    for (const [k, c] of s.codes) codes.set(k, [...(codes.get(k) ?? []), ...c])
  }
  const intro = render(<UnitIntro unit={unit} />)
  rows.push({ id: `u${ui + 1}`, title: `مقدمة ${unit.title}`, file: merged.get(`u${ui + 1}`) ?? zero(), site: countRendered(intro) })
  const ic = codes.get(`u${ui + 1}`) ?? []
  if (ic.length) err(`u${ui + 1}: كود في مقدمة الوحدة لا يُعرض`)
  for (const scene of unit.scenes) {
    const html = render(<SceneView scene={scene} />)
    rows.push({ id: scene.id, title: scene.title, file: merged.get(scene.id) ?? zero(), site: countRendered(html) })
    // الكود حرفيًا وبترتيبه
    const want = codes.get(scene.id) ?? []
    const got = renderedCodes(html)
    want.forEach((w, i) => {
      if (got[i] !== w) err(`${scene.id}: كتلة الكود ${i + 1} لا تطابق الملف حرفيًا`)
    })
  }
  // سطر «أهداف الوحدة» مستثنى: لا يُعرض
  const shown = files
    .map(readContent)
    .join('\n')
    .split('\n')
    .filter((l) => !/^أهداف الوحدة /.test(l))
    .join('\n')
  checkWords(`الوحدة ${ui + 1}`, shown, render(<BookletView booklet={{ units: [unit] }} />))
})

const headingsSite = countAttr(full, 'unit') + countAttr(full, 'chapter')
if (headingsSite !== headingsFile) err(`عناوين الوحدات والفصول: ${headingsFile} في الملفات و${headingsSite} في الكتيّب`)

for (const r of rows) {
  const diff = KEYS.filter((k) => r.file[k] !== r.site[k])
  if (diff.length) err(`${r.id}: ${diff.map((k) => `${k} ملف ${r.file[k]} / موقع ${r.site[k]}`).join(' · ')}`)
}

const qs = checkQuestions(booklet)
const pr = checkPrompter(booklet, specs, err, warn)
const prompterData = loadPrompter(booklet)
const { rows: th, partRows } = checkTheater(booklet, prompterData, loadDrillsData(booklet, prompterData), err)
const mp = checkMaps(booklet, err)
const bidi = checkBidi(err)
const shown = checkShown(booklet, prompterData, loadDrillsData(booklet, prompterData), err)

// ---------- التقرير ----------
const pad = (s: string | number, n: number) => String(s).padStart(n)
console.log('\nالمشهد | أقسام (ملف/موقع) | بنود | صفوف جداول | كتل كود | فخ | رابط | مذاكرة | أوصاف')
const sum = { file: zero(), site: zero() }
for (const r of rows) {
  KEYS.forEach((k) => {
    sum.file[k] += r.file[k]
    sum.site[k] += r.site[k]
  })
  console.log(`${r.id.padEnd(4)} | ${KEYS.map((k) => `${pad(r.file[k], 3)}/${pad(r.site[k], 3)}`).join(' | ')}  ${r.title}`)
}
console.log(`المجموع | ${KEYS.map((k) => `${pad(sum.file[k], 3)}/${pad(sum.site[k], 3)}`).join(' | ')}`)
console.log(`\nعناوين الوحدات والفصول: ${headingsFile}/${headingsSite} · الأسئلة: ${qs.questions} · مجموعات «لمن هذه الجملة؟»: ${qs.whose} (${qs.whoseLines} سطرًا)`)

console.log(`\nأسئلة الملقّن لكل مشهد ونوع (ملف/موقع): ${TYPES.join(' | ')}`)
const tsum = { file: [0, 0, 0, 0, 0], site: [0, 0, 0, 0, 0] }
for (const s of specs) {
  const f = pr.file.get(s.id)!
  const w = pr.site.get(s.id)!
  TYPES.forEach((t, i) => {
    tsum.file[i] += f[t]
    tsum.site[i] += w[t]
    if (f[t] !== w[t]) err(`${s.id}: أسئلة ${t} ملف ${f[t]} / موقع ${w[t]}`)
  })
  console.log(`${s.id} | ${TYPES.map((t) => `${pad(f[t], 3)}/${pad(w[t], 3)}`).join(' | ')}`)
}
console.log(`المجموع | ${TYPES.map((_, i) => `${pad(tsum.file[i], 3)}/${pad(tsum.site[i], 3)}`).join(' | ')}`)
console.log(`لمن هذه الجملة؟: ${pr.whose} مجموعة · ${pr.whoseLines} سطرًا`)

const DK = ['bugs', 'parsons', 'live'] as const
console.log('\nتمارين الأكواد لكل مشهد (ملف/موقع): خطأ في البروفة | ترتيب المشهد | الخشبة الحية')
const dsum = { file: [0, 0, 0], site: [0, 0, 0] }
for (const s of specs) {
  const f = pr.drills.per.get(s.id) ?? { bugs: 0, parsons: 0, live: 0 }
  const w = pr.drills.site.get(s.id) ?? { bugs: 0, parsons: 0, live: 0 }
  DK.forEach((k, i) => {
    dsum.file[i] += f[k]
    dsum.site[i] += w[k]
    if (f[k] !== w[k]) err(`${s.id}: تمارين ${k} ملف ${f[k]} / موقع ${w[k]}`)
  })
  if (DK.some((k) => f[k] || w[k])) console.log(`${s.id} | ${DK.map((k) => `${pad(f[k], 3)}/${pad(w[k], 3)}`).join(' | ')}`)
}
console.log(`المجموع | ${DK.map((_, i) => `${pad(dsum.file[i], 3)}/${pad(dsum.site[i], 3)}`).join(' | ')}`)

console.log(`\nالمسرح: المشهد | اللقطات | أنواع إشارات البروفة في 500 بروفة`)
for (const r of th) console.log(`${r.id} | ${pad(r.shots, 3)} | ${r.reh}`)
console.log(`
أجزاء المشهدين الطويلين (لقطات كل جزء):`)
for (const r of partRows) console.log(r)

console.log(`
الخرائط: الخريطة | المشهد | الخانات | ما يُطمس منها`)
for (const r of mp) console.log(`${r.id} | ${r.scene} | ${pad(r.cells, 3)} | ${pad(r.hideable, 3)}`)

console.log(`
النص المعروض: فُحصت ${shown.pages} صفحة وإشارة، بلا «سلايد» ولا «(صورة» ولا وسوم خام ولا **`)
console.log(`تبليغ عن خطأ: ${shown.reports} نصًا جاهزًا وزرًا في الكتيّب، بلا وسوم ولا أرقام صفحات`)
console.log(`اتجاه الكود داخل العربي: فُحص ${bidi} نصًا (الأسئلة والتمارين والمحتوى والخرائط والمعامل)`)

if (warnings.length) {
  console.warn(`\n⚠ تنبيهات للعرض على رغد (${warnings.length}):`)
  for (const w of warnings) console.warn(`  - ${w}`)
}
if (errors.length) {
  console.error(`\n✗ check:content فشل (${errors.length}):`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}
console.log('\n✓ check:content: كل المحتوى ظاهر، ولا أرقام صفحات، وكل سؤال داخل صفحات مشهده.')
