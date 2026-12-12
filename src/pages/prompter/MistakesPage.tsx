// «أخطائي»: كل ما أُخطئ فيه في أي مكان، ويخرج بعد إجابتين صحيحتين متتاليتين
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { arNum } from '../../components/SceneView'
import { T } from '../../prompter/Cue'
import { prompter, questionById, whoseLineById } from '../../prompter/data'
import { shuffle } from '../../prompter/engine'
import { drillById } from '../../drills/data'
import { Runner, itemHref, itemId, itemScene, itemText, type Item } from '../../prompter/Runner'
import { mistakes, STREAK_TO_CLEAR } from '../../prompter/store'
import { PrompterLayout } from './Layout'

const toItem = (id: string): Item | null => {
  const q = questionById.get(id)
  if (q) return { kind: 'q', q }
  const w = whoseLineById.get(id)
  if (w) return { kind: 'w', ...w }
  const d = drillById.get(id)
  return d?.kind === 'bug' ? { kind: 'b', bug: d } : null
}
const sceneOf = itemScene

export function MistakesPage() {
  const m = mistakes.use()
  const [run, setRun] = useState<{ items: Item[]; key: number } | null>(null)
  const items = Object.keys(m)
    .map(toItem)
    .filter((x): x is Item => x !== null)
  const start = () => setRun({ items: shuffle(items), key: Date.now() })

  if (run)
    return (
      <PrompterLayout title="أخطائي">
        <button type="button" className="btn btn-quiet" onClick={() => setRun(null)}>
          القائمة
        </button>
        <Runner key={run.key} items={run.items} onRestart={() => setRun(null)} restartLabel="القائمة" />
      </PrompterLayout>
    )

  return (
    <PrompterLayout title="أخطائي">
      {items.length === 0 ? (
        <p className="empty">لا شيء هنا الآن. كل سؤال تخطئين فيه يُحفظ هنا حتى تجيبيه صحيحًا مرتين متتاليتين.</p>
      ) : (
        <>
          <p className="lead">
            {arNum(items.length)} للمراجعة. يخرج السؤال بعد إجابتين صحيحتين متتاليتين.
          </p>
          <button type="button" className="btn btn-main" onClick={start}>
            راجعيها مخلوطة
          </button>
          {prompter.scenes
            .filter((s) => items.some((it) => sceneOf(it) === s.id))
            .map((s) => (
              <section key={s.id} className="mistake-scene">
                <h2 className="mistake-scene-t">
                  المشهد {arNum(s.n)}: {s.title}
                </h2>
                <ul className="mistake-list">
                  {items
                    .filter((it) => sceneOf(it) === s.id)
                    .map((it) => {
                      const streak = m[itemId(it)]
                      return (
                        <li key={itemId(it)}>
                          <span
                            className="streak"
                            role="img"
                            aria-label={`${arNum(streak)} من ${arNum(STREAK_TO_CLEAR)} إجابات صحيحة متتالية`}
                          >
                            {Array.from({ length: STREAK_TO_CLEAR }, (_, k) => (k < streak ? '●' : '○')).join('')}
                          </span>
                          <T text={itemText(it)} />
                          <Link className="back-link" to={itemHref(it)}>
                            ارجعي للقطة
                          </Link>
                        </li>
                      )
                    })}
                </ul>
              </section>
            ))}
        </>
      )}
    </PrompterLayout>
  )
}
