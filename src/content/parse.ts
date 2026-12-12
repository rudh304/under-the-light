// محلل ماركداون content/u*.md. يعمل وقت البناء فقط (scripts/build-content.ts).
// يقسم المحتوى إلى المشاهد الـ21 حسب جدول CLAUDE.md، ويحذف أقواس الصفحات من النص المعروض ويحفظها في حقول داخلية.
import type { Block, Booklet, ChapterHead, ListBlock, ListItem, NoteBlock, NoteKind, Pages, Scene, Section, TableBlock, Unit } from './types'

// ---------- أرقام الصفحات ----------
// قوس صفحات مستقل: (ص105) · (ص104–106) · (ص7 وص8)
const PAGE = String.raw`ص(\d+)(?:[–-](\d+))?`
const PAGE_PAREN = new RegExp(String.raw`\(${PAGE}(?:\s*(?:،|و)\s*${PAGE})*\)`, 'g')
const PAGE_PAREN_SP = new RegExp(String.raw`\s*` + PAGE_PAREN.source, 'g')
const PAGE_ONLY = new RegExp(String.raw`^` + PAGE_PAREN.source + '$')

// يحذف أقواس الصفحات مع المسافة التي قبلها، فلا تبقى مسافة زائدة قبل علامة الترقيم التالية
export const stripPages = (s: string) => s.replace(PAGE_PAREN_SP, '').trim()

// كل الصفحات المذكورة في السطر بترتيبها: [بداية، نهاية]
export function pageRefs(s: string): Pages[] {
  const out: Pages[] = []
  for (const m of s.matchAll(PAGE_PAREN)) {
    for (const p of m[0].matchAll(new RegExp(PAGE, 'g'))) out.push([Number(p[1]), Number(p[2] ?? p[1])])
  }
  return out
}

// ---------- جداول ----------
export const isSeparatorRow = (line: string) => /^\s*\|(\s*:?-{3,}:?\s*\|)+\s*$/.test(line)

// الخلايا مفصولة بـ| غير المهرّبة، و\| داخل الخلية تُعرض |
export function splitRow(line: string): string[] {
  const s = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return s.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'))
}

// ---------- جدول المشاهد في CLAUDE.md ----------
export interface SceneSpec {
  id: string
  title: string
  file: string
  match: (num: string) => boolean
  pages: Pages
}

const cmpNum = (a: string, b: string) => {
  const x = a.split('.').map(Number)
  const y = b.split('.').map(Number)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? -1) - (y[i] ?? -1)
    if (d) return d
  }
  return 0
}

export function parseSceneTable(claude: string): SceneSpec[] {
  const rows = claude
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => /^\|\s*s\d{2}\s*\|/.test(l))
    .map(splitRow)
  if (rows.length !== 21) throw new Error(`CLAUDE.md: ${rows.length} مشهدًا في الجدول، والمتوقع 21`)
  return rows.map(([id, title, where, pages]) => {
    const wm = where.match(/^(u[\w-]+)\s+\(([^)]+)\)$/)
    const pm = pages.match(/^(\d+)(?:[–-](\d+))?$/)
    if (!wm || !pm) throw new Error(`CLAUDE.md: صف ${id} غير مفهوم`)
    const spec = wm[2]
    let match: (n: string) => boolean
    const range = spec.match(/^([\d.]+)[–-]([\d.]+)$/)
    if (range) match = (n) => cmpNum(n, range[1]) >= 0 && cmpNum(n, range[2]) <= 0
    else if (spec.endsWith('.x')) match = (n) => n.startsWith(spec.slice(0, -1))
    else match = (n) => n === spec
    return { id, title, file: wm[1], match, pages: [Number(pm[1]), Number(pm[2] ?? pm[1])] }
  })
}

// ---------- أسطر المكان في STORY.md ----------
export function parsePlaces(story: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const l of story.replace(/\r/g, '').split('\n')) {
    const m = l.match(/^\|\s*(s\d{2})\s*\|\s*(.+?)\s*\|$/)
    if (m) out[m[1]] = m[2]
  }
  return out
}

// ---------- ملف واحد ----------
type RawNote = NoteBlock & { refs?: Pages[] }

export type Part = { kind: 'chapter'; head: ChapterHead } | { kind: 'section'; sec: Section }

export interface ParsedFile {
  name: string
  unitTitle?: string // الجزء قبل « · » في السطر الأول، أو السطر كله إن لم يكن فيه فصل
  kicker?: string
  h1Pages?: Pages
  preamble: Block[]
  parts: Part[]
}

const TAG_RE = /^\[(فخ|رابط|مذاكرة)\]\s*(.*)$/
const NOTE_KINDS: Record<string, NoteKind> = { 'فخ': 'trap', 'رابط': 'link', 'مذاكرة': 'study' }
const ITEM_RE = /^( *)(?:-|(\d+)\.)\s+(.*)$/

interface Frame {
  indent: number
  list: ListBlock
}

export function parseFile(name: string, src: string, firstInUnit: boolean): ParsedFile {
  const lines = src.replace(/\r/g, '').split('\n')
  let ln = 0
  const fail = (msg: string): never => {
    throw new Error(`${name}.md:${ln + 1}: ${msg}\n  ${lines[ln]}`)
  }

  const file: ParsedFile = { name, preamble: [], parts: [] }

  // السطر الأول: «# الوحدة …» وقد يتبعه « · الفصل …»
  const h1 = lines[0].match(/^# (.+)$/)
  if (!h1) fail('السطر الأول ليس عنوان «# …»')
  const h1Refs = pageRefs(h1![1])
  const h1Text = stripPages(h1![1])
  const dot = h1Text.indexOf(' · ')
  let curPage = h1Refs[0]?.[0] ?? 0
  if (dot < 0) {
    file.unitTitle = h1Text
    file.h1Pages = h1Refs[0]
  } else {
    const head: ChapterHead = { title: h1Text.slice(dot + 3), pages: h1Refs[0], intro: [] }
    if (firstInUnit) file.unitTitle = h1Text.slice(0, dot)
    else head.kicker = h1Text.slice(0, dot)
    file.parts.push({ kind: 'chapter', head })
  }

  let root: Block[] = file.parts.length ? (file.parts[0] as { head: ChapterHead }).head.intro : file.preamble
  // ما فوق أول قسم في ملف أول الوحدة هو مقدمة الوحدة، حتى لو كان السطر الأول فيه فصل
  if (firstInUnit) root = file.preamble
  let stack: Frame[] = []
  let table: TableBlock | null = null
  let tableHeadPending = false
  let tableCount = 0
  let fence: { lang: string; lines: string[]; into: Block[]; page: number; start: number } | null = null

  const lastItem = (f: Frame): ListItem => f.list.items[f.list.items.length - 1]
  const rootOnly = () => {
    stack = []
    return root
  }
  const closeTable = () => {
    if (table && tableHeadPending) fail('جدول بلا صفوف')
    table = null
  }
  // صفحة السطر: أول قوس فيه يحدّث الصفحة الجارية
  const pageOf = (raw: string, update = true) => {
    const r = pageRefs(raw)
    if (r.length && update) curPage = r[0][0]
    return curPage
  }

  for (ln = 1; ln < lines.length; ln++) {
    const line = lines[ln]

    if (fence) {
      if (line.trim() === '```') {
        fence.into.push({ t: 'code', lang: fence.lang, code: fence.lines.join('\n'), page: fence.page })
        fence = null
      } else fence.lines.push(line)
      continue
    }

    if (!line.trim()) {
      closeTable()
      continue
    }
    const indent = line.match(/^ */)![0].length
    const body = line.trim()

    // كتلة كود
    const fm = body.match(/^```(\w*)$/)
    if (fm) {
      closeTable()
      let into = root
      if (indent > 0) {
        while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop()
        if (stack.length) into = lastItem(stack[stack.length - 1]).children
      } else stack = []
      fence = { lang: fm[1], lines: [], into, page: curPage, start: ln }
      continue
    }

    // جدول
    if (body.startsWith('|')) {
      if (table) {
        const tb: TableBlock = table
        if (tableHeadPending) {
          if (!isSeparatorRow(line)) fail('جدول بلا سطر فاصل بعد الرأس')
          tableHeadPending = false
          continue
        }
        const cells = splitRow(line).map(stripPages)
        if (cells.length !== tb.head.length) fail(`عدد الخلايا ${cells.length} لا يطابق الرأس ${tb.head.length}`)
        tb.rows.push(cells)
        continue
      }
      const tb: TableBlock = { t: 'table', id: `${name}-t${++tableCount}`, head: splitRow(line).map(stripPages), rows: [], page: curPage }
      table = tb
      tableHeadPending = true
      rootOnly().push(tb)
      continue
    }
    closeTable()

    // عناوين
    const h = body.match(/^(#+) (.*)$/)
    if (h && indent === 0) {
      stack = []
      const refs = pageRefs(h[2])
      const title = stripPages(h[2])
      if (h[1] === '#') {
        const head: ChapterHead = { title, pages: refs[0], intro: [] }
        if (refs[0]) curPage = refs[0][0]
        file.parts.push({ kind: 'chapter', head })
        root = head.intro
        continue
      }
      if (h[1] !== '##') fail('عنوان بغير # أو ##')
      if (!refs.length) fail('عنوان قسم بلا (ص)')
      const nm = title.match(/^(\d+(?:\.\d+)+)\s+(.*)$/)
      if (!nm) fail('عنوان قسم بلا رقم')
      const sec: Section = { id: '', num: nm![1], title: nm![2], pages: refs[0], blocks: [] }
      curPage = refs[0][0]
      file.parts.push({ kind: 'section', sec })
      root = sec.blocks
      continue
    }

    // فاصل
    if (/^-{3,}$/.test(body) && indent === 0) {
      stack = []
      continue
    }

    // وسوم
    const tm = body.match(TAG_RE)
    if (tm && indent === 0) {
      if (!tm[2]) fail(`[${tm[1]}] بلا نص`)
      const kind = NOTE_KINDS[tm[1]]
      const note: RawNote = { t: 'note', kind, text: stripPages(tm[2]), page: curPage }
      if (kind === 'link') note.refs = pageRefs(tm[2])
      rootOnly().push(note)
      continue
    }

    // بند قائمة
    const im = line.match(ITEM_RE)
    if (im) {
      const ordered = im[2] !== undefined
      const item: ListItem = { text: stripPages(im[3]), page: pageOf(im[3]), children: [] }
      if (ordered) item.n = Number(im[2])
      while (stack.length && stack[stack.length - 1].indent > indent) stack.pop()
      let top = stack[stack.length - 1]
      if (top && top.indent === indent && top.list.ordered !== ordered) {
        stack.pop()
        top = stack[stack.length - 1]
      }
      if (top && top.indent === indent) top.list.items.push(item)
      else {
        const list: ListBlock = { t: 'list', ordered, items: [item] }
        ;(top ? lastItem(top).children : root).push(list)
        stack.push({ indent, list })
      }
      continue
    }

    // سطر صفحة منفرد: يحدد صفحة ما بعده ولا يُعرض
    if (PAGE_ONLY.test(body)) {
      pageOf(body)
      continue
    }

    // فقرة (أسطر متتالية بلا فراغ تبقى فقرات منفصلة كما في الملف)
    if (indent > 0) fail('سطر مُزاح ليس بندًا ولا كودًا')
    rootOnly().push({ t: 'p', text: stripPages(body), page: pageOf(body) })
  }
  if (fence) {
    ln = (fence as { start: number }).start
    fail('كتلة كود بلا إغلاق')
  }
  closeTable()
  return file
}

// ---------- الكتيّب ----------
export const UNIT_FILES: string[][] = [['u1-ch1', 'u1-ch2', 'u1-ch3', 'u1-ch4'], ['u2-html'], ['u3-css'], ['u4-js']]

const OBJ_RE = /^(أهداف الوحدة [^:]+):\s*(.+)$/

export function buildBooklet(read: (name: string) => string, claude: string, story: string): Booklet {
  const specs = parseSceneTable(claude)
  const places = parsePlaces(story)
  const scenes = new Map<string, Scene>()
  specs.forEach((s, i) => {
    if (!places[s.id]) throw new Error(`STORY.md: لا يوجد سطر مكان لـ${s.id}`)
    scenes.set(s.id, { id: s.id, n: i + 1, title: s.title, place: places[s.id], file: s.file, pages: s.pages, sections: [] })
  })

  const units: Unit[] = UNIT_FILES.map((files, ui) => {
    const parsed = files.map((f, i) => parseFile(f, read(f), i === 0))
    const first = parsed[0]
    const intro = [...first.preamble]
    const objIdx = intro.findIndex((b) => b.t === 'p' && OBJ_RE.test(b.text))
    if (objIdx < 0) throw new Error(`${first.name}.md: لا يوجد سطر «أهداف الوحدة …» أعلى الملف`)
    const ob = intro.splice(objIdx, 1)[0] as { text: string; page: number }
    const om = ob.text.match(OBJ_RE)!
    for (const p of parsed.slice(1)) if (p.preamble.length) throw new Error(`${p.name}.md: محتوى قبل أول قسم في ملف ليس أول الوحدة`)

    const unitScenes: Scene[] = []
    for (const p of parsed) {
      let pendingHead: ChapterHead | undefined
      for (const part of p.parts) {
        if (part.kind === 'chapter') {
          if (pendingHead) throw new Error(`${p.name}.md: عنوانا فصل متتاليان بلا قسم بينهما: ${pendingHead.title}`)
          pendingHead = part.head
          continue
        }
        const sec = part.sec
        const hits = specs.filter((s) => s.file === p.name && s.match(sec.num))
        if (hits.length !== 1) throw new Error(`${p.name}.md: القسم ${sec.num} يقع في ${hits.length} مشهد (المتوقع مشهد واحد)`)
        const scene = scenes.get(hits[0].id)!
        sec.id = `${scene.id}--${sec.num.replace(/\./g, '-')}`
        if (pendingHead) {
          if (scene.sections.length) throw new Error(`${p.name}.md: الفصل «${pendingHead.title}» يبدأ في منتصف ${scene.id}`)
          scene.chapter = pendingHead
          pendingHead = undefined
        }
        scene.sections.push(sec)
        if (!unitScenes.includes(scene)) unitScenes.push(scene)
      }
      if (pendingHead) throw new Error(`${p.name}.md: الفصل «${pendingHead.title}» بلا أقسام`)
    }
    unitScenes.sort((a, b) => a.n - b.n)
    return {
      n: ui + 1,
      title: first.unitTitle!,
      pages: first.h1Pages,
      objectives: { label: om[1], text: om[2], page: ob.page },
      intro,
      scenes: unitScenes,
    }
  })

  for (const s of scenes.values()) if (!s.sections.length) throw new Error(`${s.id}: لا أقسام له`)
  resolveLinks(units)
  return { units }
}

// أصغر قسم تقع فيه الصفحة (داخل مشهد بعينه إن حُدد)
export function sectionForPage(units: Unit[], page: number, sceneId?: string): { scene: Scene; sec: Section } | undefined {
  let best: { scene: Scene; sec: Section } | undefined
  for (const u of units)
    for (const scene of u.scenes) {
      if (sceneId && scene.id !== sceneId) continue
      for (const sec of scene.sections) {
        const [a, b] = sec.pages
        if (page < a || page > b) continue
        if (!best || b - a < best.sec.pages[1] - best.sec.pages[0]) best = { scene, sec }
      }
    }
  return best
}

// [رابط]: كل صفحة مذكورة تصير رابطًا لقسمها في الكتيّب، ورقم الصفحة لا يُعرض
function resolveLinks(units: Unit[]) {
  const visit = (blocks: Block[], own?: Section) => {
    for (const b of blocks) {
      if (b.t === 'list') b.items.forEach((it) => visit(it.children, own))
      if (b.t !== 'note') continue
      const raw = b as RawNote
      if (raw.refs?.length) {
        const targets = new Map<string, NonNullable<NoteBlock['targets']>[number]>()
        for (const [p] of raw.refs) {
          const hit = sectionForPage(units, p)
          if (!hit) throw new Error(`[رابط] «${b.text}»: ص${p} لا تقع في أي قسم`)
          if (hit.sec === own || targets.has(hit.sec.id)) continue
          targets.set(hit.sec.id, { href: `#${hit.sec.id}`, scene: hit.scene.id, label: `${hit.sec.num} ${hit.sec.title}` })
        }
        if (targets.size) b.targets = [...targets.values()]
      }
      delete raw.refs
    }
  }
  for (const u of units) {
    visit(u.intro)
    for (const s of u.scenes) {
      if (s.chapter) visit(s.chapter.intro)
      for (const sec of s.sections) visit(sec.blocks, sec)
    }
  }
}
