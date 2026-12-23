// جزء check:content الخاص باتجاه الكود داخل النص العربي: المتصفح يعكس < > والأقواس في النص RTL،
// فكل كود أو رمز داخل نص عربي يُكتب بين ` (يُعرض في <code dir="ltr">، وفي الخرائط عزلًا ltr).
// الأسئلة والتمارين: يفشل إذا وُجد في نص عربي أحد الرموز < > = { } | && ; خارج `.
// المحتوى (content/u*.md) وما يُنقل منه إلى الخرائط والمعامل: < > { } و=" خارج ` (= و; و| تظهر سليمة بين كلمات عربية).
import { loadDrills, loadQuestions, readContent } from './build-content'
import { UNIT_FILES } from '../src/content/parse'
import { MAPS } from '../src/maps/data'
import { LAB_TEXTS } from '../src/labs/texts'

const AR = /[؀-ۿ]/
const outside = (s: string) => s.replace(/`[^`]*`/g, '')
const DATA_SYM = /[<>={}|;]|&&/
const CONTENT_SYM = /[<>{}]|="/

// حقول الكود نفسها تُعرض ltr كما هي، فلا تُفحص
const SKIP = new Set(['id', 'scene', 'type', 'page', 'owner', 'answer', 'wrongLine', 'alsoWrong', 'swap', 'lines', 'distractors', 'start', 'solution', 'checks'])

export function checkBidi(err: (m: string) => void) {
  let n = 0
  const test = (where: string, s: string, sym: RegExp) => {
    n++
    if ((s.match(/`/g) ?? []).length % 2) err(`${where}: علامات \` غير مزدوجة: ${s}`)
    if (AR.test(s) && sym.test(outside(s))) err(`${where}: رمز كود خارج \` في نص عربي: ${s}`)
  }
  const walk = (where: string, o: unknown) => {
    if (typeof o === 'string') test(where, o, DATA_SYM)
    else if (Array.isArray(o)) o.forEach((x, i) => walk(`${where}[${i}]`, x))
    else if (o && typeof o === 'object')
      for (const [k, v] of Object.entries(o)) {
        if (SKIP.has(k)) continue
        // التصحيح الذي يبدأ بسطر كود يُعرض ltr كما هو، وما يبدأ بكلمة عربية تعليمة تُفحص
        if (k === 'fixes') (v as string[]).forEach((f, i) => AR.test(f.trimStart()[0] ?? '') && test(`${where}.fixes[${i}]`, f, DATA_SYM))
        else walk(`${where}.${k}`, v)
      }
  }

  const q = loadQuestions() as { questions: { id: string }[]; whose: { id: string }[] }
  for (const x of [...q.questions, ...q.whose]) walk(x.id, x)
  const d = loadDrills() as Record<string, { id: string }[]>
  for (const k of ['bugs', 'parsons', 'live']) for (const x of d[k] ?? []) walk(x.id, x)

  // المحتوى: خارج كتل الكود. أسطر [مذاكرة] مستثناة مؤقتًا: سطرا 4.3.3 و4.4.3 يصفان الرموز المقلوبة عمدًا،
  // ويُحذف الأول ويُستبدل نص الثاني في المرحلة 3 من PROMPT-fixes.md، وعندها يُزال الاستثناء
  for (const name of UNIT_FILES.flat()) {
    let fence = false
    readContent(name)
      .split('\n')
      .forEach((l, i) => {
        if (/^\s*```/.test(l)) fence = !fence
        else if (!fence && !/^\[مذاكرة\]/.test(l)) test(`${name}.md:${i + 1}`, l.replace(/^\s*\|.*\|\s*$/, (row) => row.replace(/\\\|/g, '').replace(/\|/g, ' ')), CONTENT_SYM)
      })
  }

  for (const m of MAPS) for (const c of m.build().cells) for (const t of c.texts) if (!t.mono) test(`خريطة ${m.id}`, t.t, CONTENT_SYM)
  for (const lab of LAB_TEXTS) for (const t of lab.texts) test(`معمل ${lab.id}`, t, CONTENT_SYM)
  return n
}
