// بروفة مفتوحة: أسئلة مخلوطة من الوحدات المختارة (mcq وtf وorder وmatch؛ cloze للإكمال فقط)
import { useState } from 'react'
import { arNum } from '../../components/SceneView'
import { prompter, unitOf } from '../../prompter/data'
import { shuffle } from '../../prompter/engine'
import { Runner, type Item } from '../../prompter/Runner'
import { PrompterLayout } from './Layout'
import { ALL_UNITS, UnitPicker } from './UnitPicker'

const COUNTS = [5, 10, 20, 0] // 0 = الكل

export function RehearsalPage() {
  const [units, setUnits] = useState(ALL_UNITS)
  const [count, setCount] = useState(10)
  const [run, setRun] = useState<{ items: Item[]; key: number } | null>(null)
  const pool = prompter.questions.filter((q) => units.includes(unitOf(q.scene)))

  const start = () => {
    const picked = shuffle(pool)
    setRun({ items: (count ? picked.slice(0, count) : picked).map((q) => ({ kind: 'q', q })), key: Date.now() })
  }

  return (
    <PrompterLayout title="بروفة مفتوحة">
      {run ? (
        <>
          <button type="button" className="btn btn-quiet" onClick={() => setRun(null)}>
            إعداد بروفة جديدة
          </button>
          <Runner key={run.key} items={run.items} onRestart={start} restartLabel="بروفة أخرى بالإعداد نفسه" />
        </>
      ) : (
        <div className="setup">
          <UnitPicker value={units} onChange={setUnits} />
          <fieldset className="picker">
            <legend>عدد الأسئلة</legend>
            <div className="picker-row">
              {COUNTS.map((n) => (
                <button key={n} type="button" className="toggle" aria-pressed={count === n} onClick={() => setCount(n)}>
                  {n ? arNum(n) : `الكل (${arNum(pool.length)})`}
                </button>
              ))}
            </div>
          </fieldset>
          <button type="button" className="btn btn-main" onClick={start}>
            ابدئي البروفة
          </button>
        </div>
      )}
    </PrompterLayout>
  )
}
