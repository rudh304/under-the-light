// يمرّ على قائمة إشارات واحدة واحدة («الإشارة n من N»)، ويسجّل كل إجابة في «أخطائي»، ثم يعرض الحصيلة.
// في بروفة المشهد: خمس أيدٍ تصفّق بدل النقاط، وحصيلة يرسمها المشهد (summary).
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { arNum } from '../components/SceneView'
import { BugDrill } from '../drills/BugDrill'
import { ParsonsDrill } from '../drills/ParsonsDrill'
import type { Bug, Parsons } from '../drills/types'
import { QuestionCue, T, WhoseCue } from './Cue'
import { record } from './store'
import type { Question, WhoseGroup, WhoseLine } from './types'

export type Item =
  | { kind: 'q'; q: Question }
  | { kind: 'w'; line: WhoseLine; group: WhoseGroup }
  | { kind: 'b'; bug: Bug }
  | { kind: 'p'; parsons: Parsons }

const pick = <T,>(it: Item, q: (x: Question) => T, w: (x: WhoseLine) => T, b: (x: Bug) => T, p: (x: Parsons) => T): T =>
  it.kind === 'q' ? q(it.q) : it.kind === 'w' ? w(it.line) : it.kind === 'b' ? b(it.bug) : p(it.parsons)

export const itemId = (it: Item) => pick(it, (x) => x.id, (x) => x.id, (x) => x.id, (x) => x.id)
export const itemText = (it: Item) => pick(it, (x) => x.q, (x) => x.text, (x) => x.task, (x) => x.task)
export const itemHref = (it: Item) => pick(it, (x) => x.href, (x) => x.href, (x) => x.href, (x) => x.href)
export const itemScene = (it: Item) => pick(it, (x) => x.scene, (x) => x.scene, (x) => x.scene, (x) => x.scene)

// «ترتيب المشهد» ليس سؤالًا، فلا يدخل «أخطائي»
const recordable = (it: Item) => it.kind !== 'p'

// يد تصفّق (خطية)، تمتلئ بالأخضر مع الإجابة الصحيحة
export function Clap({ on }: { on: boolean }) {
  return (
    <svg className={`clap ${on ? 'is-on' : ''}`} viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path d="M7.5 20.5 3.8 13a1.6 1.6 0 0 1 2.8-1.5l1.6 2.6V6.3a1.5 1.5 0 0 1 3 0v4.2-5.8a1.5 1.5 0 0 1 3 0v5.8-4.6a1.5 1.5 0 0 1 3 0V16a5 5 0 0 1-5 5H9.4" />
      <path d="M18.6 4.2 20 2.8M20 7.4l1.8-.4M16.4 2.6 16.8 1" />
    </svg>
  )
}

interface Props {
  items: Item[]
  onRestart: () => void
  restartLabel: string
  hands?: boolean
  onFinish?: (score: number) => void
  summary?: (score: number, missed: Item[]) => ReactNode
}

export function Runner({ items, onRestart, restartLabel, hands = false, onFinish, summary }: Props) {
  const [i, setI] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const headRef = useRef<HTMLHeadingElement>(null)
  const finished = i >= items.length
  const score = results.filter(Boolean).length

  // مع كل إشارة جديدة ينتقل التركيز إلى عنوانها
  useEffect(() => {
    if (i > 0) headRef.current?.focus()
  }, [i])
  useEffect(() => {
    if (finished && items.length) onFinish?.(score)
    // مرة واحدة عند الانتهاء
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished])

  if (!items.length) return null

  if (finished) {
    const missed = items.filter((_, k) => results[k] === false)
    if (summary) return <>{summary(score, missed)}</>
    return (
      <section className="summary" aria-labelledby="sum-t">
        <h2 id="sum-t" className="summary-score" ref={headRef} tabIndex={-1}>
          {arNum(score)} من {arNum(items.length)}
        </h2>
        <MissedList missed={missed} />
        <button type="button" className="btn btn-main" onClick={onRestart}>
          {restartLabel}
        </button>
      </section>
    )
  }

  const it = items[i]
  const last = i === items.length - 1
  const onDone = (ok: boolean) => {
    if (recordable(it)) record(itemId(it), ok)
    setResults((r) => [...r, ok])
  }
  const onNext = () => setI(i + 1)
  const next = last ? 'الحصيلة' : 'التالي'

  return (
    <div className="runner">
      <h2 className="runner-head" ref={headRef} tabIndex={-1}>
        الإشارة {arNum(i + 1)} من {arNum(items.length)}
      </h2>
      {!hands && (
        <div className="runner-dots" aria-hidden="true">
          {items.map((_, k) => (
            <span key={k} className={k < results.length ? (results[k] ? 'is-ok' : 'is-err') : k === i ? 'is-now' : ''} />
          ))}
        </div>
      )}
      {it.kind === 'q' && <QuestionCue key={`${i}-${it.q.id}`} q={it.q} onDone={onDone} onNext={onNext} nextLabel={next} />}
      {it.kind === 'w' && <WhoseCue key={`${i}-${it.line.id}`} line={it.line} group={it.group} onDone={onDone} onNext={onNext} nextLabel={next} />}
      {it.kind === 'b' && (
        <section className="cue" aria-label="خطأ في البروفة">
          <BugDrill key={`${i}-${it.bug.id}`} d={it.bug} onDone={onDone} onNext={onNext} nextLabel={next} />
        </section>
      )}
      {it.kind === 'p' && (
        <section className="cue" aria-label="ترتيب المشهد">
          <ParsonsDrill key={`${i}-${it.parsons.id}`} d={it.parsons} onDone={onDone} onNext={onNext} nextLabel={next} />
        </section>
      )}
      {hands && (
        <div className="hands" role="img" aria-label={`${arNum(score)} إجابات صحيحة من ${arNum(items.length)}`}>
          {items.map((_, k) => (
            <Clap key={k} on={results[k] === true} />
          ))}
        </div>
      )}
    </div>
  )
}

export function MissedList({ missed, label = 'راجعي اللقطات التي أخطأتِ فيها:' }: { missed: Item[]; label?: string }) {
  if (!missed.length) return null
  return (
    <>
      <p className="summary-label">{label}</p>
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
  )
}
