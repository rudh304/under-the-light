// «تدريب الأكواد» في صندوق الملقّن: اختيار المشهد، ثم تمارينه بأنواعها الثلاثة
import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { arNum } from '../../components/SceneView'
import { allDrills, drillsOf } from '../../drills/data'
import { SceneDrills } from '../../drills/SceneDrills'
import { drillsDone } from '../../drills/store'
import { prompter } from '../../prompter/data'
import { PrompterLayout } from './Layout'

const scenes = prompter.scenes.filter((s) => allDrills.some((d) => d.scene === s.id))

export function DrillsPage() {
  const [params, setParams] = useSearchParams()
  const done = drillsDone.use()
  const current = scenes.find((s) => s.id === params.get('scene')) ?? scenes[0]
  const nav = useRef<HTMLElement>(null)

  // المشهد المختار يظهر في وسط صف الاختيار (عند تغييره فقط، وبعد تحميل الخطوط لأنها تغيّر العرض).
  // block: 'nearest' لا يحرك الصفحة: الصف ظاهر عند الاختيار
  useEffect(() => {
    const show = () =>
      nav.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' })
    show()
    document.fonts?.ready.then(show)
  }, [current.id])

  return (
    <PrompterLayout title="تدريب الأكواد" wide>
      <nav className="scene-pick" aria-label="المشاهد" ref={nav}>
        {scenes.map((s) => {
          const list = drillsOf(s.id)
          const n = list.filter((d) => done[d.id]).length
          return (
            <button
              key={s.id}
              type="button"
              className="toggle scene-chip"
              aria-pressed={s.id === current.id}
              onClick={() => setParams({ scene: s.id }, { replace: true })}
            >
              <span className="scene-chip-n">{arNum(s.n)}</span> {s.title}
              <span className="scene-chip-done">
                {arNum(n)} من {arNum(list.length)}
              </span>
            </button>
          )
        })}
      </nav>
      <h2 className="drills-scene-t">
        المشهد {arNum(current.n)}: {current.title}
      </h2>
      <SceneDrills key={current.id} scene={current.id} />
    </PrompterLayout>
  )
}
