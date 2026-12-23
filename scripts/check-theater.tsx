// جزء check:content الخاص بالمسرح: المشهد كاملًا («من مقعد المتفرّج») يعرض ما في الكتيّب نفسه،
// وعدد لقطاته صحيح، والبروفة تتبع قواعدها في كل مشهد، وحالات جدول العروض صحيحة.
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { hasIntro, SceneView, UnitIntro } from '../src/components/SceneView'
import type { Booklet } from '../src/content/types'
import type { Drills } from '../src/drills/types'
import type { Prompter } from '../src/prompter/types'
import { itemHref, itemId, itemScene, type Item } from '../src/prompter/Runner'
import { sectionOfHref } from '../src/components/SectionSheet'
import { PARTS, partsOf } from '../src/theater/parts'
import { anchorOf, resolveAnchor } from '../src/theater/position'
import { SheetBody } from '../src/components/SectionSheet'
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
  const secScene = new Map(booklet.units.flatMap((u) => u.scenes.flatMap((s) => s.sections.map((sec) => [sec.id, s.id] as const))))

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
        // «ارجعي للقطة» يفتح في الورقة قسمًا من مشهد الإشارة نفسها
        if (items.some((it) => secScene.get(sectionOfHref(itemHref(it))?.id ?? '') !== itemScene(it))) fail('«ارجعي للقطة» لا يفتح قسمًا من مشهدها')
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

  // الأجزاء (المشهدان 4 و5): تغطي كل الأقسام بترتيبها دون نقص ولا تداخل، وكل جزء يعرض أقسامه وحدها
  const partRows: string[] = []
  for (const [sid, def] of Object.entries(PARTS)) {
    const entry = booklet.units.flatMap((u) => u.scenes.map((s, i) => ({ s, u, i }))).find((x) => x.s.id === sid)
    if (!entry) {
      err(`الأجزاء: المشهد ${sid} غير موجود`)
      continue
    }
    const { s: scene, u: unit, i } = entry
    const nums = def.flat()
    if (nums.join() !== scene.sections.map((x) => x.num).join()) err(`${sid}: الأجزاء ${nums.join(' ')} لا تطابق الأقسام ${scene.sections.map((x) => x.num).join(' ')}`)
    const withIntro = i === 0 && hasIntro(unit)
    const shots = buildShots(scene, withIntro)
    const parts = partsOf(scene, shots)!
    parts.forEach((p, k) => {
      if (k === 0 ? p.start !== 0 : p.start !== parts[k - 1].end + 1) err(`${sid}: الجزء ${k + 1} لا يبدأ بعد الذي قبله`)
      const html = render(<SceneStage scene={scene} unit={unit} withIntro={withIntro} shots={shots} current={p.end} part={p} />)
      const n = countAll(html).shots
      if (n !== p.end - p.start + 1) err(`${sid}: الجزء ${k + 1} يعرض ${n} لقطة من ${p.end - p.start + 1}`)
    })
    if (parts[parts.length - 1].end !== shots.length - 1) err(`${sid}: آخر جزء لا ينتهي بآخر لقطة`)
    partRows.push(`${sid}: ${parts.map((p, k) => `${def[k][0]}${def[k].length > 1 ? `–${def[k][def[k].length - 1]}` : ''} (${p.end - p.start + 1})`).join(' · ')}`)
  }

  // أبعد لقطة: تعود إلى اللقطة نفسها إذا حُذف ما قبلها، وإلى أول قسمها إذا حُذفت هي، ولا شيء إذا حُذف القسم
  const s05 = booklet.units.flatMap((u) => u.scenes.map((s) => ({ s, u }))).find((x) => x.s.id === 's05')!
  {
    const { s: scene, u: unit } = s05
    const shots = buildShots(scene, false)
    // لقطة في 4.4 ليست في أول كتلة من قسمها، ليُجرَّب حذف كتلة قبلها
    const target = shots.findIndex((x) => x.kind === 'block' && x.sec === 3 && x.block >= 2)
    const a = anchorOf(scene, unit, shots, target)
    if (resolveAnchor(scene, unit, shots, a) !== target) err('أبعد لقطة: لا تعود إلى نفسها')
    const tShot = shots[target] as Extract<(typeof shots)[number], { kind: 'block' }>
    const cut = (sec: number, block: number) => ({
      ...scene,
      sections: scene.sections.map((x, si) => (si === sec ? { ...x, blocks: x.blocks.filter((_, bi) => bi !== block) } : x)),
    })
    // حذف كتلة قبلها في القسم نفسه (مثل وصف صورة): تعود إلى الجملة نفسها
    if (tShot.block < 1) err('أبعد لقطة: الاختبار يحتاج لقطة بعد أول كتلة في قسمها')
    else {
      const sc = cut(tShot.sec, 0)
      const sh = buildShots(sc, false)
      const i = resolveAnchor(sc, unit, sh, a)!
      const same = sh[i]?.kind === 'block' && JSON.stringify(sc.sections[(sh[i] as typeof tShot).sec].blocks[(sh[i] as typeof tShot).block]) === JSON.stringify(scene.sections[tShot.sec].blocks[tShot.block])
      if (!same) err('أبعد لقطة: بعد حذف ما قبلها لا تعود إلى الجملة نفسها')
    }
    // حذف القسم الذي قبلها كله: تعود إلى الجملة نفسها
    {
      const sc = { ...scene, sections: scene.sections.filter((_, si) => si !== 0) }
      const sh = buildShots(sc, false)
      if (resolveAnchor(sc, unit, sh, a) !== target - shots.filter((x) => x.kind === 'block' && x.sec === 0).length) err('أبعد لقطة: بعد حذف قسم قبلها تغيّر موضعها')
    }
    // حذف اللقطة نفسها: أول قسمها
    {
      const sc = cut(tShot.sec, tShot.block)
      const sh = buildShots(sc, false)
      const i = resolveAnchor(sc, unit, sh, a)
      if (i !== sh.findIndex((x) => x.kind === 'block' && x.sec === tShot.sec)) err('أبعد لقطة: بعد حذفها لا تعود إلى أول قسمها')
    }
    // حذف القسم: لا موضع
    {
      const sc = { ...scene, sections: scene.sections.filter((_, si) => si !== tShot.sec) }
      if (resolveAnchor(sc, unit, buildShots(sc, false), a) !== null) err('أبعد لقطة: قسمها محذوف وما زال لها موضع')
    }
    // النص نفسه مكرر في القسم: الأقرب إلى k
    {
      const dup = { ...a, k: a.k + 50 }
      if (resolveAnchor(scene, unit, shots, dup) !== target) err('أبعد لقطة: البصمة الوحيدة لا تُختار')
    }
  }
  {
    // بصمة مكررة: قسم فيه بندان بالنص نفسه، والموضع المحفوظ عند الثاني
    const { s: scene, u: unit } = s05
    const si = scene.sections.findIndex((x) => x.blocks.some((b) => b.t === 'list' && b.items.length >= 3))
    const bi = scene.sections[si].blocks.findIndex((b) => b.t === 'list' && b.items.length >= 3)
    const list = scene.sections[si].blocks[bi] as Extract<Booklet['units'][number]['scenes'][number]['sections'][number]['blocks'][number], { t: 'list' }>
    const twin = { ...scene, sections: scene.sections.map((x, k) => (k === si ? { ...x, blocks: x.blocks.map((b, j) => (j === bi ? { ...list, items: [list.items[0], list.items[1], list.items[0]] } : b)) } : x)) }
    const sh = buildShots(twin, false)
    const at = sh.findIndex((x) => x.kind === 'block' && x.sec === si && x.block === bi && x.item === 2)
    const a = anchorOf(twin, unit, sh, at)
    if (resolveAnchor(twin, unit, sh, a) !== at) err('أبعد لقطة: النص المكرر لا يختار الأقرب إلى k')
  }

  // ورقة «ارجعي للقطة»: لا id ثابت فيها، فلا يتكرر معرّف بين الورقة والصفحة تحتها
  for (const u of booklet.units)
    for (const s of u.scenes)
      for (const sec of s.sections) {
        const html = render(<SheetBody sec={sec} titleId="SHEET-T" onClose={() => {}} />)
        const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
        if (ids.join() !== 'SHEET-T') err(`ورقة ${sec.num}: معرّفات ثابتة ${ids.filter((x) => x !== 'SHEET-T').join(' ')}`)
        if (/<a [^>]*class="note-target"(?![^>]*target="_blank")/.test(html)) err(`ورقة ${sec.num}: [رابط] لا يفتح في نافذة جديدة`)
      }

  return { rows, partRows }
}
