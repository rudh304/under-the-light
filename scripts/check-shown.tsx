// جزء check:content الخاص بالنص المعروض فعلًا (PROMPT-fixes.md 3.3 ز): الكتيّب والمشاهد كاملة والأسئلة والتمارين
// والخرائط والمعامل وورقة «ارجعي للقطة». يفشل إذا ظهرت إشارة إلى السلايدات أو إلى صورة غير موجودة أو وسم خام.
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { BookletView } from '../src/components/BookletView'
import { hasIntro } from '../src/components/SceneView'
import { SheetBody } from '../src/components/SectionSheet'
import type { Booklet } from '../src/content/types'
import { SceneDrills } from '../src/drills/SceneDrills'
import type { Drills } from '../src/drills/types'
import { LABS, SceneLabs } from '../src/labs/Labs'
import { reportText } from '../src/components/report'
import { MAPS } from '../src/maps/data'
import { MapSvg } from '../src/maps/MapView'
import { ClozeCard } from '../src/pages/prompter/ClozePage'
import { QuestionCue, WhoseCue } from '../src/prompter/Cue'
import type { Prompter } from '../src/prompter/types'
import { SceneStage } from '../src/theater/SceneStage'
import { buildShots } from '../src/theater/shots'

export const NOT_SHOWN: [RegExp, string][] = [
  [/سلايد/, 'سلايد'],
  [/الشريحة السابقة/, 'الشريحة السابقة'],
  [/هذا الملف/, 'هذا الملف'],
  [/\(صورة/, '(صورة'],
  [/\[(فخ|رابط|مذاكرة)\]/, 'وسم خام'],
  [/\*\*/, '**'],
]

const render = (el: JSX.Element) => renderToStaticMarkup(<StaticRouter location="/">{el}</StaticRouter>)
const decode = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, '&')
const textOf = (html: string) => decode(html.replace(/<[^>]+>/g, ' '))
const noop = () => {}

// حقول البيانات التي لا تُعرض نصًا
const SKIP = new Set(['id', 'scene', 'href', 'type', 'kind', 'group', 'owner', 'answer', 'wrongLine', 'alsoWrong', 'swap', 'checks', 'selector'])
function strings(o: unknown, out: string[] = []): string[] {
  if (typeof o === 'string') out.push(o)
  else if (Array.isArray(o)) o.forEach((x) => strings(x, out))
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!SKIP.has(k)) strings(v, out)
  return out
}

export function checkShown(booklet: Booklet, prompter: Prompter, drills: Drills, err: (m: string) => void) {
  const scan = (where: string, text: string) => {
    for (const [re, name] of NOT_SHOWN) {
      const m = text.match(new RegExp(`.{0,30}${re.source}.{0,30}`, 'u'))
      if (m) err(`${where}: يظهر «${name}»: …${m[0].trim()}…`)
    }
  }
  let n = 0
  const page = (where: string, el: JSX.Element) => {
    n++
    scan(where, textOf(render(el)))
  }

  page('الكتيّب', <BookletView booklet={booklet} />)
  for (const u of booklet.units)
    u.scenes.forEach((scene, i) => {
      const withIntro = i === 0 && hasIntro(u)
      page(`المشهد ${scene.id}`, <SceneStage scene={scene} unit={u} withIntro={withIntro} shots={buildShots(scene, withIntro)} current={Infinity} />)
      page(`تمارين ${scene.id}`, <SceneDrills scene={scene.id} />)
      page(`معامل ${scene.id}`, <SceneLabs scene={scene.id} />)
      for (const sec of scene.sections) page(`ورقة ${sec.num}`, <SheetBody sec={sec} titleId="t" onClose={noop} />)
    })
  for (const m of MAPS) page(`خريطة ${m.id}`, <MapSvg layout={m.build()} title={m.title} dark={false} revealed={new Set()} onReveal={noop} />)
  for (const q of prompter.questions) page(`سؤال ${q.id}`, <QuestionCue q={q} onDone={noop} />)
  for (const c of prompter.cloze) page(`أكملي السطر ${c.id}`, <ClozeCard c={c} revealed onReveal={noop} />)
  for (const g of prompter.whose) for (const line of g.lines) page(`لمن ${line.id}`, <WhoseCue line={line} group={g} onDone={noop} />)

  // «تبليغ عن خطأ»: النص الجاهز لكل مكان، كما يُنسخ: بلا ` ولا ** ولا رقم صفحة، وفيه المعرّف أو الاسم
  const PAGE = /(?:^|[^\p{L}])ص\s?\d+/u
  const reports: [string, string, string][] = [] // [المكان، النص، ما يجب أن يحويه]
  for (const q of prompter.questions) reports.push([`سؤال ${q.id}`, reportText.item('سؤال', q.id, q.q, q.href), `سؤال ${q.id}: `])
  for (const c of prompter.cloze) reports.push([`أكملي السطر ${c.id}`, reportText.item('سؤال', c.id, c.start, c.href), `سؤال ${c.id}: `])
  for (const g of prompter.whose) for (const l of g.lines) reports.push([`لمن ${l.id}`, reportText.item('سؤال', l.id, l.text, l.href), `سؤال ${l.id}: `])
  for (const d of [...drills.bugs, ...drills.parsons, ...drills.live]) reports.push([`تمرين ${d.id}`, reportText.item('تمرين', d.id, d.task, d.href), `تمرين ${d.id}: `])
  for (const u of booklet.units)
    for (const s of u.scenes) {
      reports.push([`المشهد ${s.id}`, reportText.scene(s), `: ${s.title}`])
      for (const sec of s.sections) reports.push([`القسم ${sec.num}`, reportText.section(s, sec), ` · القسم ${sec.num}: `])
    }
  for (const m of MAPS) reports.push([`خريطة ${m.id}`, reportText.place(m.scene, m.title), ` · ${m.title}`])
  for (const l of LABS) reports.push([`معمل ${l.id}`, reportText.place(l.scene, l.title), ` · ${l.title}`])
  for (const [where, text, must] of reports) {
    if (!text.startsWith('تحت الضوء · المشهد ')) err(`تبليغ ${where}: لا يبدأ بـ«تحت الضوء · المشهد»: ${text}`)
    if (!text.includes(must)) err(`تبليغ ${where}: لا يحوي «${must}»: ${text}`)
    if (/[`]|\*\*/.test(text) || PAGE.test(text)) err(`تبليغ ${where}: فيه وسم عرض أو رقم صفحة: ${text}`)
  }
  // زر في آخر كل قسم من الكتيّب وأسفل كل خريطة فيه
  const book = render(<BookletView booklet={booklet} />)
  const sections = booklet.units.reduce((a, u) => a + u.scenes.reduce((b, s) => b + s.sections.length, 0), 0)
  const buttons = (book.match(/data-c="report-btn"/g) ?? []).length
  // وفي الكتيّب الخرائط أيضًا، ولكل خريطة زرها
  if (buttons !== sections + MAPS.length) err(`تبليغ: ${buttons} زرًا في الكتيّب، والمتوقع ${sections} قسمًا و${MAPS.length} خريطة`)

  // ما يظهر بعد الإجابة فقط (why وwrong والتلميح والحل…): من البيانات نفسها
  for (const q of [...prompter.questions, ...prompter.cloze]) for (const s of strings(q)) scan(`سؤال ${q.id}`, s)
  for (const g of prompter.whose) for (const s of strings(g)) scan(`لمن ${g.id}`, s)
  for (const d of [...drills.bugs, ...drills.parsons, ...drills.live]) for (const s of strings(d)) scan(`تمرين ${d.id}`, s)
  return { pages: n, reports: reports.length + buttons }
}
