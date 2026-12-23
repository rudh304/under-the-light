// أدوات رسم الخرائط: خانات بنص ملفوف، وحواف، وجداول متساوية الصفوف. كل الأبعاد بوحدات viewBox.
// النص في الخانات مقاطع حرفية من content/ (يتحقق منها check:content)، إلا ما عُلّم ui (عناوين من DESIGN.md).

export interface Text {
  t: string
  ui?: boolean // عنوان واجهة من DESIGN.md (لا يُطلب حرفيًا من المحتوى)
  mono?: boolean // كود: Plex Mono وltr
  strong?: boolean
}
export type TextIn = string | Text

export interface Line {
  t: string
  rtl: boolean
  mono: boolean
  strong: boolean
}

export interface Cell {
  id: string
  x: number
  y: number
  w: number
  h: number
  texts: Text[] // للتحقق الحرفي
  lines: Line[]
  kind: 'node' | 'head' | 'label' | 'note'
  // ثابتة: لا تُطمس في «أطفئي الإضاءة» (العناوين، و«لم تذكره السلايدات»)
  fixed?: boolean
  col?: number // للخريطة ذات الأعمدة القابلة للإخفاء
}

export interface Edge {
  x1: number
  y1: number
  x2: number
  y2: number
  dashed?: boolean
  arrow?: boolean
}

export interface Frame {
  x: number
  y: number
  w: number
  h: number
  dashed?: boolean
}

export interface Layout {
  w: number
  h: number
  cells: Cell[]
  edges: Edge[]
  frames: Frame[]
  wide?: boolean // أعرض من الجوال: يمرر أفقيًا داخل حاويته
}

export const FONT = 13
export const LH = 19
export const PAD = 9

const AR = /[؀-ۿ]/
const norm = (x: TextIn): Text => (typeof x === 'string' ? { t: x } : x)

// عرض تقريبي للنص بخط 13px (بحذر: لا يخرج النص من خانته)
function textWidth(s: string, mono: boolean) {
  let w = 0
  for (const ch of s) w += mono ? 7.9 : AR.test(ch) ? 6.6 : /[A-Z]/.test(ch) ? 8.4 : ch === ' ' ? 3.6 : 7.2
  return w
}

// الكود بين ` داخل نص عربي: عزل ltr (LRI … PDI) فلا تنقلب رموزه، ويُغلق العزل في آخر كل سطر ويُفتح في التالي
const LRI = '⁦'
const PDI = '⁩'
function isolate(lines: string[]): string[] {
  let open = false
  return lines.map((s) => {
    let out = open ? LRI : ''
    for (const ch of s) {
      if (ch === '`') {
        open = !open
        out += open ? LRI : PDI
      } else out += ch
    }
    return open ? out + PDI : out
  })
}

function wrap(t: Text, max: number): Line[] {
  const words = t.t.split(' ')
  const out: string[] = []
  let cur = ''
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w
    if (cur && textWidth(next.replace(/`/g, ''), !!t.mono) > max) {
      out.push(cur)
      cur = w
    } else cur = next
  }
  if (cur) out.push(cur)
  return isolate(out).map((s) => ({ t: s, rtl: !t.mono && AR.test(t.t), mono: !!t.mono, strong: !!t.strong }))
}

export function linesOf(texts: TextIn[], w: number): Line[] {
  return texts.map(norm).flatMap((t) => wrap(t, w - PAD * 2))
}

export const heightOf = (lines: Line[]) => PAD * 2 + Math.max(1, lines.length) * LH - (LH - FONT) + 4

export function cell(id: string, texts: TextIn[], x: number, y: number, w: number, opts: Partial<Cell> = {}): Cell {
  const t = texts.map(norm)
  const lines = linesOf(t, w)
  return { id, x, y, w, h: heightOf(lines), texts: t, lines, kind: 'node', ...opts }
}

// صف من خانات بارتفاع واحد (أعلى خانة)
export function row(cells: Cell[]): Cell[] {
  const h = Math.max(...cells.map((c) => c.h))
  cells.forEach((c) => (c.h = h))
  return cells
}

export const bottom = (c: Cell) => c.y + c.h
export const midX = (c: Cell) => c.x + c.w / 2
export const midY = (c: Cell) => c.y + c.h / 2

export interface TableSpec {
  id: string
  colW: number
  headW?: number // عمود عناوين الصفوف (يمين)
  colHeads: TextIn[]
  rowHeads?: TextIn[]
  // لكل صف: لكل عمود نصوص الخانة، أو { span } لدمج الخانة مع ما يليها، أو { note } لخانة ملاحظة ثابتة
  rows: (TextIn[] | { span: number; texts: TextIn[] } | { note: TextIn })[][]
  hidden?: Set<number>
}

const GAP = 6

// جدول من اليمين لليسار: عمود العناوين ثم الأعمدة الظاهرة
export function table(spec: TableSpec): Layout {
  const visible = spec.colHeads.map((_, i) => i).filter((i) => !spec.hidden?.has(i))
  const headW = spec.rowHeads ? (spec.headW ?? 90) : 0
  const W = headW + visible.length * (spec.colW + GAP) + (spec.rowHeads ? GAP : 0) - GAP
  // x من اليمين: العمود الأول بجانب عمود العناوين
  const colX = (i: number) => W - headW - (spec.rowHeads ? GAP : 0) - (visible.indexOf(i) + 1) * spec.colW - visible.indexOf(i) * GAP
  const cells: Cell[] = []
  let y = 0
  const heads = row(visible.map((i) => cell(`${spec.id}-h${i}`, [spec.colHeads[i]], colX(i), y, spec.colW, { kind: 'head', fixed: true, col: i })))
  cells.push(...heads)
  y = bottom(heads[0]) + GAP
  spec.rows.forEach((r, ri) => {
    const line: Cell[] = []
    if (spec.rowHeads) line.push(cell(`${spec.id}-r${ri}`, [spec.rowHeads[ri]], W - headW, y, headW, { kind: 'head', fixed: true }))
    let skip = 0
    r.forEach((c, ci) => {
      if (skip > 0) {
        skip--
        return
      }
      if (spec.hidden?.has(ci)) return
      const id = `${spec.id}-${ri}-${ci}`
      if ('note' in c) line.push(cell(id, [c.note], colX(ci), y, spec.colW, { kind: 'note', fixed: true, col: ci }))
      else if ('span' in c) {
        const cols = Array.from({ length: c.span }, (_, k) => ci + k).filter((k) => !spec.hidden?.has(k))
        skip = c.span - 1
        const w = cols.length * spec.colW + (cols.length - 1) * GAP
        line.push(cell(id, c.texts, colX(cols[cols.length - 1]), y, w, { col: ci }))
      } else line.push(cell(id, c, colX(ci), y, spec.colW, { col: ci }))
    })
    row(line)
    cells.push(...line)
    y = bottom(line[0]) + GAP
  })
  return { w: W, h: y - GAP, cells, edges: [], frames: [] }
}
