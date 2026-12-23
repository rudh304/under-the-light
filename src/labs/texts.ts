// النصوص التي تكتبها المعامل بيدها: كلها مقاطع حرفية من ملفات مشاهدها (يتحقق منها check:content).
// ما يُؤخذ من بيانات الكتيّب مباشرة («متى تلجأ؟» وجدول قيم type) حرفي بطبيعته ولا يُكرر هنا.

// 1. الكرسي الذكي (s01)
export const CHAIR = {
  needed: ['مدرك للسياق', 'الحوسبة المستقلة', 'الاتصال'],
  notNeeded: ['التفاعل مع المستخدم', 'قابلية التنقل', 'تخزين البيانات'],
  definition:
    'جهاز إلكتروني مدرك للسياق (Context-awareness) قادر على أداء الحوسبة المستقلة (autonomous computing) والاتصال (connecting) بأجهزة أخرى سلكيًا أو لاسلكيًا لتبادل البيانات',
  notNeededLine: 'تعتبر ميزات التفاعل مع المستخدم، وقابلية التنقل، وتخزين البيانات ليست ضرورية للحكم على جهاز ما بأنه ذكي',
}

// 2. أرشيف المواسم (s03): ما أضافه كل جيل بالترتيب، ثم سرعته وتقنيته
export const SEASONS = [
  { g: '1G', decade: '1980s', added: 'مكالمات صوتية فقط', speed: '2.4 كيلو بت في الثانية', tech: 'تكنولوجيا اتصالات تناظرية' },
  { g: '2G', decade: '1990s', added: 'SMS (رسائل نصية) و MMS (رسائل وسائط متعددة)', speed: '64 كيلو بت في الثانية', tech: 'GSM' },
  { g: '3G', decade: '2000s', added: 'تصفح الويب والبريد الإلكتروني وتنزيل الفيديو ومشاركة الصور', speed: '2 ميجا بت في الثانية', tech: 'UMTS' },
  { g: '4G', decade: '2010s', added: 'دعم الوسائط المتعددة والصوت والفيديو', speed: '1 جيجا بت لكل ثانية', tech: 'MIMO و OFDM' },
  { g: '5G', decade: '2020s', added: 'الإنترنت لكل شيء', speed: '10 جيجا بت لكل ثانية', tech: 'IPV6' },
]

// 3. قرار المخرجة (s05): أسماء الأنواع
export const APP_TYPES = ['التطبيقات الأصلية', 'التطبيقات الهجينة', 'التطبيقات متعددة المنصات', 'تطبيقات الويب التقدمية']

// 4. الكواليس والخشبة (s06): وسوم مثال الصفحة البسيطة
export const BACKSTAGE = {
  tags: [
    { code: '<title>Page Title</title>', place: 'head' as const, show: 'Page Title' },
    { code: '<h1>My First Heading</h1>', place: 'body' as const, show: 'My First Heading' },
    { code: '<p>My first paragraph.</p>', place: 'body' as const, show: 'My first paragraph.' },
  ],
  titleLine: 'يحدد العنصر `<title>` عنوانًا لصفحة HTML (الذي يظهر في شريط عنوان المتصفح أو في علامة تبويب الصفحة)',
  bodyLine: 'العنصر `<body>` هو عبارة عن حاوية لجميع المحتويات المرئية داخل الصفحة',
}

// 6. مخطط المقاعد (s09): خلايا مثال الجدول
export const SEATS = {
  caption: 'The align and valign Attributes',
  head: ['ID', 'Name', 'Mark'],
  rows: [
    ['1', 'Mhamad Harmush', 'A'],
    ['2', 'Rima Houssayni', 'C'],
    ['3', 'Youssef Jabber', 'B'],
  ],
}

// 7. غرفة الإضاءة (s12): عناصر الخشبة ومحددات المحتوى
export const LIGHTING = {
  elements: ['<h1>', '<p>', '<p class="center">', '<p id="demo">'],
  chips: ['p', '.center', '#demo', 'p, h1'],
}

// 8. خالطة الألوان (s13): الأمثلة الثلاثة بأسمائها وhex وrgb
export const COLORS = [
  { name: 'Tomato', hex: '#FF6347', rgb: 'rgb(255, 99, 71)' },
  { name: 'DodgerBlue', hex: '#1E90FF', rgb: 'rgb(30, 144, 255)' },
  { name: 'MediumSeaGreen', hex: '#3CB371', rgb: 'rgb(60, 179, 113)' },
]

// 9. الملقّن الصغير (s20)
export const POPUPS = {
  ok: 'Ok موافق',
  cancel: 'Cancel إلغاء الأمر',
  alertOnly: 'زر OK فقط',
  input: 'قيمة المدخلات',
  confirmMsg: 'Press a button',
  promptMsg: 'Please enter your name',
  promptDefault: 'Harry Potter',
}

// 10. عدّاد التحية: s21 (for وwhile) وs18 (جدول العوامل)
export const COUNTER = {
  printed: 'The number is ',
  condition: 'i <= 5',
}
export const OPERATORS = [
  { op: '++', expr: 'y++;', assume: 'بافتراض y=5' },
  { op: '--', expr: 'y--;', assume: 'بافتراض y=5' },
  { op: '%', expr: 'x=y%2', assume: 'بافتراض y=5' },
  { op: '==', expr: 'x==8', assume: 'بافتراض x=5' },
  { op: '>', expr: 'x>8', assume: 'بافتراض x=5' },
  { op: '<=', expr: 'x<=8', assume: 'بافتراض x=5' },
  { op: '&&', expr: '(x < 10 && y > 1)', assume: 'بافتراض x=6, y=3' },
  { op: '||', expr: '(x==5 || y==5)', assume: 'بافتراض x=6, y=3' },
  { op: '!', expr: '!(x==y)', assume: 'بافتراض x=6, y=3' },
]

const flat = (o: object): string[] =>
  Object.values(o).flatMap((v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap((x) => (typeof x === 'string' ? [x] : flat(x))) : flat(v)))

// للتحقق الحرفي في check:content (بلا الحقول المشتقة: place وshow وop)
export const LAB_TEXTS: { id: string; sources: string[]; texts: string[] }[] = [
  { id: 'chair', sources: ['s01'], texts: flat(CHAIR) },
  { id: 'seasons', sources: ['s03'], texts: flat(SEASONS) },
  { id: 'director', sources: ['s05'], texts: APP_TYPES },
  { id: 'backstage', sources: ['s06'], texts: [...BACKSTAGE.tags.map((t) => t.code), BACKSTAGE.titleLine, BACKSTAGE.bodyLine] },
  { id: 'seats', sources: ['s09'], texts: flat(SEATS) },
  { id: 'lighting', sources: ['s12'], texts: flat(LIGHTING) },
  { id: 'colors', sources: ['s13'], texts: flat(COLORS) },
  { id: 'popups', sources: ['s20'], texts: flat(POPUPS) },
  { id: 'counter', sources: ['s21'], texts: flat(COUNTER) },
  { id: 'operators', sources: ['s18'], texts: OPERATORS.flatMap((o) => [o.expr, o.assume]) },
]
