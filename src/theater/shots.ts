// اللقطات: كل فقرة أو جدول أو كتلة كود أو ملاحظة لقطة، وكل بند في قائمة (بما تحته) لقطة.
// وفي أول مشهد من الوحدة تكون مقدمتها اللقطة الأولى إن وُجدت (بلا «أهداف الوحدة»، فهي لا تُعرض).
import type { Scene } from '../content/types'

export type Shot = { kind: 'intro' } | { kind: 'block'; sec: number; block: number; item?: number }

export function buildShots(scene: Scene, withIntro: boolean): Shot[] {
  const shots: Shot[] = withIntro ? [{ kind: 'intro' }] : []
  scene.sections.forEach((sec, si) =>
    sec.blocks.forEach((b, bi) => {
      if (b.t === 'list') b.items.forEach((_, ii) => shots.push({ kind: 'block', sec: si, block: bi, item: ii }))
      else shots.push({ kind: 'block', sec: si, block: bi })
    }),
  )
  return shots
}

// فهرس اللقطة لكل موضع، ليعرف المشهد حالة كل كتلة وبند
export function shotIndex(shots: Shot[]) {
  const map = new Map<string, number>()
  shots.forEach((s, i) => map.set(s.kind === 'intro' ? 'intro' : `${s.sec}:${s.block}:${s.item ?? ''}`, i))
  return (sec: number, block: number, item?: number) => map.get(`${sec}:${block}:${item ?? ''}`)!
}

// أول لقطة في كل قسم (للعنوان وللدخول من رابط قسم)
export const firstShotOf = (shots: Shot[], sec: number) => shots.findIndex((s) => s.kind === 'block' && s.sec === sec)
