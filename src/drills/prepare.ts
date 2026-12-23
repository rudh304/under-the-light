// يحضّر content/code-drills.json وقت البناء: يتحقق من كل تمرين، ويربطه بقسمه في الكتيّب، ويحذف page.
import { sectionForPage } from '../content/parse'
import type { Booklet } from '../content/types'
import type { Bug, Check, Drills, Live, Parsons } from './types'

type Raw = Record<string, unknown>

const isStr = (x: unknown): x is string => typeof x === 'string' && x.length > 0
const isStrs = (x: unknown, min: number): x is string[] => Array.isArray(x) && x.length >= min && x.every((s) => typeof s === 'string')
const isIdx = (x: unknown, len: number) => Number.isInteger(x) && (x as number) >= 0 && (x as number) < len

// الحقول المطلوبة لكل نوع شرط (كما في CLAUDE.md)
export const CHECK_FIELDS: Record<Check['type'], string[]> = {
  exists: ['selector'],
  count: ['selector', 'min'],
  text: ['selector', 'equals'],
  textContains: ['selector', 'value'],
  attr: ['selector', 'attr', 'equals'],
  hasAttr: ['selector', 'attr'],
  noAttr: ['selector', 'attr'],
  style: ['selector', 'prop', 'equals'],
  jsVar: ['name', 'equals'],
  bodyTextContains: ['value'],
  bodyTextNotContains: ['value'],
  sourceContains: ['value'],
  clickAlert: ['selector', 'value'],
}

export function prepareDrills(raw: Record<'bugs' | 'parsons' | 'live', Raw[]>, booklet: Booklet, taken: Set<string> = new Set()): Drills {
  const scenes = new Set(booklet.units.flatMap((u) => u.scenes.map((s) => s.id)))
  const fail = (id: unknown, msg: string): never => {
    throw new Error(`code-drills.json: ${String(id)}: ${msg}`)
  }
  const base = (r: Raw) => {
    const id = r.id
    if (!isStr(id)) fail(id, 'بلا id')
    if (taken.has(id as string)) fail(id, 'id مكرر')
    taken.add(id as string)
    if (!isStr(r.scene) || !scenes.has(r.scene)) fail(id, `مشهد غير موجود: ${String(r.scene)}`)
    if (!isStr(r.task)) fail(id, 'بلا task')
    if (typeof r.page !== 'number') fail(id, 'بلا page')
    const hit = sectionForPage(booklet.units, r.page as number, r.scene as string)
    if (!hit) fail(id, `الصفحة لا تقع في قسم من ${String(r.scene)}`)
    return { id: id as string, scene: r.scene as string, task: r.task as string, href: `/booklet#${hit!.sec.id}` }
  }

  const bugs: Bug[] = (raw.bugs ?? []).map((r) => {
    const b = base(r)
    if (!isStrs(r.lines, 1)) fail(b.id, 'lines ناقصة')
    const len = (r.lines as string[]).length
    if (!isIdx(r.wrongLine, len)) fail(b.id, 'wrongLine خارج الحدود')
    const also = r.alsoWrong ?? []
    if (!Array.isArray(also) || also.some((x) => !isIdx(x, len) || x === r.wrongLine) || new Set(also).size !== also.length)
      fail(b.id, 'alsoWrong غير صالحة')
    if (!isStrs(r.fixes, 2) || !isIdx(r.answer, (r.fixes as string[]).length)) fail(b.id, 'answer خارج الحدود')
    if (!isStr(r.why)) fail(b.id, 'بلا why')
    return {
      ...b,
      kind: 'bug',
      lines: r.lines as string[],
      wrongLine: r.wrongLine as number,
      alsoWrong: also as number[],
      fixes: r.fixes as string[],
      answer: r.answer as number,
      why: r.why as string,
    }
  })

  const parsons: Parsons[] = (raw.parsons ?? []).map((r) => {
    const b = base(r)
    if (!isStrs(r.lines, 2)) fail(b.id, 'lines ناقصة')
    if (r.distractors !== undefined && !isStrs(r.distractors, 1)) fail(b.id, 'distractors غير صالحة')
    if (!isStr(r.why)) fail(b.id, 'بلا why')
    // swap: كل مجموعة سطران على الأقل داخل الحدود، ولا يقع سطر في مجموعتين
    const swap = r.swap ?? []
    const len = (r.lines as string[]).length
    const seen = new Set<number>()
    if (!Array.isArray(swap)) fail(b.id, 'swap غير صالحة')
    for (const g of swap as unknown[]) {
      if (!Array.isArray(g) || g.length < 2) fail(b.id, 'مجموعة swap أقل من سطرين')
      for (const x of g as unknown[]) {
        if (!isIdx(x, len)) fail(b.id, `swap: ${String(x)} خارج الحدود`)
        if (seen.has(x as number)) fail(b.id, `swap: السطر ${String(x)} مكرر`)
        seen.add(x as number)
      }
    }
    return { ...b, kind: 'parsons', lines: r.lines as string[], distractors: (r.distractors as string[]) ?? [], swap: swap as number[][], why: r.why as string }
  })

  const live: Live[] = (raw.live ?? []).map((r) => {
    const b = base(r)
    if (typeof r.start !== 'string' || !isStr(r.solution) || !isStr(r.hint)) fail(b.id, 'بلا start أو solution أو hint')
    if (!Array.isArray(r.checks) || !r.checks.length) fail(b.id, 'بلا checks')
    for (const c of r.checks as Raw[]) {
      const fields = CHECK_FIELDS[c.type as Check['type']]
      if (!fields) fail(b.id, `نوع شرط غير معروف: ${String(c.type)}`)
      for (const f of fields) if (c[f] === undefined) fail(b.id, `الشرط ${String(c.type)} بلا ${f}`)
    }
    return { ...b, kind: 'live', start: r.start as string, checks: r.checks as Check[], hint: r.hint as string, solution: r.solution as string }
  })

  return { bugs, parsons, live }
}
