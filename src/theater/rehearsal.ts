// بناء البروفة: خمس إشارات من questions.json (بلا cloze)، منها إشارتان على الأقل من tf أو order أو match في المشهد،
// وإشارة واحدة من المشهد السابق إن وُجد. ويجوز أن تكمل الباقي «خطأ في البروفة» و«ترتيب المشهد» من code-drills،
// لكنها لا تُحسب ضمن الإشارتين. ولا تدخل الخشبة الحية.
import { shuffle } from '../prompter/engine'
import type { Item } from '../prompter/Runner'
import type { Question } from '../prompter/types'
import type { Bug, Parsons } from '../drills/types'
import { CUES } from './store'

export interface Pools {
  questions: Question[]
  bugs: Bug[]
  parsons: Parsons[]
}

// «ارجعي للقطة» في البروفة يفتح القسم داخل المشهد لا في الكتيّب
const inScene = (href: string, scene: string) => href.replace(/^\/booklet#/, `/scene/${scene}#`)

export const NON_MCQ = (q: Question) => q.type === 'tf' || q.type === 'order' || q.type === 'match'

export function buildRehearsal(scene: string, prev: string | undefined, pools: Pools, rand: () => number = Math.random): Item[] {
  const mine = pools.questions.filter((q) => q.scene === scene)
  const non = shuffle(mine.filter(NON_MCQ), rand)
  if (non.length < 2) throw new Error(`${scene}: أقل من سؤالين من غير mcq`)
  const picked: Item[] = non.slice(0, 2).map((q) => ({ kind: 'q', q: { ...q, href: inScene(q.href, scene) } }))

  if (prev) {
    const fromPrev = shuffle(
      pools.questions.filter((q) => q.scene === prev),
      rand,
    )[0]
    if (fromPrev) picked.push({ kind: 'q', q: { ...fromPrev, href: inScene(fromPrev.href, prev) } })
  }

  // البقية من المشهد: أسئلته الباقية، و«خطأ في البروفة» و«ترتيب المشهد» إضافاتٍ
  const used = new Set(picked.map((it) => (it.kind === 'q' ? it.q.id : '')))
  const rest: Item[] = shuffle(
    [
      ...mine.filter((q) => !used.has(q.id)).map((q): Item => ({ kind: 'q', q: { ...q, href: inScene(q.href, scene) } })),
      ...pools.bugs.filter((b) => b.scene === scene).map((b): Item => ({ kind: 'b', bug: { ...b, href: inScene(b.href, scene) } })),
      ...pools.parsons.filter((p) => p.scene === scene).map((p): Item => ({ kind: 'p', parsons: { ...p, href: inScene(p.href, scene) } })),
    ],
    rand,
  )
  picked.push(...rest.slice(0, CUES - picked.length))
  if (picked.length !== CUES) throw new Error(`${scene}: لا تكفي الإشارات لبروفة من ${CUES}`)
  return shuffle(picked, rand)
}
