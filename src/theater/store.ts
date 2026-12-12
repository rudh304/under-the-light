// ما يحفظه المسرح: نتائج البروفات (ومنها المشاهد التي رُفعت ستارتها)، ووضع «من مقعد المتفرّج».
import { persisted } from '../storage'

export const PASS_SCORE = 4 // 4 من 5 ترفع الستارة
export const CUES = 5

export interface Result {
  best: number
  passed: boolean
}
type Results = Record<string, Result>

const isResults = (x: unknown): x is Results =>
  !!x &&
  typeof x === 'object' &&
  !Array.isArray(x) &&
  Object.values(x).every((r) => !!r && typeof r === 'object' && typeof (r as Result).best === 'number' && typeof (r as Result).passed === 'boolean')
export const rehearsals = persisted<Results>('rehearsals', {}, isResults)

export function saveRehearsal(scene: string, score: number) {
  rehearsals.set((r) => {
    const old = r[scene]
    return { ...r, [scene]: { best: Math.max(old?.best ?? 0, score), passed: !!old?.passed || score >= PASS_SCORE } }
  })
}

const isBool = (x: unknown): x is boolean => typeof x === 'boolean'
export const spectator = persisted<boolean>('spectator', false, isBool)

// سطر التعريف بالوضع يظهر أول مرة يُشغَّل فيها على هذا الجهاز فقط، 4 ثوانٍ
export const HINT_MS = 4000
const hintSeen = persisted<boolean>('spectator-hint', false, isBool)

// ظهور السطر الآن (في الذاكرة فقط)
let hintOn = false
const hintListeners = new Set<() => void>()
export const spectatorHint = {
  get: () => hintOn,
  subscribe: (l: () => void) => {
    hintListeners.add(l)
    return () => {
      hintListeners.delete(l)
    }
  },
}
let hintTimer: ReturnType<typeof setTimeout> | undefined
function showHint() {
  hintOn = true
  hintListeners.forEach((l) => l())
  clearTimeout(hintTimer)
  hintTimer = setTimeout(() => {
    hintOn = false
    hintListeners.forEach((l) => l())
  }, HINT_MS)
}

export function setSpectator(on: boolean) {
  spectator.set(() => on)
  if (on && !hintSeen.get()) {
    hintSeen.set(() => true)
    showHint()
  }
}
export const toggleSpectator = () => setSpectator(!spectator.get())

export type SceneState = 'off' | 'lit' | 'raised'

// المشهد الأول مفتوح، وكل مشهد يُفتح حين تُرفع ستارة الذي قبله؛ و«من مقعد المتفرّج» يفتح الكل
export function sceneStates(order: string[], results: Results, spectatorOn: boolean): Record<string, SceneState> {
  const out: Record<string, SceneState> = {}
  order.forEach((id, i) => {
    if (results[id]?.passed) out[id] = 'raised'
    else if (spectatorOn || i === 0 || results[order[i - 1]]?.passed) out[id] = 'lit'
    else out[id] = 'off'
  })
  return out
}
