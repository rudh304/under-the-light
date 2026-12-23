// الخرائط الاثنتا عشرة (DESIGN.md). كل نص فيها مقطع حرفي من ملفات مشاهد sources، إلا ما عُلّم ui
// (عناوين الصفوف والأعمدة المسماة في DESIGN.md، وملاحظة «لم تذكره السلايدات» بقرار رغد).
import { bottom, cell, midX, midY, row, table, type Cell, type Edge, type Frame, type Layout, type TextIn } from './layout'

export interface MapDef {
  id: string
  scene: string // تظهر بعد آخر لقطة في هذا المشهد وفي الكتيّب
  title: string
  sources: string[] // المشاهد التي تُؤخذ منها النصوص حرفيًا
  columns?: string[] // أعمدة قابلة للإخفاء
  build: (hidden?: Set<number>) => Layout
}

const ui = (t: string): TextIn => ({ t, ui: true })
const code = (t: string): TextIn => ({ t, mono: true })
const strong = (t: string): TextIn => ({ t, strong: true })
const W = 340
const G = 10

const down = (a: Cell, b: Cell, dashed = false): Edge => ({ x1: midX(a), y1: bottom(a), x2: midX(b), y2: b.y, dashed })

// ---------- 1. الجهاز الذكي ----------
// إطاران: الصفات الثلاث في التعريف (متصل، يتصل بالمركز) وما ليس ضروريًا (متقطع)
function smartDevice(): Layout {
  const center = cell('sd-c', [strong('جهاز ذكي')], W / 2 - 70, 0, 140)
  const ty = bottom(center) + 22
  const cap = cell('sd-cap', ['الصفات الثلاث في التعريف'], 0, ty + 6, W, { kind: 'label', fixed: true })
  const y1 = bottom(cap) + 2
  const w3 = (W - 2 * G) / 3
  const three = row(['مدرك للسياق', 'الحوسبة المستقلة', 'الاتصال'].map((t, i) => cell(`sd-y${i}`, [t], W - (i + 1) * w3 - i * G, y1, w3)))
  const yes: Frame = { x: -6, y: ty, w: W + 12, h: bottom(three[0]) - ty + 8 }
  const fy = bottom(three[0]) + 26
  const frameCap = cell('sd-cap2', ['ليست ضرورية'], 0, fy + 6, W, { kind: 'label', fixed: true })
  const not = row(
    ['التفاعل مع المستخدم', 'قابلية التنقل', 'تخزين البيانات'].map((t, i) => cell(`sd-n${i}`, [t], W - (i + 1) * w3 - i * G + 0, bottom(frameCap) + 2, w3 - 0)),
  )
  const frame: Frame = { x: -6, y: fy, w: W + 12, h: bottom(not[0]) - fy + 8, dashed: true }
  return {
    w: W,
    h: frame.y + frame.h + 2,
    cells: [center, cap, ...three, frameCap, ...not],
    edges: [{ x1: midX(center), y1: bottom(center), x2: midX(center), y2: ty }],
    frames: [yes, frame],
  }
}

// ---------- 2. الحوسبة المتنقلة ----------
function mobileTree(): Layout {
  const root = cell('mt-root', [strong('الحوسبة المتنقلة')], W / 2 - 80, 0, 160)
  const branches: [string, TextIn[][]][] = [
    ['الاتصالات المتنقلة', [['الشبكات اللاسلكية'], ['الشبكات الخلوية']]],
    ['الأجهزة المتنقلة', [['المساعد الرقمي الشخصي (PDA)'], ['الهواتف الذكية Smartphones'], ['الكمبيوتر اللوحي Tablet PC']]],
    ['برامج الأجهزة المتنقلة', [['Android · iOS · Microsoft Windows Phone · BlackBerry · webOS · Symbian · Maemo · MeeGo']]],
  ]
  const cells: Cell[] = [root]
  const edges: Edge[] = []
  const spineX = W - 6
  let y = bottom(root) + 22
  const bw = 130
  const cw = W - bw - 34
  branches.forEach(([name, kids], bi) => {
    const kidCells: Cell[] = []
    let ky = y
    kids.forEach((k, ki) => {
      const c = cell(`mt-${bi}-${ki}`, k, 0, ky, cw)
      kidCells.push(c)
      ky = bottom(c) + 6
    })
    const span = ky - 6 - y
    const b = cell(`mt-${bi}`, [strong(name)], W - bw - 12, y, bw)
    b.y = y + Math.max(0, (span - b.h) / 2)
    cells.push(b, ...kidCells)
    edges.push({ x1: spineX, y1: midY(b), x2: b.x + b.w, y2: midY(b) })
    kidCells.forEach((k) => edges.push({ x1: b.x, y1: midY(b), x2: k.x + k.w, y2: midY(k) }))
    y = Math.max(ky, bottom(b) + 6) + 12
  })
  edges.unshift({ x1: midX(root), y1: bottom(root), x2: midX(root), y2: bottom(root) + 10 }, { x1: midX(root), y1: bottom(root) + 10, x2: spineX, y2: bottom(root) + 10 })
  const lastMid = midY(cells.filter((c) => c.id.match(/^mt-\d$/)).pop()!)
  edges.push({ x1: spineX, y1: bottom(root) + 10, x2: spineX, y2: lastMid })
  return { w: W, h: y - 12, cells, edges, frames: [] }
}

// ---------- 3. الأجيال ----------
function generations(): Layout {
  const gens: [string, string, string, string, string][] = [
    ['1G', '1980s', '2.4 كيلو بت في الثانية', 'تكنولوجيا اتصالات تناظرية', 'مكالمات صوتية فقط'],
    ['2G', '1990s', '64 كيلو بت في الثانية', 'GSM', 'SMS (رسائل نصية) و MMS (رسائل وسائط متعددة)'],
    ['3G', '2000s', '2 ميجا بت في الثانية', 'UMTS', 'تصفح الويب والبريد الإلكتروني وتنزيل الفيديو ومشاركة الصور'],
    ['4G', '2010s', '1 جيجا بت لكل ثانية', 'MIMO و OFDM', 'دعم الوسائط المتعددة والصوت والفيديو'],
    ['5G', '2020s', '10 جيجا بت لكل ثانية', 'IPV6', 'الإنترنت لكل شيء'],
  ]
  const cells: Cell[] = []
  const edges: Edge[] = []
  const spine = W - 8
  const iw = W - 28
  const w3 = (iw - 2 * 6) / 3
  let y = 0
  gens.forEach(([g, decade, speed, tech, added], i) => {
    const head = cell(`gen-${i}`, [strong(g), decade], W - 22 - 110, y, 110, { kind: 'head', fixed: true })
    const ys = bottom(head) + 4
    const trio = row([speed, tech, added].map((t, k) => cell(`gen-${i}-${k}`, [t], W - 22 - (k + 1) * w3 - k * 6, ys, w3)))
    cells.push(head, ...trio)
    edges.push({ x1: spine, y1: midY(head), x2: head.x + head.w, y2: midY(head) })
    y = bottom(trio[0]) + 16
  })
  edges.push({ x1: spine, y1: midY(cells[0]), x2: spine, y2: midY(cells[cells.length - 4]), arrow: true })
  return { w: W, h: y - 16, cells, edges, frames: [] }
}

// ---------- 4. أندرويد و iOS ----------
const androidIos = () =>
  table({
    id: 'ai',
    colW: (W - 6) / 2,
    colHeads: ['Android', 'IOS'],
    rows: [
      [['نظام مجاني ومفتوح المصدر'], ['نظام مغلق']],
      [['جوجل بشراء نظام أندرويد', 'في سنة 2005'], ['iPhone سنة 2007']],
      [['70% في عام 2023'], ['28% لأنظمة IOS']],
      [['Samsung, Oppo, OnePlus, LG'], ['iPhone, iPad, iPod touch']],
      [['متوفر لأي شركة تطلب تصريحه'], ['لا يتوفر إلا على أجهزة أبل الذكية']],
      [['يعتمد تطوير أندرويد على لغة البرمجة جافا'], ['أكثر أمانًا واستقرارًا بسبب أنه نظام مغلق']],
    ],
  })

// ---------- 5. أنواع التطبيقات ----------
const APP_COLS = ['التطبيقات الأصلية', 'التطبيقات الهجينة', 'التطبيقات متعددة المنصات', 'تطبيقات الويب التقدمية']
const appTypes = (hidden?: Set<number>) =>
  table({
    id: 'apps',
    colW: 150,
    headW: 92,
    hidden,
    colHeads: APP_COLS,
    rowHeads: [ui('طريقة البناء'), ui('الأدوات'), ui('يعمل دون اتصال؟'), ui('متى'), ui('أمثلة')],
    rows: [
      [
        ['باستخدام لغات البرمجة وأطر العمل التي يوفرها مالك المنصة'],
        ['بناؤها باستخدام تقنيات الويب: HTML و CSS و JavaScript'],
        ['يتم ترجمتها (تحويلها) إلى تطبيق أصلي يعمل مباشرة على نظام تشغيل الجهاز'],
        ['تعمل من خلال متصفح الويب'],
      ],
      [
        ['C/C++ أو Java وإطار العمل Android Studio', 'Swift أو Objective-C أو إطار العمل Xcode'],
        ['Ionic أو Apache Cordova أو PhoneGap'],
        ['Flutter, React Native, Xamarin'],
        ['Angular أو React'],
      ],
      [['الأصلية تعمل'], ['الهجينة لا تعمل'], { note: ui('لم تذكره السلايدات') }, ['PWA تعمل']],
      [
        ['يعمل على منصة واحدة فقط', 'الألعاب ثلاثية الأبعاد'],
        ['العديد من المنصات', 'MVP', 'البسيطة'],
        ['Android و iOS معًا', 'ميزانيتك محدودة'],
        ['التجارة الإلكترونية'],
      ],
      [
        ['تطبيق الآلة الحاسبة', 'معظم ألعاب الجوال'],
        ['Instagram', 'Gmail', 'Evernote'],
        ['Alibaba', 'Facebook', 'Slack'],
        ['AliExpress · Flipkart · Twitter Lite · OLX · Pinterest · Salla متاجر سلة'],
      ],
    ],
  })

// ---------- 6. شجرة الصفحة ----------
function pageTree(): Layout {
  const html = cell('pt-html', [code('<html>')], W / 2 - 50, 0, 100)
  const half = (W - G) / 2
  const y1 = bottom(html) + 26
  const head = cell('pt-head', [code('<head>')], 0, y1, half) // يسار: head
  const body = cell('pt-body', [code('<body>')], half + G, y1, half)
  const y2 = Math.max(bottom(head), bottom(body)) + 20
  const title = cell('pt-title', [code('<title>Page title</title>')], 0, y2, half)
  // أبناء body تحتها مُزاحةً قليلًا، وخط عمودي على جانبها يتفرع إلى كل ابن
  const kids: Cell[] = []
  const spine = body.x + 7
  let ky = y2
  for (const [i, t] of ['<h1>This is a heading</h1>', '<p>This is a paragraph.</p>', '<p>This is another paragraph.</p>'].entries()) {
    const c = cell(`pt-b${i}`, [code(t)], body.x + 16, ky, half - 16)
    kids.push(c)
    ky = bottom(c) + 8
  }
  return {
    w: W,
    h: ky - 8,
    cells: [html, head, body, title, ...kids],
    edges: [
      down(html, head),
      down(html, body),
      down(head, title),
      { x1: spine, y1: bottom(body), x2: spine, y2: midY(kids[kids.length - 1]) },
      ...kids.map((k) => ({ x1: spine, y1: midY(k), x2: k.x, y2: midY(k) })),
    ],
    frames: [],
  }
}

// ---------- 7. مستويات CSS ----------
function cssLevels(): Layout {
  const cap = cell('cl-cap', ['يهيمن فيها المستوى الأدنى على المستوى الأعلى'], 0, 0, W, { kind: 'label', fixed: true })
  const steps: [string, TextIn[]][] = [
    ['أسلوب Inline CSS', ['الخاصيّة style لأي عنصر']],
    ['أسلوب Internal CSS', ['العنصر style في أي مكان في الصفحة']],
    ['أسلوب External CSS', ['ملف امتداده .css', 'العنصر link', 'يجب وضعه في العنصر head']],
  ]
  const cells: Cell[] = [cap]
  let y = bottom(cap) + 8
  const sw = W - 2 * 28
  steps.forEach(([name, place], i) => {
    const x = W - sw - i * 28 // درجات تنزل نحو اليسار
    const h = cell(`cl-${i}`, [strong(name)], x, y, sw, { kind: 'head', fixed: true })
    const p = cell(`cl-${i}-p`, place, x, bottom(h), sw)
    cells.push(h, p)
    y = bottom(p) + 10
  })
  return { w: W, h: y - 10, cells, edges: [], frames: [] }
}

// ---------- 8. تحديد العناصر ----------
const selectors = () =>
  table({
    id: 'sel',
    colW: (W - 12) / 3,
    colHeads: [code('p'), code('.center'), code('#demo')],
    rows: [
      [['لجميع العناصر التي تملك نفس الاسم'], ['كل عنصر يستخدم `class="center"`'], ['للوسم الذي يملك id قيمته demo']],
      [[code('P is selected.'), code('Nested P is also selected.')], [code('H1 is selected'), code('P is selected.')], [code('This P is selected.')]],
    ],
  })

// ---------- 9. تاريخ JavaScript ----------
function jsHistory(): Layout {
  const items: [TextIn, TextIn[]][] = [
    [strong('Mocha'), ['Brendan Eich', 'Netscape']],
    [strong('LiveScript'), ['Navigator 2.0']],
    [strong('JavaScript'), ['Netscape و sun Microsystems']],
    [strong('1996'), ['موجودة في جميع المتصفحات']],
  ]
  const cells: Cell[] = []
  const edges: Edge[] = []
  let y = 0
  const nw = 130
  items.forEach(([name, note], i) => {
    const n = cell(`js-${i}`, [name], W - nw, y, nw)
    const a = cell(`js-${i}-a`, note, 0, y, W - nw - 30)
    row([n, a])
    if (i > 0) edges.push({ x1: midX(n), y1: y - 22, x2: midX(n), y2: y, arrow: true })
    edges.push({ x1: n.x, y1: midY(n), x2: a.x + a.w, y2: midY(a), dashed: true })
    cells.push(n, a)
    y = bottom(n) + 22
  })
  return { w: W, h: y - 22, cells, edges, frames: [] }
}

// ---------- 10. توقيت التنفيذ ----------
function timing(): Layout {
  const pairs: [TextIn, TextIn][] = [
    ['إذا كان الكود داخل العنصر head', 'قبل تحميل صفحة الويب'],
    ['إذا كان الكود داخل العنصر body', 'أثناء تحميلها'],
    ['في دالة', 'عند حدوث حدث محدد'],
  ]
  const cells: Cell[] = []
  const edges: Edge[] = []
  let y = 0
  const w = (W - 40) / 2
  pairs.forEach(([where, when], i) => {
    const a = cell(`tm-${i}`, [where], W - w, y, w, { kind: 'head', fixed: true })
    const b = cell(`tm-${i}-t`, [when], 0, y, w)
    row([a, b])
    edges.push({ x1: a.x, y1: midY(a), x2: b.x + b.w, y2: midY(b), arrow: true })
    cells.push(a, b)
    y = bottom(a) + 10
  })
  return { w: W, h: y - 10, cells, edges, frames: [] }
}

// ---------- 11. النوافذ الثلاث ----------
const popups = () =>
  table({
    id: 'pop',
    colW: 122,
    headW: 76,
    colHeads: [ui('الأزرار'), ui('ما ترجعه')],
    rowHeads: [code('alert'), code('confirm'), code('prompt')],
    rows: [
      [{ span: 2, texts: ['زر OK فقط'] }],
      [['Ok موافق', 'Cancel إلغاء الأمر'], ['OK ← true', 'Cancel ← false']],
      [['Ok موافق', 'Cancel إلغاء الأمر'], ['OK ← قيمة المدخلات', 'Cancel ← null']],
    ],
  })

// ---------- 12. for و while ----------
const loops = () =>
  table({
    id: 'loop',
    colW: 128,
    headW: 72,
    colHeads: [code('for'), code('while')],
    rowHeads: [ui('الصيغة'), ui('مكان الزيادة'), ui('متى')],
    rows: [
      [['ثلاثة أجزاء مفصولة عن بعضها بالفاصلة المنقوطة (;)'], [code('while (شرط التكرار)')]],
      [['أجزاؤها الثلاثة داخل القوس (قيمة ابتدائية; شرط; زيادة)'], ['الزيادة i++ تُكتب داخل الكتلة']],
      [['لعدد محدد من المرات'], ['لعدد من المرات يتوقف على شرط التكرار']],
    ],
  })

export const MAPS: MapDef[] = [
  { id: 'smart-device', scene: 's01', title: 'الجهاز الذكي', sources: ['s01'], build: smartDevice },
  { id: 'mobile-tree', scene: 's03', title: 'الحوسبة المتنقلة', sources: ['s03', 's04'], build: mobileTree },
  { id: 'generations', scene: 's03', title: 'الأجيال', sources: ['s03'], build: generations },
  { id: 'android-ios', scene: 's04', title: 'أندرويد و iOS', sources: ['s04'], build: androidIos },
  { id: 'app-types', scene: 's05', title: 'أنواع التطبيقات', sources: ['s05'], columns: APP_COLS, build: appTypes },
  { id: 'page-tree', scene: 's06', title: 'شجرة الصفحة', sources: ['s06'], build: pageTree },
  { id: 'css-levels', scene: 's12', title: 'مستويات CSS', sources: ['s12'], build: cssLevels },
  { id: 'selectors', scene: 's12', title: 'تحديد العناصر', sources: ['s12'], build: selectors },
  { id: 'js-history', scene: 's15', title: 'تاريخ JavaScript', sources: ['s15'], build: jsHistory },
  { id: 'timing', scene: 's16', title: 'توقيت التنفيذ', sources: ['s16'], build: timing },
  { id: 'popups', scene: 's20', title: 'النوافذ الثلاث', sources: ['s20'], build: popups },
  { id: 'loops', scene: 's21', title: 'for و while', sources: ['s21'], build: loops },
]

export const mapsOf = (scene: string) => MAPS.filter((m) => m.scene === scene)
