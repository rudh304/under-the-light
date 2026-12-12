// يحوّل content/ إلى بيانات في src/data/ قبل التشغيل والبناء
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBooklet } from '../src/content/parse'
import { parseFooter } from '../src/content/footer'
import { applyIcons, type IconsFile } from '../src/content/icons'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as Phosphor from '@phosphor-icons/react'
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

export const loadIcons = () => JSON.parse(readText('content', 'icons.json')) as IconsFile
// الكتيّب بأيقوناته (من content/icons.json)
export function loadBookletWithIcons() {
  const booklet = buildBooklet(readContent, readClaude(), readStory())
  const icons = applyIcons(booklet, loadIcons())
  return { booklet, icons }
}
export const loadBooklet = () => loadBookletWithIcons().booklet
export const loadPrompter = (booklet: Booklet = loadBooklet()) => prepareQuestions(loadQuestions(), booklet)
// معرّفات التمارين لا تتكرر مع الأسئلة: «أخطائي» يحفظ الاثنين بالمعرّف
const idsOf = (p: Prompter) => new Set([...p.questions, ...p.cloze, ...p.whose].map((x) => x.id))
export const loadDrillsData = (booklet: Booklet = loadBooklet(), prompter: Prompter = loadPrompter(booklet)) =>
  prepareDrills(loadDrills(), booklet, idsOf(prompter))

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const { booklet, icons } = loadBookletWithIcons()
    if (icons.missingSections.length || icons.missingMatches.length)
      throw new Error(`icons.json: ${[...icons.missingSections, ...icons.missingMatches].join(' · ')}`)
    const prompter = loadPrompter(booklet)
    mkdirSync(join(root, 'src', 'data'), { recursive: true })
    writeFileSync(join(root, 'src', 'data', 'booklet.json'), JSON.stringify(booklet))
    writeFileSync(join(root, 'src', 'data', 'prompter.json'), JSON.stringify(prompter))
    const drills = loadDrillsData(booklet, prompter)
    writeFileSync(join(root, 'src', 'data', 'drills.json'), JSON.stringify(drills))
    writeFileSync(join(root, 'src', 'data', 'footer.json'), JSON.stringify(loadFooter()))
    // الأيقونات المستعملة فقط، مرسومة من @phosphor-icons/react بوزن duotone وحده (كل أيقونة في المكتبة تحمل أوزانها الستة)
    const lib = Phosphor as unknown as Record<string, ComponentType<{ weight: 'duotone' }>>
    const svgs: Record<string, string> = {}
    for (const name of icons.names) {
      if (!lib[name]) throw new Error(`icons.json: الأيقونة ${name} غير موجودة في @phosphor-icons/react`)
      svgs[name] = renderToStaticMarkup(createElement(lib[name], { weight: 'duotone' })).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
    }
    writeFileSync(join(root, 'src', 'data', 'icons.json'), JSON.stringify(svgs))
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
