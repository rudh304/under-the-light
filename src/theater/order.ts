import { booklet } from '../content/data'
import type { Scene, Unit } from '../content/types'

// ترتيب العروض s01 ← s21 عبر الوحدات
export const SCENES: { scene: Scene; unit: Unit; firstInUnit: boolean }[] = booklet.units.flatMap((unit) =>
  unit.scenes.map((scene, i) => ({ scene, unit, firstInUnit: i === 0 })),
)
export const SCENE_ORDER = SCENES.map((s) => s.scene.id)
export const sceneEntry = (id: string) => SCENES.find((s) => s.scene.id === id)
export const prevOf = (id: string) => SCENE_ORDER[SCENE_ORDER.indexOf(id) - 1]
export const nextOf = (id: string) => SCENE_ORDER[SCENE_ORDER.indexOf(id) + 1]
