// يحضّر content/questions.json لصندوق الملقّن وقت البناء: يتحقق من كل سؤال، ويربطه بقسمه في الكتيّب، ويحذف page.
import { sectionForPage } from '../content/parse'
import type { Booklet } from '../content/types'
import type { Cloze, Prompter, Question, SceneRef, WhoseGroup } from './types'

type Raw = Record<string, unknown>

const isStr = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0
const isStrs = (x: unknown, min: number): x is string[] => Array.isArray(x) && x.length >= min && x.every(isStr)

export function prepareQuestions(raw: { questions: Raw[]; whose: Raw[] }, booklet: Booklet): Prompter {
  const scenes: SceneRef[] = booklet.units.flatMap((u) => u.scenes.map((s) => ({ id: s.id, n: s.n, unit: u.n, title: s.title })))
  const ids = new Set<string>()
  const fail = (id: unknown, msg: string): never => {
    throw new Error(`questions.json: ${String(id)}: ${msg}`)
  }
  const hrefFor = (id: unknown, page: unknown, scene?: string) => {
    if (typeof page !== 'number') return fail(id, 'بلا page')
    const hit = sectionForPage(booklet.units, page, scene)
    if (!hit) return fail(id, `الصفحة لا تقع في قسم من ${scene ?? 'أي مشهد'}`)
    return { href: `/booklet#${hit.sec.id}`, scene: hit.scene.id }
  }

  const questions: Question[] = []
  const cloze: Cloze[] = []
  for (const r of raw.questions) {
    const id = r.id
    if (!isStr(id)) fail(id, 'بلا id')
    if (ids.has(id as string)) fail(id, 'id مكرر')
    ids.add(id as string)
    if (!isStr(r.scene) || !scenes.some((s) => s.id === r.scene)) fail(id, `مشهد غير موجود: ${String(r.scene)}`)
    const { href, scene } = hrefFor(id, r.page, r.scene as string)
    const base = { id: id as string, scene, href }

    if (r.type === 'cloze') {
      if (!isStr(r.start) || !isStr(r.end)) fail(id, 'cloze بلا start أو end')
      cloze.push({ ...base, start: r.start as string, end: r.end as string })
      continue
    }
    if (!isStr(r.q) || !isStr(r.why)) fail(id, 'بلا q أو why')
    if (r.wrong !== undefined && !isStr(r.wrong)) fail(id, 'wrong فارغ')
    const ex = { ...base, q: r.q as string, why: r.why as string, ...(r.wrong ? { wrong: r.wrong as string } : {}) }
    switch (r.type) {
      case 'mcq':
        if (!isStrs(r.options, 2)) fail(id, 'options ناقصة')
        if (!Number.isInteger(r.answer) || (r.answer as number) < 0 || (r.answer as number) >= (r.options as string[]).length)
          fail(id, 'answer خارج الخيارات')
        questions.push({ ...ex, type: 'mcq', options: r.options as string[], answer: r.answer as number })
        break
      case 'tf':
        if (typeof r.answer !== 'boolean') fail(id, 'answer ليس صح/خطأ')
        questions.push({ ...ex, type: 'tf', answer: r.answer as boolean })
        break
      case 'order':
        if (!isStrs(r.items, 2)) fail(id, 'items ناقصة')
        if (new Set(r.items as string[]).size !== (r.items as string[]).length) fail(id, 'items مكررة')
        questions.push({ ...ex, type: 'order', items: r.items as string[] })
        break
      case 'match': {
        const pairs = r.pairs
        if (!Array.isArray(pairs) || pairs.length < 2 || !pairs.every((p) => isStrs(p, 2) && (p as string[]).length === 2))
          fail(id, 'pairs غير صالحة')
        if (new Set((pairs as string[][]).map((p) => p[1])).size !== (pairs as string[][]).length) fail(id, 'يمين المطابقة مكرر')
        questions.push({ ...ex, type: 'match', pairs: pairs as [string, string][] })
        break
      }
      default:
        fail(id, `نوع غير معروف: ${String(r.type)}`)
    }
  }

  const whose: WhoseGroup[] = raw.whose.map((g) => {
    const id = g.id
    if (!isStr(id) || !isStr(g.a) || !isStr(g.b) || !Array.isArray(g.lines)) fail(id, 'مجموعة «لمن» ناقصة')
    if (ids.has(id as string)) fail(id, 'id مكرر')
    ids.add(id as string)
    return {
      id: id as string,
      a: g.a as string,
      b: g.b as string,
      lines: (g.lines as Raw[]).map((l, i) => {
        if (!isStr(l.text) || (l.owner !== 'a' && l.owner !== 'b')) fail(id, `السطر ${i + 1} ناقص`)
        const lid = `${id as string}-${i + 1}`
        return { id: lid, group: id as string, text: l.text as string, owner: l.owner as 'a' | 'b', ...hrefFor(lid, l.page) }
      }),
    }
  })

  return { units: booklet.units.map((u) => ({ n: u.n, title: u.title })), scenes, questions, cloze, whose }
}
