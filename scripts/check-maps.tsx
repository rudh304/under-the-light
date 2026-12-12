// جزء check:content الخاص بالخرائط والمعامل: كل نص فيها مقطع حرفي من ملفات مشاهدها (بعد حذف ** و`)،
// وكل خريطة تُرسم في مشهدها وفي الكتيّب، وزر «أطفئي الإضاءة» يطمس كل خانة غير ثابتة.
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import type { Block, Booklet } from '../src/content/types'
import { MAPS } from '../src/maps/data'
import { MapSvg } from '../src/maps/MapView'
import { LAB_TEXTS } from '../src/labs/texts'

// نص المشهد كما في الملف: كل عنوان وبند وخلية وكود وملاحظة، بلا ** و` وبمسافات موحدة
export const normalize = (s: string) => s.replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim()

function sceneText(booklet: Booklet, id: string): string {
  const out: string[] = []
  const visit = (blocks: Block[]) => {
    for (const b of blocks) {
      if (b.t === 'p' || b.t === 'note') out.push(b.text)
      else if (b.t === 'code') out.push(b.code)
      else if (b.t === 'table') out.push(...b.head, ...b.rows.flat())
      else
        for (const it of b.items) {
          out.push(it.text)
          visit(it.children)
        }
    }
  }
  for (const u of booklet.units)
    for (const s of u.scenes)
      if (s.id === id) {
        if (s.chapter) out.push(s.chapter.title)
        for (const sec of s.sections) {
          out.push(`${sec.num} ${sec.title}`)
          visit(sec.blocks)
        }
      }
  return out.map(normalize).join('\n')
}

export function checkMaps(booklet: Booklet, err: (m: string) => void) {
  const text = new Map<string, string>()
  const of = (id: string) => {
    if (!text.has(id)) text.set(id, sceneText(booklet, id))
    return text.get(id)!
  }
  const literal = (where: string, sources: string[], t: string) => {
    const n = normalize(t)
    if (!sources.some((s) => of(s).includes(n))) err(`${where}: «${t}» ليس نصًا حرفيًا من ${sources.join(' أو ')}`)
  }

  const rows: { id: string; scene: string; cells: number; hideable: number }[] = []
  for (const m of MAPS) {
    const variants = [new Set<number>(), ...(m.columns ?? []).map((_, i) => new Set([i]))]
    const full = m.build()
    for (const hidden of variants) {
      const layout = m.build(hidden)
      for (const c of layout.cells) for (const t of c.texts) if (!t.ui) literal(`خريطة ${m.id}`, m.sources, t.t)
      // أي خانة تخرج من حدود الخريطة
      for (const c of layout.cells)
        if (c.x < -1 || c.y < -1 || c.x + c.w > layout.w + 1 || c.y + c.h > layout.h + 1) err(`خريطة ${m.id}: الخانة ${c.id} خارج الحدود`)
    }
    // الإطفاء يطمس كل خانة غير ثابتة ويبقي الثابتة
    const lit = renderToStaticMarkup(<StaticRouter location="/"><MapSvg layout={full} title={m.title} dark={false} revealed={new Set()} onReveal={() => {}} /></StaticRouter>)
    const dark = renderToStaticMarkup(<StaticRouter location="/"><MapSvg layout={full} title={m.title} dark revealed={new Set()} onReveal={() => {}} /></StaticRouter>)
    const hideable = full.cells.filter((c) => !c.fixed).length
    const buttons = (dark.match(/role="button"/g) ?? []).length
    if (buttons !== hideable) err(`خريطة ${m.id}: ${buttons} خانة مطموسة من ${hideable}`)
    if ((lit.match(/role="button"/g) ?? []).length) err(`خريطة ${m.id}: خانات مطموسة والإضاءة مضاءة`)
    for (const c of full.cells.filter((x) => x.fixed)) for (const l of c.lines) if (!dark.includes(`>${l.t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}<`)) err(`خريطة ${m.id}: الخانة الثابتة ${c.id} طُمست`)
    rows.push({ id: m.id, scene: m.scene, cells: full.cells.length, hideable })
  }

  for (const lab of LAB_TEXTS) for (const t of lab.texts) literal(`معمل ${lab.id}`, lab.sources, t)
  return rows
}
