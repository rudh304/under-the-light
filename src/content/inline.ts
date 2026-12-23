// تحليل النص داخل السطر: **عريض** و`كود` والأوصاف بين قوسين
export type InlineNode = string | { b: InlineNode[] } | { c: string } | { d: InlineNode[] }

// أوصاف تُعرض بخط أصغر وخافت: (الناتج: …) و(نافذة …)، والوصفان الباقيان بعد حذف كلمة «صورة» (قرار رغد):
// «(`<html>` يحوي…» في 2.0.3 و«("الصفحة بدون CSS"…» في 3.1. يبدأ النمط بـ^ واحدة، فـcheck:content يبني منه نمطًا عامًا
export const DESC_RE = /^\((?:(?:الناتج|نافذة)[\s:]|`<html>` يحوي|"الصفحة بدون CSS")/

// نهاية القوس المتوازن بدءًا من i (يتخطى الكود السطري)
function closeParen(s: string, i: number): number {
  let depth = 0
  for (let j = i; j < s.length; j++) {
    const ch = s[j]
    if (ch === '`') {
      const k = s.indexOf('`', j + 1)
      if (k < 0) return -1
      j = k
    } else if (ch === '(') depth++
    else if (ch === ')' && --depth === 0) return j
  }
  return -1
}

export function parseInline(s: string, inDesc = false): InlineNode[] {
  const out: InlineNode[] = []
  let bold: InlineNode[] | null = null // العريض مفتوح
  let buf = ''
  const cur = () => bold ?? out
  const flush = () => {
    if (buf) cur().push(buf)
    buf = ''
  }
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (ch === '`') {
      const k = s.indexOf('`', i + 1)
      if (k > i) {
        flush()
        cur().push({ c: s.slice(i + 1, k) })
        i = k
        continue
      }
    }
    if (ch === '*' && s[i + 1] === '*') {
      flush()
      if (bold) bold = null
      else {
        bold = []
        out.push({ b: bold })
      }
      i++
      continue
    }
    if (!inDesc && ch === '(' && DESC_RE.test(s.slice(i))) {
      const k = closeParen(s, i)
      if (k > 0) {
        flush()
        cur().push({ d: parseInline(s.slice(i, k + 1), true) })
        i = k
        continue
      }
    }
    buf += ch
  }
  flush()
  return out
}

// النص بلا وسوم العرض: لـ aria-label وما يُقرأ نصًا خالصًا
export const plainText = (s: string) => s.replace(/\*\*/g, '').replace(/`/g, '')

// وصف يملأ السطر كله: يُعرض البند أو الفقرة كلها بخط الوصف
export const isWholeDesc = (nodes: InlineNode[]) => nodes.length === 1 && typeof nodes[0] !== 'string' && 'd' in nodes[0]
