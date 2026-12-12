// «خطأ في البروفة»: الخطوة 1 النقر على السطر الخاطئ، والخطوة 2 اختيار التصحيح (مخلوطة)
import { useState } from 'react'
import { Feedback } from '../prompter/Cue'
import { shuffle } from '../prompter/engine'
import { markDone } from './store'
import type { Bug } from './types'

interface Props {
  d: Bug
  // مرة واحدة لكل محاولة: false عند أول خطأ (سطر أو تصحيح)، أو true عند الحل دون خطأ
  onDone?: (clean: boolean) => void
  onNext?: () => void
  nextLabel?: string
}

export function BugDrill({ d, onDone, onNext, nextLabel }: Props) {
  const [fixOrder, setFixOrder] = useState(() => shuffle(d.fixes.map((_, i) => i)))
  const [found, setFound] = useState(false)
  const [miss, setMiss] = useState<{ line: number; n: number } | null>(null)
  const [chosen, setChosen] = useState<number | null>(null)
  const [reported, setReported] = useState(false)
  const done = chosen !== null

  const report = (clean: boolean) => {
    if (reported) return
    setReported(true)
    onDone?.(clean)
  }

  const tapLine = (i: number) => {
    if (found || done) return
    if (i === d.wrongLine) {
      setFound(true)
      setMiss(null)
    } else {
      setMiss((m) => ({ line: i, n: (m?.n ?? 0) + 1 }))
      report(false)
    }
  }

  const pick = (f: number) => {
    if (done) return
    setChosen(f)
    if (f === d.answer) {
      markDone(d.id)
      report(true)
    } else report(false)
  }

  const retry = () => {
    setFound(false)
    setChosen(null)
    setMiss(null)
    setFixOrder(shuffle(d.fixes.map((_, i) => i)))
    setReported(false)
  }

  const correct = chosen === d.answer
  return (
    <div className="drill-bug" data-c="drill-bug" data-id={d.id}>
      <p className="drill-task">{d.task}</p>
      <figure className="code drill-code" dir="ltr">
        <div className="code-scroll">
          <pre>
            <code>
              {d.lines.map((l, i) => {
                const lit = found && i === d.wrongLine
                const missed = miss?.line === i
                return (
                  <button
                    key={missed ? `${i}-${miss.n}` : i}
                    type="button"
                    className={`ln ln-btn ${lit ? 'is-lit' : ''} ${missed ? 'is-miss' : ''}`}
                    onClick={() => tapLine(i)}
                    aria-disabled={found || done}
                    aria-label={`السطر ${i + 1}: ${l.trim() || 'فارغ'}`}
                  >
                    {l}
                    {'\n'}
                  </button>
                )
              })}
            </code>
          </pre>
        </div>
      </figure>
      <p className="drill-status" role="status">
        {miss && !found ? 'ليس هذا' : found && !done ? 'اختاري التصحيح:' : ''}
      </p>
      {found && (
        <ul className="options fixes">
          {fixOrder.map((f) => (
            <li key={f}>
              <button
                type="button"
                className={`option option-code ${done ? (f === d.answer ? 'is-ok' : f === chosen ? 'is-err' : 'is-off') : ''}`}
                onClick={() => pick(f)}
                disabled={done}
                dir="ltr"
              >
                {d.fixes[f]}
              </button>
            </li>
          ))}
        </ul>
      )}
      {done && (
        <Feedback
          correct={correct}
          answer={
            !correct && (
              <p>
                التصحيح: <code className="ic" dir="ltr">{d.fixes[d.answer]}</code>
              </p>
            )
          }
          why={d.why}
          href={d.href}
          onNext={onNext ?? (correct ? undefined : retry)}
          nextLabel={onNext ? nextLabel : 'حاولي مرة أخرى'}
        />
      )}
    </div>
  )
}
