// أيقونات المحتوى من content/icons.json (للعرض فقط، لا تغيّر نصًا): تُربط بالأقسام والبنود وقت البناء.
import type { Block, Booklet, Section } from './types'

export interface IconsFile {
  sections: Record<string, Record<string, string>> // «u1-ch3.md» ← رقم القسم ← اسم الأيقونة
  items: { file: string; section: string; match: string; icon: string }[]
}

export interface IconReport {
  missingSections: string[] // مفاتيح بلا قسم
  missingMatches: string[] // match لم يوجد في قسمه
  repeated: string[] // match وُجد في أكثر من موضع (تُوضع على أولها)
  names: string[] // كل الأيقونات المستعملة
  placed: { sections: number; items: number }
}

// كما في ملاحظة icons.json: أول 60 حرفًا من النص بعد حذف ** و` والترقيم
export const head60 = (s: string) =>
  s
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/^\s*\d+[.-]\s*/, '')
    .slice(0, 60)

type Target = { text: string; set: (icon: string) => void }

// كل ما يحمل أيقونة في القسم بترتيبه: الفقرات والبنود (بما تحتها) وصفوف الجداول
function targets(sec: Section): Target[] {
  const out: Target[] = []
  const visit = (blocks: Block[]) => {
    for (const b of blocks) {
      if (b.t === 'p') out.push({ text: b.text, set: (i) => (b.icon = i) })
      else if (b.t === 'list')
        for (const it of b.items) {
          out.push({ text: it.text, set: (i) => (it.icon = i) })
          visit(it.children)
        }
      else if (b.t === 'table')
        b.rows.forEach((r, ri) =>
          out.push({
            text: r.join(' '),
            set: (i) => {
              b.rowIcons ??= []
              b.rowIcons[ri] = i
            },
          }),
        )
    }
  }
  visit(sec.blocks)
  return out
}

export function applyIcons(booklet: Booklet, icons: IconsFile): IconReport {
  const report: IconReport = { missingSections: [], missingMatches: [], repeated: [], names: [], placed: { sections: 0, items: 0 } }
  const find = (file: string, num: string) => {
    const name = file.replace(/\.md$/, '')
    for (const u of booklet.units) for (const s of u.scenes) if (s.file === name) for (const sec of s.sections) if (sec.num === num) return sec
    return undefined
  }
  const names = new Set<string>()

  for (const [file, map] of Object.entries(icons.sections)) {
    for (const [num, icon] of Object.entries(map)) {
      const sec = find(file, num)
      if (!sec) {
        report.missingSections.push(`${file} ${num}`)
        continue
      }
      sec.icon = icon
      names.add(icon)
      report.placed.sections++
    }
  }

  for (const it of icons.items) {
    const sec = find(it.file, it.section)
    if (!sec) {
      report.missingMatches.push(`${it.file} ${it.section}: القسم غير موجود`)
      continue
    }
    const hits = targets(sec).filter((t) => head60(t.text).includes(it.match))
    if (!hits.length) {
      report.missingMatches.push(`${it.file} ${it.section}: «${it.match}»`)
      continue
    }
    if (hits.length > 1) report.repeated.push(`${it.file} ${it.section}: «${it.match}» في ${hits.length} مواضع`)
    hits[0].set(it.icon)
    names.add(it.icon)
    report.placed.items++
  }
  report.names = [...names].sort()
  return report
}
