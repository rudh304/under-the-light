// بنية المحتوى بعد تحليل content/u*.md وقت البناء.
// النصوص هنا للعرض: أقواس الصفحات (ص…) محذوفة منها، والصفحات محفوظة في حقول page/pages فقط.

export type NoteKind = 'trap' | 'link' | 'study'

export type Pages = [number, number]

export interface ListItem {
  n?: number // رقم البند في القوائم المرقمة كما في الملف
  text: string
  page: number
  icon?: string // أيقونة من content/icons.json (للعرض فقط)
  children: Block[]
}

export interface ListBlock {
  t: 'list'
  ordered: boolean
  items: ListItem[]
}

export interface ParaBlock {
  t: 'p'
  text: string
  page: number
  icon?: string
}

export interface TableBlock {
  t: 'table'
  id: string
  head: string[]
  rows: string[][]
  page: number
  rowIcons?: (string | undefined)[]
}

export interface CodeBlock {
  t: 'code'
  lang: string // html · css · javascript · '' للصيغ العامة
  code: string // حرفيًا كما في الملف
  page: number
}

export interface LinkTarget {
  href: string // #مُعرّف القسم في الكتيّب
  scene: string
  label: string
}

export interface NoteBlock {
  t: 'note'
  kind: NoteKind
  text: string
  page: number
  targets?: LinkTarget[] // لـ[رابط]: الأقسام المذكورة بأرقام صفحاتها
}

export type Block = ParaBlock | ListBlock | TableBlock | CodeBlock | NoteBlock

export interface Section {
  id: string // s07--2-1-3
  num: string
  title: string
  pages: Pages
  blocks: Block[]
  icon?: string
}

// عنوان «#» داخل الملف (فصل)، يظهر أعلى أول مشهد يبدأ بعده
export interface ChapterHead {
  kicker?: string // «الوحدة الأولى» قبل « · » في عناوين ملفات الوحدة الأولى
  title: string
  pages?: Pages
  intro: Block[]
}

export interface Scene {
  id: string // s01
  n: number
  title: string // من جدول CLAUDE.md
  place: string // سطر المكان من STORY.md حرفيًا
  file: string
  pages: Pages // من جدول CLAUDE.md
  chapter?: ChapterHead
  sections: Section[]
}

export interface Unit {
  n: number
  title: string
  pages?: Pages
  objectives: { label: string; text: string; page: number } // «أهداف الوحدة …» أعلى الملف
  intro: Block[] // بقية ما فوق أول عنوان (مثل [مذاكرة] الأكواد)
  scenes: Scene[]
}

export interface Booklet {
  units: Unit[]
}
