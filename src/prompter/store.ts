// ما يحفظه الملقّن: «أخطائي» وأسطر الإكمال المنسية فقط.
import { persisted } from '../storage'

// «أخطائي»: id سؤال أو سطر «لمن» ← عدد الإجابات الصحيحة المتتالية منذ آخر خطأ (0 أو 1)
type Mistakes = Record<string, number>
const isMistakes = (x: unknown): x is Mistakes =>
  !!x && typeof x === 'object' && !Array.isArray(x) && Object.values(x).every((v) => v === 0 || v === 1)
export const mistakes = persisted<Mistakes>('mistakes', {}, isMistakes)

// صحيحتان متتاليتان تُخرجان السؤال، وأي خطأ يعيد العدّ من الصفر
export const STREAK_TO_CLEAR = 2

export function record(id: string, correct: boolean) {
  mistakes.set((m) => {
    if (!correct) return { ...m, [id]: 0 }
    if (!(id in m)) return m
    const next = { ...m }
    const streak = m[id] + 1
    if (streak >= STREAK_TO_CLEAR) delete next[id]
    else next[id] = streak
    return next
  })
}

// أسطر «أكملي السطر» المنسية: تعود أولًا في الجلسة التالية
const isIds = (x: unknown): x is string[] => Array.isArray(x) && x.every((v) => typeof v === 'string')
export const forgotten = persisted<string[]>('forgotten', [], isIds)

export function markCloze(id: string, remembered: boolean) {
  forgotten.set((f) => (remembered ? f.filter((x) => x !== id) : f.includes(id) ? f : [...f, id]))
}
