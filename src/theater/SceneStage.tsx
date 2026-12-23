// المشهد على الخشبة: اللقطة الحالية تحت بقعة الضوء، وما سبقها بشفافية، وما بعدها لا يظهر بعد.
// current = Infinity يعرض المشهد كاملًا بإضاءة كاملة («من مقعد المتفرّج»، وفحص check:content).
// part في المشهدين المقسّمين: تظهر أقسام الجزء الحالي وحدها، والأجزاء الأخرى لا تزدحم فوقه.
import type { MouseEvent } from 'react'
import { BlockView, ListItemView, NoteLinkBase } from '../components/Blocks'
import { ContentIcon, ICON_SECTION } from '../components/ContentIcon'
import { Inline } from '../components/Inline'
import { arNum, UnitIntro } from '../components/SceneView'
import type { Scene, Unit } from '../content/types'
import type { Part } from './parts'
import { firstShotOf, shotIndex, type Shot } from './shots'

interface Props {
  scene: Scene
  unit: Unit
  withIntro: boolean
  shots: Shot[]
  current: number
  part?: Part
  onAdvance?: () => void
}

// [رابط] داخل المشهد يفتح القسم في الكتيّب (مفتوح دائمًا)
const toBooklet = (t: { href: string }) => `/booklet${t.href}`

export function SceneStage({ scene, unit, withIntro, shots, current, part, onAdvance }: Props) {
  const full = current === Infinity
  const at = shotIndex(shots)
  const cls = (i: number) => (full ? 'shot is-full' : i < current ? 'shot is-past' : 'shot is-now')
  // النقر على اللقطة الحالية يتقدم (إلا النقر على رابط أو زر داخلها)
  const click = (i: number) => (e: MouseEvent) => {
    if (full || i !== current || (e.target as HTMLElement).closest('a, button')) return
    onAdvance?.()
  }

  return (
    <NoteLinkBase.Provider value={toBooklet}>
      <article className="stage" aria-labelledby={`${scene.id}-title`}>
        {scene.chapter && (
          <header className="chapter" data-c="chapter">
            {scene.chapter.kicker && <span className="chapter-kicker">{scene.chapter.kicker}</span>}
            <p className="chapter-title">{scene.chapter.title}</p>
          </header>
        )}
        <header className="scene-head">
          <span className="scene-num">المشهد {arNum(scene.n)}</span>
          <h1 className="scene-title" id={`${scene.id}-title`}>
            {scene.title}
          </h1>
          <p className="scene-place">{scene.place}</p>
        </header>

        {withIntro && current >= 0 && (!part || part.start === 0) && (
          <div className={cls(0)} data-shot={0} onClick={click(0)}>
            <UnitIntro unit={unit} />
          </div>
        )}

        {scene.sections.map((sec, si) => {
          const first = firstShotOf(shots, si)
          if (first > current || (part && !part.secs.includes(si))) return null
          return (
            <section key={sec.id} className="sec" id={sec.id} aria-labelledby={`${sec.id}-t`}>
              <h2 className="sec-title" id={`${sec.id}-t`} data-c="sec">
                <ContentIcon name={sec.icon} size={ICON_SECTION} />
                <span className="sec-num" dir="ltr">
                  {sec.num}
                </span>
                <span>
                  <Inline text={sec.title} />
                </span>
              </h2>
              {sec.blocks.map((b, bi) => {
                if (b.t === 'list') {
                  if (at(si, bi, 0) > current) return null
                  const items = b.items.map((it, ii) => {
                    const i = at(si, bi, ii)
                    if (i > current) return null
                    return <ListItemView key={ii} it={it} className={cls(i)} data-shot={i} onClick={click(i)} />
                  })
                  return b.ordered ? (
                    <ol key={bi} className="list">
                      {items}
                    </ol>
                  ) : (
                    <ul key={bi} className="list">
                      {items}
                    </ul>
                  )
                }
                const i = at(si, bi)
                if (i > current) return null
                return (
                  <div key={bi} className={cls(i)} data-shot={i} onClick={click(i)}>
                    <BlockView b={b} />
                  </div>
                )
              })}
            </section>
          )
        })}
      </article>
    </NoteLinkBase.Provider>
  )
}
