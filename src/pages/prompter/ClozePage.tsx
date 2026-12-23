// «أكملي السطر»: يظهر start، و«همسة» تكشف end، ثم «تذكّرتها» أو «نسيتها».
// المنسيّ يعود بعد 3 أسطر، ويُحفظ ليأتي أولًا في الجلسة التالية.
import { useEffect, useRef, useState } from 'react'
import { arNum } from '../../components/SceneView'
import { BackLink, ReportButton } from '../../components/SectionSheet'
import { reportText } from '../../components/report'
import { T } from '../../prompter/Cue'
import { prompter, unitOf } from '../../prompter/data'
import { forgotten, markCloze } from '../../prompter/store'
import type { Cloze } from '../../prompter/types'
import { PrompterLayout } from './Layout'
import { ALL_UNITS, UnitPicker } from './UnitPicker'

export const RETURN_AFTER = 3

const byId = new Map(prompter.cloze.map((c) => [c.id, c]))

// المنسيّ من الجلسات السابقة أولًا، ثم البقية بترتيب المنهج
export function buildQueue(units: number[], forgot: string[]): string[] {
  const pool = prompter.cloze.filter((c) => units.includes(unitOf(c.scene)))
  const first = forgot.filter((id) => pool.some((c) => c.id === id))
  return [...first, ...pool.map((c) => c.id).filter((id) => !first.includes(id))]
}

export function ClozeCard({ c, revealed, onReveal }: { c: Cloze; revealed: boolean; onReveal: () => void }) {
  return (
    <section className="cue cloze" data-c="cloze" aria-label="أكملي السطر">
      <p className="cloze-start">
        <T text={c.start} />
      </p>
      {revealed ? (
        <p className="cloze-end" data-c="cloze-end">
          <T text={c.end} />
        </p>
      ) : (
        <button type="button" className="btn btn-main whisper" onClick={onReveal}>
          همسة
        </button>
      )}
    </section>
  )
}

export function ClozePage() {
  const [units, setUnits] = useState(ALL_UNITS)
  const [queue, setQueue] = useState(() => buildQueue(ALL_UNITS, forgotten.get()))
  const [pos, setPos] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [tally, setTally] = useState({ ok: 0, miss: 0 })
  const rateRef = useRef<HTMLButtonElement>(null)
  const startRef = useRef<HTMLDivElement>(null)

  const restart = (u = units) => {
    setQueue(buildQueue(u, forgotten.get()))
    setPos(0)
    setRevealed(false)
    setTally({ ok: 0, miss: 0 })
  }

  useEffect(() => {
    if (revealed) rateRef.current?.focus()
    else if (pos > 0) startRef.current?.focus()
  }, [revealed, pos])

  const rate = (remembered: boolean) => {
    const id = queue[pos]
    markCloze(id, remembered)
    setTally((t) => (remembered ? { ...t, ok: t.ok + 1 } : { ...t, miss: t.miss + 1 }))
    if (!remembered) {
      const next = [...queue]
      next.splice(Math.min(pos + 1 + RETURN_AFTER, next.length), 0, id)
      setQueue(next)
    }
    setPos(pos + 1)
    setRevealed(false)
  }

  const c = byId.get(queue[pos])
  return (
    <PrompterLayout title="أكملي السطر">
      <UnitPicker
        value={units}
        onChange={(u) => {
          setUnits(u)
          restart(u)
        }}
      />
      {c ? (
        <div ref={startRef} tabIndex={-1} className="cloze-wrap">
          <p className="runner-head">
            السطر {arNum(pos + 1)} من {arNum(queue.length)}
          </p>
          <ClozeCard key={pos} c={c} revealed={revealed} onReveal={() => setRevealed(true)} />
          {revealed && (
            <div className="rate">
              <button type="button" className="btn btn-ok" onClick={() => rate(true)} ref={rateRef}>
                تذكّرتها
              </button>
              <button type="button" className="btn btn-err" onClick={() => rate(false)}>
                نسيتها
              </button>
              <BackLink href={c.href} />
              <ReportButton text={reportText.item('سؤال', c.id, c.start, c.href)} />
            </div>
          )}
        </div>
      ) : (
        <section className="summary">
          <p className="summary-score">
            تذكّرتِ {arNum(tally.ok)} · نسيتِ {arNum(tally.miss)}
          </p>
          <button type="button" className="btn btn-main" onClick={() => restart()}>
            من جديد
          </button>
        </section>
      )}
    </PrompterLayout>
  )
}
