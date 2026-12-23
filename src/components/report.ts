// النص الجاهز لـ«تبليغ عن خطأ» حسب المكان (PROMPT-fixes.md المرحلة 4، وقرارات رغد).
// بلا أرقام صفحات وبلا وسوم العرض (` و**). رقم المشهد بالأرقام العربية كما في الواجهة، ورقم القسم كما يظهر.
import { booklet } from '../content/data'
import { plainText } from '../content/inline'
import type { Scene, Section } from '../content/types'
import raw from '../data/footer.json'
import type { Footer } from '../content/footer'

const SITE = 'تحت الضوء'
// حساب X من بيانات التذييل (DESIGN.md «التذييل»)، لا يُكتب مرة ثانية
export const X_URL = (raw as Footer).x

const ar = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])
const scenes = booklet.units.flatMap((u) => u.scenes)
const sceneById = new Map(scenes.map((s) => [s.id, s]))
const where = new Map<string, { scene: Scene; sec: Section }>(scenes.flatMap((scene) => scene.sections.map((sec) => [sec.id, { scene, sec }] as const)))

// القسم من رابط «ارجعي للقطة»: /booklet#القسم أو /scene/sNN#القسم
const at = (href: string) => where.get(decodeURIComponent(href.split('#')[1] ?? ''))

export const reportText = {
  // سؤال، أو سطر «لمن هذه الجملة؟»، أو «أكملي السطر»: kind «سؤال»؛ وتمرين كود: kind «تمرين»
  item: (kind: 'سؤال' | 'تمرين', id: string, text: string, href: string) => {
    const w = at(href)
    const place = w ? ` · المشهد ${ar(w.scene.n)} · القسم ${w.sec.num}` : ''
    return `${SITE}${place} · ${kind} ${id}: ${plainText(text)}`
  },
  section: (scene: Scene, sec: Section) => `${SITE} · المشهد ${ar(scene.n)} · القسم ${sec.num}: ${plainText(sec.title)}`,
  sectionById: (id: string) => {
    const w = where.get(id)
    return w ? reportText.section(w.scene, w.sec) : SITE
  },
  // بعد آخر لقطة في المشهد (قرار رغد: نص المشهد كله)
  scene: (scene: Scene) => `${SITE} · المشهد ${ar(scene.n)}: ${scene.title}`,
  // خريطة أو معمل
  place: (sceneId: string, name: string) => {
    const s = sceneById.get(sceneId)
    return s ? `${SITE} · المشهد ${ar(s.n)} · ${name}` : `${SITE} · ${name}`
  },
  page: (name: string) => `${SITE} · ${name}`,
}
