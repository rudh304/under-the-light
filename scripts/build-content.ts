// يحوّل content/ إلى بيانات في src/data/ قبل التشغيل والبناء
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBooklet } from '../src/content/parse'
import { parseFooter } from '../src/content/footer'
import { prepareQuestions } from '../src/prompter/prepare'
import { prepareDrills } from '../src/drills/prepare'
import type { Prompter } from '../src/prompter/types'
import type { Booklet } from '../src/content/types'

export const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// نهايات الأسطر موحدة (git على ويندوز قد يُخرج الملفات بـCRLF)
const readText = (...p: string[]) => readFileSync(join(root, ...p), 'utf8').replace(/\r/g, '')
export const readContent = (name: string) => readText('content', `${name}.md`)
export const readClaude = () => readText('CLAUDE.md')
export const readStory = () => readText('STORY.md')
export const loadFooter = () => parseFooter(readText('DESIGN.md'))
export const loadQuestions = () => JSON.parse(readText('content', 'questions.json'))
export const loadDrills = () => JSON.parse(readText('content', 'code-drills.json'))

export const loadBooklet = () => buildBooklet(readContent, readClaude(), readStory())
export const loadPrompter = (booklet: Booklet = loadBooklet()) => prepareQuestions(loadQuestions(), booklet)
// معرّفات التمارين لا تتكرر مع الأسئلة: «أخطائي» يحفظ الاثنين بالمعرّف
const idsOf = (p: Prompter) => new Set([...p.questions, ...p.cloze, ...p.whose].map((x) => x.id))
export const loadDrillsData = (booklet: Booklet = loadBooklet(), prompter: Prompter = loadPrompter(booklet)) =>
  prepareDrills(loadDrills(), booklet, idsOf(prompter))

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const booklet = loadBooklet()
    const prompter = loadPrompter(booklet)
    mkdirSync(join(root, 'src', 'data'), { recursive: true })
    writeFileSync(join(root, 'src', 'data', 'booklet.json'), JSON.stringify(booklet))
    writeFileSync(join(root, 'src', 'data', 'prompter.json'), JSON.stringify(prompter))
    const drills = loadDrillsData(booklet, prompter)
    writeFileSync(join(root, 'src', 'data', 'drills.json'), JSON.stringify(drills))
    writeFileSync(join(root, 'src', 'data', 'footer.json'), JSON.stringify(loadFooter()))
    const scenes = booklet.units.flatMap((u) => u.scenes)
    const secs = scenes.reduce((a, s) => a + s.sections.length, 0)
    console.log(`content: ${booklet.units.length} وحدات · ${scenes.length} مشهدًا · ${secs} قسمًا ← src/data/booklet.json`)
    const lines = prompter.whose.reduce((a, g) => a + g.lines.length, 0)
    console.log(
      `prompter: ${prompter.questions.length} سؤالًا · ${prompter.cloze.length} سطرًا للإكمال · ${prompter.whose.length} مجموعة «لمن» (${lines} سطرًا) ← src/data/prompter.json`,
    )
    console.log(
      `drills: ${drills.bugs.length} خطأ في البروفة · ${drills.parsons.length} ترتيب المشهد · ${drills.live.length} خشبة حية ← src/data/drills.json`,
    )
  } catch (e) {
    console.error((e as Error).message)
    process.exit(1)
  }
}
