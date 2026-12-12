// نصوص التذييل من قسم «التذييل» في DESIGN.md (وقت البناء)، فلا تُنسخ داخل المكونات
export interface Footer {
  verse: [string, string]
  poet: string
  dua: string
  name: string
  x: string
  linkedin: string
}

export function parseFooter(design: string): Footer {
  const sec = design.replace(/\r/g, '').split('## التذييل')[1]?.split('\n## ')[0]
  if (!sec) throw new Error('DESIGN.md: لا يوجد قسم «التذييل»')
  const quoted = sec
    .split('\n')
    .filter((l) => l.startsWith('>'))
    .map((l) => l.replace(/^>\s?/, '').trim())
  // البيت قبل «— القائل»
  const pi = quoted.findIndex((l) => l.startsWith('—'))
  const verse = quoted.slice(0, pi)
  const poet = quoted[pi]?.replace(/^—\s*/, '')
  // بعد البيت: «الدعاء»، ثم قبعة التخرج و«الاسم»
  const rest = sec.slice(sec.indexOf(quoted[pi] ?? '\u0000'))
  const dua = rest.match(/ثم «([^»]+)»/)?.[1]
  const name = rest.match(/قبعة التخرج و«([^»]+)»/)?.[1]
  const x = sec.match(/X \((https:\/\/x\.com\/[^)\s]+)\)/)?.[1]
  const linkedin = sec.match(/LinkedIn \((https:\/\/www\.linkedin\.com\/[^)\s]+)\)/)?.[1]
  if (pi < 0 || verse.length !== 2 || !poet || !dua || !name || !x || !linkedin)
    throw new Error('DESIGN.md: «التذييل» ناقص (البيت، القائل، الدعاء، الاسم، الرابطان)')
  return { verse: verse as [string, string], poet, dua, name, x, linkedin }
}
