// ليلة الافتتاح: «التحية الأخيرة»، أسماء المشاهد الـ21 صفًّا صفًّا تنحني.
// المشاهد التي في «أخطائي» عناصر منها «ما زالت خلف الستار». تُفتح حين تُرفع ستارة كل المشاهد، أو من «مقعد المتفرّج».
import { Link } from 'react-router-dom'
import { arNum } from '../components/SceneView'
import { Topbar } from '../components/Topbar'
import { drillById } from '../drills/data'
import { questionById, whoseLineById } from '../prompter/data'
import { mistakes } from '../prompter/store'
import { SCENES } from '../theater/order'
import { rehearsals, spectator } from '../theater/store'
import { usePageTitle } from '../components/PageMeta'

// مشهد كل عنصر في «أخطائي» (سؤال، أو سطر «لمن»، أو «خطأ في البروفة»)
export function scenesWithMistakes(ids: string[]): Set<string> {
  const out = new Set<string>()
  for (const id of ids) {
    const s = questionById.get(id)?.scene ?? whoseLineById.get(id)?.line.scene ?? drillById.get(id)?.scene
    if (s) out.add(s)
  }
  return out
}

export function OpeningNight() {
  usePageTitle('ليلة الافتتاح')
  const results = rehearsals.use()
  const spec = spectator.use()
  const behind = scenesWithMistakes(Object.keys(mistakes.use()))
  const left = SCENES.filter(({ scene }) => !results[scene.id]?.passed).length
  const open = spec || left === 0

  return (
    <>
      <Topbar />
      <main id="main" className="opening" tabIndex={-1}>
        <h1 className="opening-title">ليلة الافتتاح</h1>
        {!open ? (
          <div className="opening-wait">
            <p>
              تُفتح ليلة الافتتاح حين تُرفع ستارة كل المشاهد. بقي {arNum(left)} من {arNum(SCENES.length)}.
            </p>
            <Link className="btn btn-main" to="/">
              البهو
            </Link>
          </div>
        ) : (
          <section className="bow" aria-labelledby="bow-t">
            <h2 className="bow-title" id="bow-t">
              التحية الأخيرة
            </h2>
            <ol className="bow-list">
              {SCENES.map(({ scene }, i) => {
                const back = behind.has(scene.id)
                return (
                  <li key={scene.id} className={`bow-row ${back ? 'is-behind' : ''}`} style={{ '--d': `${i * 110}ms` } as React.CSSProperties} data-c="bow-row">
                    <span className="bow-n">{arNum(scene.n)}</span>
                    <span className="bow-t">{scene.title}</span>
                    {back && (
                      <span className="bow-behind">
                        <span>ما زالت خلف الستار</span>
                        <Link to={`/scene/${scene.id}`} className="back-link">
                          راجعيه
                        </Link>
                      </span>
                    )}
                  </li>
                )
              })}
            </ol>
            {behind.size > 0 && (
              <p className="bow-note">
                <Link to="/prompter/mistakes">أخطائي</Link>
              </p>
            )}
          </section>
        )}
      </main>
    </>
  )
}
