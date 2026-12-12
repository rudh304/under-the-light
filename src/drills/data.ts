import raw from '../data/drills.json'
import type { Drill, Drills } from './types'

// يكتبه scripts/build-content.ts من content/code-drills.json
export const drills = raw as unknown as Drills

export const allDrills: Drill[] = [...drills.bugs, ...drills.parsons, ...drills.live]
export const drillById = new Map(allDrills.map((d) => [d.id, d]))
export const drillsOf = (scene: string) => allDrills.filter((d) => d.scene === scene)
