// أبعد لقطة وصلتها الطالبة في كل مشهد («أكملي من اللقطة n» عند العودة). تُحفظ بموضعها في المحتوى لا برقمها:
// معرّف القسم، وترتيب اللقطة داخله، وبصمة نصها. فإن تغيّر عدد اللقطات (حذف مقدمة أو وصف قبلها) تعود إلى
// الجملة نفسها، وإن حُذفت هي فإلى أول قسمها، وإن حُذف القسم فلا موضع.
// يُمسح فقط: بـ«تصفير التقدم»، وعند ارتفاع ستارة المشهد، وإذا لم يعد قسمه موجودًا.
import type { Scene, Unit } from '../content/types'
import { persisted } from '../storage'
import type { Shot } from './shots'

export interface Anchor {
  sec: string // معرّف القسم، أو «intro» لمقدمة الوحدة
  k: number // ترتيب اللقطة داخل القسم (من صفر)
  h: string // بصمة نص اللقطة
}
type Anchors = Record<string, Anchor>

const isAnchor = (a: unknown): a is Anchor =>
  !!a &&
  typeof a === 'object' &&
  typeof (a as Anchor).sec === 'string' &&
  Number.isInteger((a as Anchor).k) &&
  (a as Anchor).k >= 0 &&
  typeof (a as Anchor).h === 'string'
const isAnchors = (x: unknown): x is Anchors => !!x && typeof x === 'object' && !Array.isArray(x) && Object.values(x).every(isAnchor)

export const furthest = persisted<Anchors>('shot', {}, isAnchors)

// FNV-1a بـ32 بت: بصمة قصيرة تكفي للتمييز بين لقطات القسم الواحد
function fingerprint(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}

function contentOf(scene: Scene, unit: Unit, shot: Shot): string {
  if (shot.kind === 'intro') return JSON.stringify(unit.intro)
  const b = scene.sections[shot.sec].blocks[shot.block]
  return JSON.stringify(b.t === 'list' && shot.item !== undefined ? b.items[shot.item] : b)
}

// لقطات القسم بترتيبها (فهارس في المشهد)
const shotsOfSec = (shots: Shot[], si: number) => shots.flatMap((s, i) => (s.kind === 'block' && s.sec === si ? [i] : []))

export function anchorOf(scene: Scene, unit: Unit, shots: Shot[], i: number): Anchor {
  const shot = shots[i]
  const h = fingerprint(contentOf(scene, unit, shot))
  if (shot.kind === 'intro') return { sec: 'intro', k: 0, h }
  return { sec: scene.sections[shot.sec].id, k: shotsOfSec(shots, shot.sec).indexOf(i), h }
}

// فهرس اللقطة المحفوظة في المشهد الآن، أو null إن لم يعد قسمها موجودًا.
// البصمة نفسها داخل القسم، وإن تكررت فالأقرب إلى k؛ وإن لم توجد فأول لقطة في القسم.
export function resolveAnchor(scene: Scene, unit: Unit, shots: Shot[], a: Anchor): number | null {
  if (a.sec === 'intro') return shots[0]?.kind === 'intro' ? 0 : null
  const si = scene.sections.findIndex((s) => s.id === a.sec)
  if (si < 0) return null
  const list = shotsOfSec(shots, si)
  if (!list.length) return null
  let best = -1
  list.forEach((idx, pos) => {
    if (fingerprint(contentOf(scene, unit, shots[idx])) !== a.h) return
    if (best < 0 || Math.abs(pos - a.k) < Math.abs(best - a.k)) best = pos
  })
  return list[best < 0 ? 0 : best]
}

export function saveFurthest(scene: string, a: Anchor) {
  furthest.set((m) => ({ ...m, [scene]: a }))
}
export function clearFurthest(scene: string) {
  furthest.set((m) => {
    if (!(scene in m)) return m
    const next = { ...m }
    delete next[scene]
    return next
  })
}
