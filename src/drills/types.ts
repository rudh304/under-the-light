// تمارين الأكواد بعد تحضير content/code-drills.json وقت البناء (بلا page؛ لكل تمرين href لقسمه)

interface Base {
  id: string
  scene: string
  task: string
  href: string
}

export interface Bug extends Base {
  kind: 'bug'
  lines: string[]
  wrongLine: number // من صفر
  alsoWrong: number[] // أسطر أخرى فيها الخطأ نفسه، يُقبل النقر عليها أيضًا
  fixes: string[]
  answer: number
  why: string
}

export interface Parsons extends Base {
  kind: 'parsons'
  lines: string[] // بالترتيب الصحيح
  distractors: string[]
  swap: number[][] // مجموعات أسطر (من صفر) يجوز تبديل مواضعها فيما بينها
  why: string
}

export type Check =
  | { type: 'exists'; selector: string }
  | { type: 'count'; selector: string; min: number }
  | { type: 'text'; selector: string; equals: string }
  | { type: 'textContains'; selector: string; value: string }
  | { type: 'attr'; selector: string; attr: string; equals: string }
  | { type: 'hasAttr'; selector: string; attr: string }
  | { type: 'noAttr'; selector: string; attr: string }
  | { type: 'style'; selector: string; prop: string; equals: string }
  | { type: 'jsVar'; name: string; equals: string | number | boolean }
  | { type: 'bodyTextContains'; value: string }
  | { type: 'bodyTextNotContains'; value: string }
  | { type: 'sourceContains'; value: string }
  | { type: 'clickAlert'; selector: string; value: string }

export interface Live extends Base {
  kind: 'live'
  start: string
  checks: Check[]
  hint: string
  solution: string // صفحة كاملة، توضع في المحرر كما هي
}

export type Drill = Bug | Parsons | Live
export type DrillKind = Drill['kind']

export interface Drills {
  bugs: Bug[]
  parsons: Parsons[]
  live: Live[]
}
