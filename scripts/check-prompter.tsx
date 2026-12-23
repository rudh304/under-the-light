// جزء check:content الخاص بصندوق الملقّن وتمارين الأكواد:
// يعدّ أسئلة كل مشهد ونوع في الملف وفيما يرسمه الموقع، ويرسم كل إشارة ويتأكد أن كل نصوصها ظاهرة،
// ويتحقق من الخلط والتصحيح وقاعدة «أخطائي»، ومن حدود code-drills.json.
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { loadDrills, loadPrompter, loadQuestions } from './build-content'
import type { SceneSpec } from '../src/content/parse'
import type { Booklet } from '../src/content/types'
import { QuestionCue, WhoseCue } from '../src/prompter/Cue'
import { ClozeCard, buildQueue } from '../src/pages/prompter/ClozePage'
import { displayOrder, isCorrect } from '../src/prompter/engine'
import { mistakes, record } from '../src/prompter/store'
import type { Question } from '../src/prompter/types'
import { SceneDrills } from '../src/drills/SceneDrills'
import { describe as describeCheck } from '../src/drills/checks'
import type { Check } from '../src/drills/types'
import { orderOk, slotOk } from '../src/drills/order'
import { parseInline, plainText } from '../src/content/inline'

export const TYPES = ['mcq', 'tf', 'order', 'match', 'cloze'] as const
export type TypeCounts = Record<(typeof TYPES)[number], number>
const zeroT = (): TypeCounts => ({ mcq: 0, tf: 0, order: 0, match: 0, cloze: 0 })

const render = (el: JSX.Element) => renderToStaticMarkup(<StaticRouter location="/prompter">{el}</StaticRouter>)
const decode = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, '&')
const textOf = (html: string) => decode(html.replace(/<[^>]+>/g, '\u0001'))
// النص يظهر كاملًا بلا وسوم العرض، وكل ما بين ` منه يظهر في <code class="ic" dir="ltr"> (لا ينقلب داخل العربي)
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export function showsAll(id: string, html: string, texts: string[], err: (m: string) => void) {
  const loose = decode(html.replace(/<[^>]+>/g, ''))
  for (const t of texts) {
    if (!loose.includes(plainText(t))) err(`${id}: «${t}» لا يظهر`)
    for (const seg of parseInline(t)) {
      if (typeof seg !== 'string' && 'c' in seg && !html.includes(`<code class="ic" dir="ltr">${esc(seg.c)}</code>`) && !html.includes(`<code class="ic ic-nb" dir="ltr">${esc(seg.c)}</code>`))
        err(`${id}: الكود «${seg.c}» لا يظهر في <code dir="ltr">`)
    }
  }
}
const count = (html: string, attr: string) => (html.match(new RegExp(`data-c="${attr}"`, 'g')) ?? []).length

// رقم صفحة ظاهر: «ص» كلمة مستقلة يليها رقم (لا «خصائص 1G»)
export const PAGE_LEAK = /(?:^|[^\p{L}])ص\s?\d+/u

const noop = () => {}

export function checkPrompter(booklet: Booklet, specs: SceneSpec[], err: (m: string) => void, warn: (m: string) => void) {
  const raw = loadQuestions() as { questions: { scene: string; type: string }[] }
  const p = loadPrompter(booklet)
  const file = new Map<string, TypeCounts>()
  const site = new Map<string, TypeCounts>()
  for (const s of specs) {
    file.set(s.id, zeroT())
    site.set(s.id, zeroT())
  }
  for (const q of raw.questions) {
    const c = file.get(q.scene)
    if (c && q.type in c) c[q.type as keyof TypeCounts] += 1
  }

  // لا page في بيانات الموقع
  if (/"page"\s*:/.test(JSON.stringify(p))) err('بيانات الملقّن فيها page')

  // كل رابط «ارجعي للقطة» يشير إلى قسم موجود في مشهد العنصر
  const secScene = new Map(booklet.units.flatMap((u) => u.scenes.flatMap((s) => s.sections.map((sec) => [sec.id, s.id] as const))))
  const checkHref = (id: string, href: string, scene: string) => {
    const m = href.match(/^\/booklet#(.+)$/)
    if (!m || secScene.get(m[1]) !== scene) err(`${id}: رابط «ارجعي للقطة» لا يشير إلى قسم من ${scene}`)
  }

  const leak = (id: string, html: string) => {
    if (PAGE_LEAK.test(textOf(html))) err(`${id}: رقم صفحة ظاهر`)
  }
  const mustShow = (id: string, html: string, texts: string[]) => showsAll(id, html, texts, err)

  for (const q of p.questions) {
    checkHref(q.id, q.href, q.scene)
    const html = render(<QuestionCue q={q} onDone={noop} />)
    leak(q.id, html)
    const c = site.get(q.scene)!
    if (new RegExp(`data-type="${q.type}"`).test(html)) c[q.type] += 1
    switch (q.type) {
      case 'mcq':
        mustShow(q.id, html, [q.q, ...q.options])
        if (count(html, 'option') !== q.options.length) err(`${q.id}: ${count(html, 'option')} خيارات من ${q.options.length}`)
        break
      case 'tf':
        mustShow(q.id, html, [q.q, 'صح', 'خطأ'])
        break
      case 'order':
        mustShow(q.id, html, [q.q, ...q.items])
        if (count(html, 'order-item') !== q.items.length) err(`${q.id}: ${count(html, 'order-item')} عناصر من ${q.items.length}`)
        break
      case 'match':
        mustShow(q.id, html, [q.q, ...q.pairs.flat()])
        if (count(html, 'match-left') !== q.pairs.length || count(html, 'match-right') !== q.pairs.length)
          err(`${q.id}: المطابقة لا تعرض كل الأزواج`)
        break
    }
    checkEngine(q, err)
  }

  // البروفة تحتاج إشارتين على الأقل من tf أو order أو match في كل مشهد
  for (const s of specs) {
    const n = p.questions.filter((q) => q.scene === s.id && q.type !== 'mcq').length
    if (n < 2) err(`${s.id}: ${n} سؤال من غير mcq، والبروفة تحتاج اثنين على الأقل`)
  }

  for (const c of p.cloze) {
    checkHref(c.id, c.href, c.scene)
    const html = render(<ClozeCard c={c} revealed onReveal={noop} />)
    leak(c.id, html)
    mustShow(c.id, html, [c.start, c.end])
    if (count(html, 'cloze')) site.get(c.scene)!.cloze += 1
  }

  let whoseLines = 0
  for (const g of p.whose)
    for (const line of g.lines) {
      whoseLines += 1
      checkHref(line.id, line.href, line.scene)
      const html = render(<WhoseCue line={line} group={g} onDone={noop} />)
      leak(line.id, html)
      mustShow(line.id, html, [line.text, g.a, g.b])
    }

  checkStore(err)
  checkClozeQueue(p.cloze.map((c) => c.id), err)
  const drills = checkDrills(specs, err, warn)

  return { file, site, whose: p.whose.length, whoseLines, drills }
}

// الخلط لا يترك order وmatch بالترتيب الصحيح، والتصحيح يقبل الإجابة الصحيحة وحدها
function checkEngine(q: Question, err: (m: string) => void) {
  for (let k = 0; k < 30; k++) {
    const o = displayOrder(q)
    const n = q.type === 'mcq' ? q.options.length : q.type === 'order' ? q.items.length : q.type === 'match' ? q.pairs.length : 2
    if ([...o].sort((a, b) => a - b).join() !== Array.from({ length: n }, (_, i) => i).join()) return err(`${q.id}: ترتيب العرض ليس تبديلًا صحيحًا`)
    if ((q.type === 'order' || q.type === 'match') && o.every((v, i) => v === i)) return err(`${q.id}: ظهر بالترتيب الصحيح دون خلط`)
  }
  const right = q.type === 'mcq' || q.type === 'tf' ? q.answer : Array.from({ length: q.type === 'order' ? q.items.length : q.pairs.length }, (_, i) => i)
  const wrongA = q.type === 'mcq' ? (q.answer + 1) % q.options.length : q.type === 'tf' ? !q.answer : [...(right as number[])].reverse()
  if (!isCorrect(q, right)) err(`${q.id}: الإجابة الصحيحة لا تُقبل`)
  if (isCorrect(q, wrongA)) err(`${q.id}: إجابة خاطئة تُقبل`)
}

// swap: كل تبديل داخل مجموعة يُقبل، والترتيب الأصلي يُقبل، وتبديل سطرين من خارج المجموعات يُرفض
function checkSwap(lines: string[], swap: number[][], e: (m: string) => void) {
  const d = { lines, swap }
  const seen = new Set<number>()
  for (const g of swap) {
    if (g.length < 2) e('مجموعة swap أقل من سطرين')
    for (const i of g) {
      if (!Number.isInteger(i) || i < 0 || i >= lines.length) e(`swap: ${i} خارج الحدود`)
      if (seen.has(i)) e(`swap: السطر ${i} مكرر`)
      seen.add(i)
    }
  }
  if (!orderOk(d, lines)) e('الترتيب الصحيح لا يُقبل')
  const perms = (a: number[]): number[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])))
  for (const g of swap)
    for (const p of perms(g)) {
      const t = [...lines]
      g.forEach((pos, k) => (t[pos] = lines[p[k]]))
      if (!orderOk(d, t) || !t.every((x, i) => slotOk(d, i, x))) e(`swap: الترتيب المسموح ${p.join(',')} لا يُقبل`)
    }
  // سطران متجاوران مختلفان ليسا في مجموعة واحدة: تبديلهما خطأ
  for (let i = 0; i + 1 < lines.length; i++) {
    if (lines[i] === lines[i + 1] || swap.some((g) => g.includes(i) && g.includes(i + 1))) continue
    const t = [...lines]
    ;[t[i], t[i + 1]] = [t[i + 1], t[i]]
    if (orderOk(d, t)) e(`swap: تبديل السطرين ${i} و${i + 1} يُقبل وهو خطأ`)
  }
}

// «أخطائي»: الخطأ يضيف، وصحيحتان متتاليتان تُخرجان، وخطأ بينهما يعيد العدّ
function checkStore(err: (m: string) => void) {
  const id = '__check__'
  const has = () => id in mistakes.get()
  record(id, true)
  if (has()) err('أخطائي: إجابة صحيحة أضافت سؤالًا لم يُخطأ فيه')
  record(id, false)
  if (mistakes.get()[id] !== 0) err('أخطائي: الخطأ لم يُحفظ')
  record(id, true)
  if (mistakes.get()[id] !== 1) err('أخطائي: الصحيحة الأولى لم تُعدّ')
  record(id, false)
  record(id, true)
  if (!has()) err('أخطائي: خرج السؤال رغم خطأ بين الصحيحتين')
  record(id, true)
  if (has()) err('أخطائي: لم يخرج بعد صحيحتين متتاليتين')
}

// المنسيّ من الجلسات السابقة يأتي أولًا، ولا يتكرر سطر في الطابور
function checkClozeQueue(ids: string[], err: (m: string) => void) {
  const forgot = [ids[ids.length - 1], ids[3]]
  const q = buildQueue([1, 2, 3, 4], forgot)
  if (q[0] !== forgot[0] || q[1] !== forgot[1]) err('أكملي السطر: المنسيّ لا يأتي أولًا')
  if (new Set(q).size !== ids.length || q.length !== ids.length) err('أكملي السطر: الطابور لا يضم كل الأسطر مرة واحدة')
}

// code-drills.json: المشهد موجود، والحدود صحيحة، والصفحة في مشهدها؛ ثم يُرسم كل مشهد ويُعدّ ما يظهر من تمارينه
interface Drill {
  id: string
  scene: string
  page: number
  lines?: string[]
  wrongLine?: number
  fixes?: string[]
  answer?: number
  alsoWrong?: number[]
  swap?: number[][]
  distractors?: string[]
  start?: string
  solution?: string
  task?: string
  checks?: { type: string }[]
}
const CHECK_TYPES = new Set([
  'exists', 'count', 'text', 'textContains', 'attr', 'hasAttr', 'noAttr', 'style', 'jsVar',
  'bodyTextContains', 'bodyTextNotContains', 'sourceContains', 'clickAlert',
])
export type DrillCounts = { bugs: number; parsons: number; live: number }
// warn محجوز لتعارضات تُعرض على رغد ولا تُفشل
function checkDrills(specs: SceneSpec[], err: (m: string) => void, _warn: (m: string) => void) {
  const d = loadDrills() as { bugs: Drill[]; parsons: Drill[]; live: Drill[] }
  const ids = new Set<string>()
  const per = new Map<string, DrillCounts>()
  for (const kind of ['bugs', 'parsons', 'live'] as const) {
    for (const x of d[kind] ?? []) {
      const e = (m: string) => err(`code-drills ${x.id}: ${m}`)
      if (ids.has(x.id)) e('id مكرر')
      ids.add(x.id)
      const s = specs.find((sp) => sp.id === x.scene)
      if (!s) {
        e(`المشهد ${x.scene} غير موجود`)
        continue
      }
      if (!Number.isInteger(x.page)) e('بلا page')
      else if (x.page < s.pages[0] || x.page > s.pages[1]) e(`page خارج صفحات ${x.scene}`)
      const c = per.get(x.scene) ?? { bugs: 0, parsons: 0, live: 0 }
      c[kind] += 1
      per.set(x.scene, c)
      if (kind === 'bugs') {
        if (!x.lines?.length) e('بلا lines')
        if (!Number.isInteger(x.wrongLine) || x.wrongLine! < 0 || x.wrongLine! >= (x.lines?.length ?? 0)) e('wrongLine خارج الحدود')
        for (const a of x.alsoWrong ?? []) if (!Number.isInteger(a) || a < 0 || a >= (x.lines?.length ?? 0) || a === x.wrongLine) e('alsoWrong خارج الحدود')
        if (!x.fixes?.length || !Number.isInteger(x.answer) || x.answer! < 0 || x.answer! >= x.fixes.length) e('answer خارج الحدود')
      }
      if (kind === 'parsons' && (!x.lines || x.lines.length < 2)) e('أسطر الترتيب أقل من 2')
      if (kind === 'parsons' && x.lines) checkSwap(x.lines, x.swap ?? [], e)
      if (kind === 'live') {
        if (typeof x.start !== 'string' || typeof x.solution !== 'string') e('بلا start أو solution')
        if (!x.checks?.length) e('بلا checks')
        for (const c2 of x.checks ?? []) if (!CHECK_TYPES.has(c2.type)) e(`نوع شرط غير معروف: ${c2.type}`)
      }
    }
  }
  // ما يظهر في الموقع: كل مشهد بتمارينه كما يرسمه SceneDrills
  const site = new Map<string, DrillCounts>()
  for (const s of specs) {
    const html = render(<SceneDrills scene={s.id} />)
    const shown = textOf(html)
    if (PAGE_LEAK.test(shown)) err(`${s.id}: رقم صفحة ظاهر في تمارين الأكواد`)
    site.set(s.id, { bugs: count(html, 'drill-bug'), parsons: count(html, 'drill-parsons'), live: count(html, 'drill-live') })
    for (const x of [...d.bugs, ...d.parsons, ...d.live].filter((y) => y.scene === s.id)) {
      const texts = [x.task ?? '', ...(x.lines ?? []), ...(x.distractors ?? [])]
      if (x.checks) texts.push(...(x.checks as Check[]).map(describeCheck))
      showsAll(`code-drills ${x.id}`, html, texts, err)
    }
    const editors = count(html, 'editor')
    if (editors !== (per.get(s.id)?.live ?? 0)) err(`${s.id}: ${editors} محرر للخشبة الحية`)
  }
  return { bugs: d.bugs.length, parsons: d.parsons.length, live: d.live.length, per, site }
}
