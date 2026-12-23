// «خطأ في البروفة»: الخطوة 1 النقر على السطر الخاطئ (أو سطر من alsoWrong)، والخطوة 2 اختيار التصحيح (مخلوطة)
import { useState } from 'react'
import { Inline } from '../components/Inline'
import { Feedback, hasArabic } from '../prompter/Cue'
import { reportText } from '../components/report'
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

// تصحيح يبدأ بكلمة عربية تعليمةٌ (rtl، والكود فيها بين `)، وغيره سطر كود يُعرض كما هو.
// وملاحظة عربية بين قوسين بعد سطر الكود، مثل «(وإغلاقها </ol>)»، تُعزل rtl والوسم فيها ltr
const isNote = (fix: string) => hasArabic(fix.trimStart()[0] ?? '')
const TAIL = /^(.*?)(\s{2,})(\(.*[؀-ۿ].*\))$/
function Fix({ text }: { text: string }) {
  if (isNote(text)) return <Inline text={text} />
  const m = text.match(TAIL)
  if (!m) return <>{text}</>
  return (
    <>
      {m[1]}
      {m[2]}
      <bdi dir="rtl" className="fix-note">
        {m[3].split(/(<\/?[a-zA-Z][^>]*>)/).map((p, i) =>
          i % 2 ? (
            <bdi key={i} dir="ltr">
              {p}
            </bdi>
          ) : (
            p
          ),
        )}
      </bdi>
    </>
  )
}

export function BugDrill({ d, onDone, onNext, nextLabel }: Props) {
  const [fixOrder, setFixOrder] = useState(() => shuffle(d.fixes.map((_, i) => i)))
  // السطر الخاطئ الذي نُقر عليه، فيضيئه الضوء
  const [found, setFound] = useState<number | null>(null)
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
    if (found !== null || done) return
    if (i === d.wrongLine || d.alsoWrong.includes(i)) {
      setFound(i)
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
    setFound(null)
    setChosen(null)
    setMiss(null)
    setFixOrder(shuffle(d.fixes.map((_, i) => i)))
    setReported(false)
  }

  const correct = chosen === d.answer
  const answer = d.fixes[d.answer]
  return (
    <div className="drill-bug" data-c="drill-bug" data-id={d.id}>
      <p className="drill-task">
        <Inline text={d.task} />
      </p>
      <figure className="code drill-code" dir="ltr">
        <div className="code-scroll">
          <pre>
            <code>
              {d.lines.map((l, i) => {
                const lit = found === i
                const missed = miss?.line === i
                return (
                  <button
                    key={missed ? `${i}-${miss.n}` : i}
                    type="button"
                    className={`ln ln-btn ${lit ? 'is-lit' : ''} ${missed ? 'is-miss' : ''}`}
                    onClick={() => tapLine(i)}
                    aria-disabled={found !== null || done}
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
        {miss && found === null ? 'ليس هذا' : found !== null && !done ? 'اختاري التصحيح:' : ''}
      </p>
      {found !== null && (
        <ul className="options fixes">
          {fixOrder.map((f) => (
            <li key={f}>
              <button
                type="button"
                className={`option ${isNote(d.fixes[f]) ? '' : 'option-code'} ${done ? (f === d.answer ? 'is-ok' : f === chosen ? 'is-err' : 'is-off') : ''}`}
                onClick={() => pick(f)}
                disabled={done}
                dir={isNote(d.fixes[f]) ? 'rtl' : 'ltr'}
              >
                <Fix text={d.fixes[f]} />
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
                التصحيح:{' '}
                {isNote(answer) ? (
                  <Inline text={answer} />
                ) : (
                  <code className="ic" dir="ltr">
                    <Fix text={answer} />
                  </code>
                )}
              </p>
            )
          }
          why={d.why}
          href={d.href}
          report={reportText.item('تمرين', d.id, d.task, d.href)}
          onNext={onNext ?? (correct ? undefined : retry)}
          nextLabel={onNext ? nextLabel : 'حاولي مرة أخرى'}
        />
      )}
    </div>
  )
}
