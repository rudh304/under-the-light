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
import { SceneLabs } from '../src/labs/Labs'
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

  // ما يظهر بعد الإجابة فقط (why وwrong والتلميح والحل…): من البيانات نفسها
  for (const q of [...prompter.questions, ...prompter.cloze]) for (const s of strings(q)) scan(`سؤال ${q.id}`, s)
  for (const g of prompter.whose) for (const s of strings(g)) scan(`لمن ${g.id}`, s)
  for (const d of [...drills.bugs, ...drills.parsons, ...drills.live]) for (const s of strings(d)) scan(`تمرين ${d.id}`, s)
  return n
}
