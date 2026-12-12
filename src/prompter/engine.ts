// خلط العرض وتصحيح الإجابات. نقي، يستخدمه الملقّن الآن والبروفات في المرحلة 3.
import type { Question } from './types'

export function shuffle<T>(arr: readonly T[], rand: () => number = Math.random): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const isIdentity = (p: number[]) => p.every((v, i) => v === i)

// ترتيب عرض لا يطابق الترتيب الصحيح (لعناصر order ويمين match)
export function scramble(n: number, rand: () => number = Math.random): number[] {
  if (n < 2) return range(n)
  let p = shuffle(range(n), rand)
  for (let k = 0; k < 20 && isIdentity(p); k++) p = shuffle(range(n), rand)
  return isIdentity(p) ? [...range(n).slice(1), 0] : p
}

// ما يُعرض بعد الخلط: فهارس العناصر الأصلية بترتيب العرض
export function displayOrder(q: Question, rand: () => number = Math.random): number[] {
  switch (q.type) {
    case 'mcq':
      return shuffle(range(q.options.length), rand)
    case 'order':
      return scramble(q.items.length, rand)
    case 'match':
      return scramble(q.pairs.length, rand)
    case 'tf':
      return [0, 1]
  }
}

// الإجابات بالفهارس الأصلية:
// mcq: الخيار · tf: true/false · order: ترتيب الفهارس كما رتّبتها · match: لكل يسار فهرس اليمين المختار
export type Answer = number | boolean | number[]

export function isCorrect(q: Question, a: Answer): boolean {
  switch (q.type) {
    case 'mcq':
      return a === q.answer
    case 'tf':
      return a === q.answer
    case 'order':
    case 'match':
      return Array.isArray(a) && a.length === (q.type === 'order' ? q.items.length : q.pairs.length) && isIdentity(a)
  }
}
