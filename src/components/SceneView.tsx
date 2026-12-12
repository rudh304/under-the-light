import type { Scene, Unit } from '../content/types'
import { mapsOf } from '../maps/data'
import { MapView } from '../maps/MapView'
import { Blocks } from './Blocks'
import { Inline } from './Inline'

export const arNum = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])

// يقسم سطر الأهداف عند « · » التي خارج الأقواس، للعرض فقط
export function splitTop(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')') depth--
    else if (depth === 0 && text.startsWith(' · ', i)) {
      out.push(text.slice(start, i))
      start = i + 3
      i += 2
    }
  }
  out.push(text.slice(start))
  return out
}

// أهداف الوحدة ومقدمتها: في الكتيّب، وفي بداية أول مشهد من الوحدة لاحقًا
export function UnitIntro({ unit }: { unit: Unit }) {
  return (
    <div className="unit-intro">
      <section className="objectives" aria-label={unit.objectives.label} data-c="obj">
        <h3 className="objectives-label">{unit.objectives.label}</h3>
        <ul>
          {splitTop(unit.objectives.text).map((t, i) => (
            <li key={i}>
              <Inline text={t} />
            </li>
          ))}
        </ul>
      </section>
      <Blocks blocks={unit.intro} />
    </div>
  )
}

export function SceneView({ scene }: { scene: Scene }) {
  return (
    <article className="scene" id={scene.id} data-toc={scene.id} aria-labelledby={`${scene.id}-t`}>
      {scene.chapter && (
        <header className="chapter" data-c="chapter">
          {scene.chapter.kicker && <span className="chapter-kicker">{scene.chapter.kicker}</span>}
          <h3 className="chapter-title">{scene.chapter.title}</h3>
          <Blocks blocks={scene.chapter.intro} />
        </header>
      )}
      <header className="scene-head">
        <span className="scene-num">المشهد {arNum(scene.n)}</span>
        <h3 className="scene-title" id={`${scene.id}-t`}>
          {scene.title}
        </h3>
        <p className="scene-place">{scene.place}</p>
      </header>
      {scene.sections.map((sec) => (
        <section key={sec.id} className="sec" id={sec.id} data-toc={sec.id} aria-labelledby={`${sec.id}-t`}>
          <h4 className="sec-title" id={`${sec.id}-t`} data-c="sec">
            <span className="sec-num" dir="ltr">
              {sec.num}
            </span>
            <span>
              <Inline text={sec.title} />
            </span>
          </h4>
          <Blocks blocks={sec.blocks} />
        </section>
      ))}
      {mapsOf(scene.id).map((m) => (
        <MapView key={m.id} map={m} />
      ))}
    </article>
  )
}
