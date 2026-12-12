import raw from '../data/prompter.json'
import type { Prompter, Question, WhoseGroup, WhoseLine } from './types'

// يكتبه scripts/build-content.ts من content/questions.json
export const prompter = raw as unknown as Prompter

export const sceneById = new Map(prompter.scenes.map((s) => [s.id, s]))
export const unitOf = (scene: string) => sceneById.get(scene)?.unit ?? 0

export const questionById = new Map<string, Question>(prompter.questions.map((q) => [q.id, q]))
export const whoseLineById = new Map<string, { line: WhoseLine; group: WhoseGroup }>(
  prompter.whose.flatMap((g) => g.lines.map((line) => [line.id, { line, group: g }] as const)),
)

export const unitTitle = (n: number) => prompter.units.find((u) => u.n === n)?.title ?? ''
