// المشهدان الطويلان مقسّمان إلى أجزاء بأقسامها (PROMPT-fixes.md 2.3). يبقى المشهد واحدًا بمعرّفه وبروفته،
// والجزء يحدد ما يظهر على الخشبة وصف المقاعد والعدّاد فقط. ويتحقق check:content أن الأجزاء تغطي كل الأقسام بترتيبها.
import type { Scene } from '../content/types'
import type { Shot } from './shots'

export const PARTS: Record<string, string[][]> = {
  s04: [['3.10', '3.11'], ['3.12'], ['3.13', '3.14']],
  s05: [['4.1', '4.2', '4.3'], ['4.4'], ['4.5'], ['4.6']],
}

export interface Part {
  secs: number[] // فهارس الأقسام في المشهد
  start: number // أول لقطة (فهرس في المشهد كله)
  end: number // آخر لقطة
}

// أجزاء المشهد بلقطاتها، أو null للمشهد غير المقسّم
export function partsOf(scene: Scene, shots: Shot[]): Part[] | null {
  const def = PARTS[scene.id]
  if (!def) return null
  return def.map((nums) => {
    const secs = nums.map((n) => scene.sections.findIndex((s) => s.num === n))
    const idx = shots.flatMap((s, i) => (s.kind === 'intro' ? (secs.includes(0) ? [i] : []) : secs.includes(s.sec) ? [i] : []))
    return { secs, start: idx[0], end: idx[idx.length - 1] }
  })
}

export const partAt = (parts: Part[], shot: number) => Math.max(0, parts.findIndex((p) => shot >= p.start && shot <= p.end))
