// بيانات صندوق الملقّن بعد تحضير content/questions.json وقت البناء.
// لا يصل page إلى المتصفح: كل سؤال يحمل href لقسمه في الكتيّب فقط.

interface Base {
  id: string
  scene: string
  href: string // /booklet#قسم
}

interface Explained extends Base {
  q: string
  why: string
  wrong?: string
}

export interface Mcq extends Explained {
  type: 'mcq'
  options: string[]
  answer: number
}
export interface Tf extends Explained {
  type: 'tf'
  answer: boolean
}
export interface Order extends Explained {
  type: 'order'
  items: string[] // بالترتيب الصحيح
}
export interface Match extends Explained {
  type: 'match'
  pairs: [string, string][]
}

export type Question = Mcq | Tf | Order | Match
export type QType = Question['type']

export interface Cloze extends Base {
  start: string
  end: string
}

export interface WhoseLine {
  id: string // w01-3: يُحفظ به في «أخطائي»
  group: string
  text: string
  owner: 'a' | 'b'
  scene: string
  href: string
}

export interface WhoseGroup {
  id: string
  a: string
  b: string
  lines: WhoseLine[]
}

export interface SceneRef {
  id: string
  n: number
  unit: number
  title: string
}

export interface Prompter {
  units: { n: number; title: string }[]
  scenes: SceneRef[]
  questions: Question[]
  cloze: Cloze[]
  whose: WhoseGroup[]
}
