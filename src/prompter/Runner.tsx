// يمرّ على قائمة إشارات واحدة واحدة («الإشارة n من N»)، ويسجّل كل إجابة في «أخطائي»، ثم يعرض الحصيلة.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { arNum } from '../components/SceneView'
import { BugDrill } from '../drills/BugDrill'
import type { Bug } from '../drills/types'
import { QuestionCue, T, WhoseCue } from './Cue'
import { record } from './store'
import type { Question, WhoseGroup, WhoseLine } from './types'

export type Item = { kind: 'q'; q: Question } | { kind: 'w'; line: WhoseLine; group: WhoseGroup } | { kind: 'b'; bug: Bug }

export const itemId = (it: Item) => (it.kind === 'q' ? it.q.id : it.kind === 'w' ? it.line.id : it.bug.id)
export const itemText = (it: Item) => (it.kind === 'q' ? it.q.q : it.kind === 'w' ? it.line.text : it.bug.task)
export const itemHref = (it: Item) => (it.kind === 'q' ? it.q.href : it.kind === 'w' ? it.line.href : it.bug.href)
export const itemScene = (it: Item) => (it.kind === 'q' ? it.q.scene : it.kind === 'w' ? it.line.scene : it.bug.scene)

export function Runner({ items, onRestart, restartLabel }: { items: Item[]; onRestart: () => void; restartLabel: string }) {
  const [i, setI] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const headRef = useRef<HTMLHeadingElement>(null)
  const finished = i >= items.length

  // مع كل إشارة جديدة ينتقل التركيز إلى عنوانها
  useEffect(() => {
    if (i > 0) headRef.current?.focus()
  }, [i])

  if (!items.length) return null

  if (finished) {
    const score = results.filter(Boolean).length
    const missed = items.filter((_, k) => results[k] === false)
    return (
      <section className="summary" aria-labelledby="sum-t">
        <h2 id="sum-t" className="summary-score" ref={headRef} tabIndex={-1}>
          {arNum(score)} من {arNum(items.length)}
        </h2>
        {missed.length > 0 && (
          <>
            <p className="summary-label">راجعي اللقطات التي أخطأتِ فيها:</p>
            <ul className="summary-list">
              {missed.map((it) => (
                <li key={itemId(it)}>
                  <T text={itemText(it)} />
                  <Link className="back-link" to={itemHref(it)}>
                    ارجعي للقطة
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <button type="button" className="btn btn-main" onClick={onRestart}>
          {restartLabel}
        </button>
      </section>
    )
  }

  const it = items[i]
  const last = i === items.length - 1
  const onDone = (ok: boolean) => {
    record(itemId(it), ok)
    setResults((r) => [...r, ok])
  }
  const onNext = () => setI(i + 1)

  return (
    <div className="runner">
      <h2 className="runner-head" ref={headRef} tabIndex={-1}>
        الإشارة {arNum(i + 1)} من {arNum(items.length)}
      </h2>
      <div className="runner-dots" aria-hidden="true">
        {items.map((_, k) => (
          <span key={k} className={k < results.length ? (results[k] ? 'is-ok' : 'is-err') : k === i ? 'is-now' : ''} />
        ))}
      </div>
      {it.kind === 'q' ? (
        <QuestionCue key={`${i}-${it.q.id}`} q={it.q} onDone={onDone} onNext={onNext} nextLabel={last ? 'الحصيلة' : 'التالي'} />
      ) : it.kind === 'w' ? (
        <WhoseCue key={`${i}-${it.line.id}`} line={it.line} group={it.group} onDone={onDone} onNext={onNext} nextLabel={last ? 'الحصيلة' : 'التالي'} />
      ) : (
        <section className="cue" aria-label="خطأ في البروفة">
          <BugDrill key={`${i}-${it.bug.id}`} d={it.bug} onDone={onDone} onNext={onNext} nextLabel={last ? 'الحصيلة' : 'التالي'} />
        </section>
      )}
    </div>
  )
}
