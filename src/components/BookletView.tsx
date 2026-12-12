// محتوى كتيّب العرض كاملًا، بلا حالة: تعرضه الصفحة ويعدّه check:content
import type { Booklet } from '../content/types'
import { SceneView, UnitIntro } from './SceneView'

export function BookletView({ booklet }: { booklet: Booklet }) {
  return (
    <>
      {booklet.units.map((u) => (
        <section key={u.n} className="unit" id={`u${u.n}`} data-toc={`u${u.n}`} aria-labelledby={`u${u.n}-t`}>
          <header className="unit-head">
            <h2 className="unit-title" id={`u${u.n}-t`} data-c="unit">
              {u.title}
            </h2>
          </header>
          <UnitIntro unit={u} />
          {u.scenes.map((s) => (
            <SceneView key={s.id} scene={s} />
          ))}
        </section>
      ))}
    </>
  )
}
