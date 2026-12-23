// «ترتيب المشهد»: أي سطر يُقبل في كل موضع. السطر نفسه، أو أي سطر من مجموعة swap التي يقع فيها الموضع.
// يُستخدم في تلوين كل سطر وفي الحكم على التمرين كله (والبروفة تأخذ الحكم نفسه).
import type { Parsons } from './types'

type Order = Pick<Parsons, 'lines' | 'swap'>

export function slotOk(d: Order, pos: number, text: string): boolean {
  if (pos >= d.lines.length) return false
  const group = d.swap.find((g) => g.includes(pos)) ?? [pos]
  return group.some((j) => d.lines[j] === text)
}

// الترتيب كله صحيح: كل الأسطر على الخشبة، وكل سطر في موضع يقبله (لا تكرار، فكل موضع يأخذ سطرًا واحدًا)
export function orderOk(d: Order, texts: string[]): boolean {
  if (texts.length !== d.lines.length) return false
  const used = new Map<string, number>()
  for (const t of texts) used.set(t, (used.get(t) ?? 0) + 1)
  for (const l of d.lines) used.set(l, (used.get(l) ?? 0) - 1)
  return [...used.values()].every((n) => n === 0) && texts.every((t, i) => slotOk(d, i, t))
}
