// يحوّل content/ إلى بيانات في src/data/ قبل التشغيل والبناء
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBooklet } from '../src/content/parse'

export const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// نهايات الأسطر موحدة (git على ويندوز قد يُخرج الملفات بـCRLF)
const readText = (...p: string[]) => readFileSync(join(root, ...p), 'utf8').replace(/\r/g, '')
export const readContent = (name: string) => readText('content', `${name}.md`)
export const readClaude = () => readText('CLAUDE.md')
export const readStory = () => readText('STORY.md')
export const loadQuestions = () => JSON.parse(readText('content', 'questions.json'))

export const loadBooklet = () => buildBooklet(readContent, readClaude(), readStory())

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const booklet = loadBooklet()
    mkdirSync(join(root, 'src', 'data'), { recursive: true })
    writeFileSync(join(root, 'src', 'data', 'booklet.json'), JSON.stringify(booklet))
    const scenes = booklet.units.flatMap((u) => u.scenes)
    const secs = scenes.reduce((a, s) => a + s.sections.length, 0)
    console.log(`content: ${booklet.units.length} وحدات · ${scenes.length} مشهدًا · ${secs} قسمًا ← src/data/booklet.json`)
  } catch (e) {
    console.error((e as Error).message)
    process.exit(1)
  }
}
