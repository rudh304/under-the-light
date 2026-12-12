// جزء check:content الخاص بالمسرح: المشهد كاملًا («من مقعد المتفرّج») يعرض ما في الكتيّب نفسه،
// وعدد لقطاته صحيح، والبروفة تتبع قواعدها في كل مشهد، وحالات جدول العروض صحيحة.
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { hasIntro, SceneView, UnitIntro } from '../src/components/SceneView'
import type { Booklet } from '../src/content/types'
import type { Drills } from '../src/drills/types'
import type { Prompter } from '../src/prompter/types'
import { itemId, itemScene, type Item } from '../src/prompter/Runner'
import { buildRehearsal, NON_MCQ } from '../src/theater/rehearsal'
import { SceneStage } from '../src/theater/SceneStage'
import { buildShots } from '../src/theater/shots'
import { CUES, sceneStates } from '../src/theater/store'

const render = (el: JSX.Element) => renderToStaticMarkup(<StaticRouter location="/scene">{el}</StaticRouter>)
const ATTRS = ['sec', 'item', 'code', 'note-trap', 'note-link', 'note-study', 'desc', 'obj']
const countAll = (html: string) => {
  const c: Record<string, number> = {}
  for (const a of ATTRS) c[a] = (html.match(new RegExp(`data-c="${a}"`, 'g')) ?? []).length
  c.rows = (html.match(/data-row="/g) ?? []).length
  c.shots = (html.match(/data-shot="/g) ?? []).length
  return c
}
const codes = (html: string) => [...html.matchAll(/<pre><code>([\s\S]*?)<\/code><\/pre>/g)].map((m) => m[1])

export function checkTheater(booklet: Booklet, prompter: Prompter, drills: Drills, err: (m: string) => void) {
  const rows: { id: string; shots: number; reh: string }[] = []
  const order = booklet.units.flatMap((u) => u.scenes.map((s) => s.id))
  const pools = { questions: prompter.questions, bugs: drills.bugs, parsons: drills.parsons }

  booklet.units.forEach((unit) => {
    unit.scenes.forEach((scene, i) => {
      const withIntro = i === 0 && hasIntro(unit)
      const shots = buildShots(scene, withIntro)
      const stage = render(<SceneStage scene={scene} unit={unit} withIntro={withIntro} shots={shots} current={Infinity} />)
      if (stage.includes('أهداف الوحدة')) err(`${scene.id}: أهداف الوحدة ظاهرة في المشهد`)
      const book = render(<SceneView scene={scene} />) + (withIntro ? render(<UnitIntro unit={unit} />) : '')
      const a = countAll(stage)
      const b = countAll(book)
      for (const k of [...ATTRS, 'rows']) if (a[k] !== b[k]) err(`${scene.id}: المشهد كاملًا ${k} ${a[k]} والكتيّب ${b[k]}`)
      if (codes(stage).join('\u0000') !== codes(book).join('\u0000')) err(`${scene.id}: الكود في المشهد لا يطابق الكتيّب`)
      if (a.shots !== shots.length) err(`${scene.id}: ${a.shots} لقطة ظاهرة من ${shots.length}`)
      // لقطة لقطة: عند اللقطة k يظهر k+1 فقط
      for (const k of [0, Math.floor(shots.length / 2), shots.length - 1]) {
        const n = countAll(render(<SceneStage scene={scene} unit={unit} withIntro={withIntro} shots={shots} current={k} />)).shots
        if (n !== k + 1) err(`${scene.id}: عند اللقطة ${k + 1} ظهرت ${n}`)
      }

      // البروفة: 500 مرة لكل مشهد
      const prev = order[order.indexOf(scene.id) - 1]
      let rand = 7 + order.indexOf(scene.id)
      const rng = () => ((rand = (rand * 16807) % 2147483647) - 1) / 2147483646
      const kinds = new Set<string>()
      for (let t = 0; t < 500; t++) {
        let items: Item[]
        try {
          items = buildRehearsal(scene.id, prev, pools, rng)
        } catch (e) {
          err(`${scene.id}: ${(e as Error).message}`)
          break
        }
        const ids = items.map(itemId)
        const fail = (m: string) => err(`${scene.id}: البروفة ${m} (${ids.join(' ')})`)
        if (items.length !== CUES) fail(`فيها ${items.length} إشارات`)
        if (new Set(ids).size !== ids.length) fail('فيها إشارة مكررة')
        const nonMcq = items.filter((it) => it.kind === 'q' && it.q.scene === scene.id && NON_MCQ(it.q)).length
        if (nonMcq < 2) fail('فيها أقل من إشارتين من tf أو order أو match')
        const fromPrev = items.filter((it) => itemScene(it) === prev).length
        if (prev ? fromPrev !== 1 : fromPrev !== 0) fail(`فيها ${fromPrev} من المشهد السابق`)
        if (items.some((it) => itemScene(it) !== scene.id && itemScene(it) !== prev)) fail('فيها إشارة من مشهد آخر')
        if (items.some((it) => it.kind === 'w')) fail('فيها «لمن»')
        if (items.some((it) => it.kind === 'q' && !it.q.href.startsWith('/scene/'))) fail('«ارجعي للقطة» لا يفتح المشهد')
        if (items.some((it) => (it.kind === 'q' ? it.q.href : it.kind === 'b' ? it.bug.href : it.kind === 'p' ? it.parsons.href : '').startsWith('/booklet')))
          fail('رابط إلى الكتيّب')
        items.forEach((it) => kinds.add(it.kind === 'q' ? it.q.type : it.kind))
      }
      rows.push({ id: scene.id, shots: shots.length, reh: [...kinds].sort().join(' ') })
    })
  })

  // حالات جدول العروض
  const empty = sceneStates(order, {}, false)
  if (empty[order[0]] !== 'lit' || order.slice(1).some((id) => empty[id] !== 'off')) err('البهو: في البداية يجب أن يكون المشهد الأول وحده مضاءً')
  const one = sceneStates(order, { [order[0]]: { best: 4, passed: true } }, false)
  if (one[order[0]] !== 'raised' || one[order[1]] !== 'lit' || one[order[2]] !== 'off') err('البهو: رفع ستارة المشهد الأول لا يضيء الثاني وحده')
  const spec = sceneStates(order, {}, true)
  if (order.some((id) => spec[id] === 'off')) err('البهو: «من مقعد المتفرّج» لا يفتح كل المشاهد')

  return rows
}
