// «إشارة» واحدة: سؤال من questions.json أو سطر «لمن هذه الجملة؟»، ثم النتيجة وwhy وwrong ورابط «ارجعي للقطة».
// كل تفاعل بالنقر أو لوحة المفاتيح، بلا سحب.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Inline } from '../components/Inline'
import { BackLink, ReportButton } from '../components/SectionSheet'
import { reportText } from '../components/report'
import { plainText } from '../content/inline'
import { displayOrder, isCorrect, type Answer } from './engine'
import type { Match, Mcq, Order, Question, Tf, WhoseGroup, WhoseLine } from './types'

// نص لاتيني خالص (كود أو اسم) يُعرض ltr، وأي نص فيه عربي يبقى rtl، والكود بين ` يظهر في <code dir="ltr">
const AR = /[؀-ۿ]/
export const hasArabic = (s: string) => AR.test(s)
export function T({ text, className }: { text: string; className?: string }) {
  return (
    <bdi className={className} dir={AR.test(text) ? 'rtl' : 'ltr'}>
      <Inline text={text} />
    </bdi>
  )
}

export function Feedback({
  correct,
  answer,
  why,
  wrong,
  href,
  report,
  onNext,
  nextLabel = 'التالي',
}: {
  correct: boolean
  answer?: ReactNode
  why?: string
  wrong?: string
  href: string
  // نص «تبليغ عن خطأ» (لا زر بلا نص، مثل نتائج المعامل)
  report?: string
  onNext?: () => void
  nextLabel?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return (
    <div className={`feedback ${correct ? 'is-ok' : 'is-err'}`} ref={ref} tabIndex={-1} role="status" data-c="feedback">
      <p className="verdict">{correct ? 'صح' : 'خطأ'}</p>
      {answer && <div className="fb-answer">{answer}</div>}
      {why && (
        <p className="fb-why">
          <Inline text={why} />
        </p>
      )}
      {wrong && (
        <p className="fb-wrong">
          <Inline text={wrong} />
        </p>
      )}
      <div className="fb-actions">
        <BackLink href={href} />
        {report && <ReportButton text={report} />}
        {onNext && (
          <button type="button" className="btn btn-main" onClick={onNext}>
            {nextLabel}
          </button>
        )}
      </div>
    </div>
  )
}

interface CueProps {
  onDone: (correct: boolean) => void
  onNext?: () => void
  nextLabel?: string
}

export function QuestionCue({ q, onDone, onNext, nextLabel, order: fixedOrder, noReport = false }: { q: Question; order?: number[]; noReport?: boolean } & CueProps) {
  const [order] = useState(() => fixedOrder ?? displayOrder(q))
  const [answer, setAnswer] = useState<Answer | null>(null)
  const done = answer !== null
  const correct = done && isCorrect(q, answer)

  const finish = (a: Answer) => {
    if (done) return
    setAnswer(a)
    onDone(isCorrect(q, a))
  }

  let body: ReactNode
  let shown: ReactNode
  switch (q.type) {
    case 'mcq':
      body = <McqBody q={q} order={order} chosen={answer as number | null} onPick={finish} />
      shown = !correct && (
        <p>
          الإجابة: <T text={q.options[q.answer]} />
        </p>
      )
      break
    case 'tf':
      body = <TfBody q={q} chosen={answer as boolean | null} onPick={finish} />
      shown = !correct && <p>الإجابة: {q.answer ? 'صح' : 'خطأ'}</p>
      break
    case 'order':
      body = <OrderBody q={q} start={order} result={answer as number[] | null} onCheck={finish} />
      shown = !correct && (
        <>
          <p>الترتيب الصحيح:</p>
          <ol className="fb-list">
            {q.items.map((it, i) => (
              <li key={i}>
                <T text={it} />
              </li>
            ))}
          </ol>
        </>
      )
      break
    case 'match':
      body = <MatchBody q={q} rightOrder={order} result={answer as number[] | null} onCheck={finish} />
      shown = !correct && (
        <>
          <p>المطابقة الصحيحة:</p>
          <ul className="fb-list">
            {q.pairs.map(([l, r], i) => (
              <li key={i}>
                <T text={l} /> ← <T text={r} />
              </li>
            ))}
          </ul>
        </>
      )
      break
  }

  return (
    <section className="cue" data-c="cue" data-type={q.type} data-id={q.id} aria-label="سؤال">
      <p className="cue-q" data-c="q">
        <T text={q.q} />
      </p>
      {body}
      {done && (
        <Feedback
          correct={correct}
          answer={shown}
          why={q.why}
          wrong={q.wrong}
          href={q.href}
          report={noReport ? undefined : reportText.item('سؤال', q.id, q.q, q.href)}
          onNext={onNext}
          nextLabel={nextLabel}
        />
      )}
    </section>
  )
}

const stateOf = (isAnswer: boolean, isChosen: boolean, done: boolean) =>
  !done ? '' : isAnswer ? 'is-ok' : isChosen ? 'is-err' : 'is-off'

function McqBody({ q, order, chosen, onPick }: { q: Mcq; order: number[]; chosen: number | null; onPick: (a: number) => void }) {
  const done = chosen !== null
  return (
    <ul className="options">
      {order.map((i) => (
        <li key={i}>
          <button
            type="button"
            className={`option ${stateOf(i === q.answer, i === chosen, done)}`}
            onClick={() => onPick(i)}
            disabled={done}
            aria-pressed={i === chosen}
            data-c="option"
          >
            <T text={q.options[i]} />
          </button>
        </li>
      ))}
    </ul>
  )
}

function TfBody({ q, chosen, onPick }: { q: Tf; chosen: boolean | null; onPick: (a: boolean) => void }) {
  const done = chosen !== null
  return (
    <div className="options options-tf">
      {[true, false].map((v) => (
        <button
          key={String(v)}
          type="button"
          className={`option ${stateOf(v === q.answer, v === chosen, done)}`}
          onClick={() => onPick(v)}
          disabled={done}
          aria-pressed={v === chosen}
        >
          {v ? 'صح' : 'خطأ'}
        </button>
      ))}
    </div>
  )
}

// ---------- ترتيب: زرّا ↑ ↓ لكل بطاقة ----------
function OrderBody({ q, start, result, onCheck }: { q: Order; start: number[]; result: number[] | null; onCheck: (a: number[]) => void }) {
  const [seq, setSeq] = useState(start)
  const [moved, setMoved] = useState<{ item: number; dir: -1 | 1 } | null>(null)
  const refs = useRef(new Map<string, HTMLButtonElement>())
  const done = result !== null

  // يبقى التركيز على زر البطاقة التي تحركت
  useEffect(() => {
    if (!moved) return
    const pos = seq.indexOf(moved.item)
    const dir = pos === 0 ? 1 : pos === seq.length - 1 ? -1 : moved.dir
    refs.current.get(`${moved.item}:${dir}`)?.focus()
  }, [moved, seq])

  const move = (pos: number, dir: -1 | 1) => {
    const to = pos + dir
    if (to < 0 || to >= seq.length) return
    const next = [...seq]
    ;[next[pos], next[to]] = [next[to], next[pos]]
    setSeq(next)
    setMoved({ item: seq[pos], dir })
  }

  return (
    <>
      <ol className="order-list">
        {seq.map((item, pos) => (
          <li key={item} className={`order-item ${done ? (item === pos ? 'is-ok' : 'is-err') : ''}`} data-c="order-item">
            <span className="order-n" aria-hidden="true">
              {pos + 1}
            </span>
            <T className="order-text" text={q.items[item]} />
            {!done && (
              <span className="order-moves">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => move(pos, -1)}
                  disabled={pos === 0}
                  aria-label={`انقلي «${plainText(q.items[item])}» للأعلى`}
                  ref={(el) => {
                    if (el) refs.current.set(`${item}:-1`, el)
                  }}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => move(pos, 1)}
                  disabled={pos === seq.length - 1}
                  aria-label={`انقلي «${plainText(q.items[item])}» للأسفل`}
                  ref={(el) => {
                    if (el) refs.current.set(`${item}:1`, el)
                  }}
                >
                  ↓
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>
      {!done && (
        <button type="button" className="btn btn-main check-btn" onClick={() => onCheck(seq)}>
          تحقّقي
        </button>
      )}
    </>
  )
}

// ---------- مطابقة: اختاري اليسار ثم ما يقابله ----------
function MatchBody({ q, rightOrder, result, onCheck }: { q: Match; rightOrder: number[]; result: number[] | null; onCheck: (a: number[]) => void }) {
  const n = q.pairs.length
  const [links, setLinks] = useState<(number | null)[]>(() => Array(n).fill(null))
  const [sel, setSel] = useState(0)
  const done = result !== null
  const complete = links.every((l) => l !== null)

  const place = (right: number) => {
    const next = links.map((l) => (l === right ? null : l))
    next[sel] = right
    setLinks(next)
    // التالي: أول يسار بلا مقابل
    const free = next.findIndex((l) => l === null)
    if (free >= 0) setSel(free)
  }

  return (
    <>
      <ul className="match-rows">
        {q.pairs.map(([left], i) => {
          const r = links[i]
          const st = done ? (r === i ? 'is-ok' : 'is-err') : ''
          return (
            <li key={i}>
              <button
                type="button"
                className={`match-row ${st} ${!done && sel === i ? 'is-sel' : ''}`}
                onClick={() => setSel(i)}
                disabled={done}
                aria-pressed={!done && sel === i}
                data-c="match-left"
              >
                <T className="match-left" text={left} />
                <span className="match-slot">{r === null ? '…' : <T text={q.pairs[r][1]} />}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {!done && (
        <>
          <p className="match-hint">
            اختاري ما يقابل: <T className="match-hint-key" text={q.pairs[sel][0]} />
          </p>
          <ul className="match-pool">
            {rightOrder.map((ri) => (
              <li key={ri}>
                <button
                  type="button"
                  className={`chip ${links.includes(ri) ? 'is-used' : ''}`}
                  onClick={() => place(ri)}
                  data-c="match-right"
                >
                  <T text={q.pairs[ri][1]} />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-main check-btn" onClick={() => onCheck(links as number[])} disabled={!complete}>
            تحقّقي
          </button>
        </>
      )}
    </>
  )
}

// ---------- لمن هذه الجملة؟ ضوءان على يمين الخشبة ويسارها ----------
export function WhoseCue({ line, group, onDone, onNext, nextLabel }: { line: WhoseLine; group: WhoseGroup } & CueProps) {
  const [chosen, setChosen] = useState<'a' | 'b' | null>(null)
  const done = chosen !== null
  const pick = (o: 'a' | 'b') => {
    if (done) return
    setChosen(o)
    onDone(o === line.owner)
  }
  return (
    <section className="cue whose" data-c="whose" data-id={line.id} aria-label="لمن هذه الجملة؟">
      <p className="whose-title">لمن هذه الجملة؟</p>
      <p className="whose-line" data-c="whose-line">
        <T text={line.text} />
      </p>
      <div className="lights">
        {(['a', 'b'] as const).map((o) => (
          <button
            key={o}
            type="button"
            className={`light ${stateOf(o === line.owner, o === chosen, done)}`}
            onClick={() => pick(o)}
            disabled={done}
            aria-pressed={o === chosen}
          >
            <span className="light-beam" aria-hidden="true" />
            <T className="light-name" text={group[o]} />
          </button>
        ))}
      </div>
      {done && (
        <Feedback
          correct={chosen === line.owner}
          answer={
            chosen !== line.owner && (
              <p>
                الإجابة: <T text={group[line.owner]} />
              </p>
            )
          }
          href={line.href}
          report={reportText.item('سؤال', line.id, line.text, line.href)}
          onNext={onNext}
          nextLabel={nextLabel}
        />
      )}
    </section>
  )
}
