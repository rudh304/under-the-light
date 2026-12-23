// «ترتيب المشهد»: بطاقات تُسحب للترتيب، ولكل بطاقة زرّا ↑ ↓ بديلًا للسحب، وزر بين الخشبة و«الكواليس».
// الأسطر الزائدة (distractors) يجب أن تبقى في الكواليس، وأسطر swap يجوز تبديلها فيما بينها. المسافات البادئة تُعرض كما هي.
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Inline } from '../components/Inline'
import { Feedback } from '../prompter/Cue'
import { reportText } from '../components/report'
import { shuffle } from '../prompter/engine'
import { orderOk, slotOk } from './order'
import { markDone } from './store'
import type { Parsons } from './types'

interface Token {
  key: number
  text: string
}

// في البروفة: onDone مرة واحدة بنتيجة أول تحقق، وonNext بدل «حاولي مرة أخرى»
export function ParsonsDrill({ d, onDone, onNext, nextLabel }: { d: Parsons; onDone?: (correct: boolean) => void; onNext?: () => void; nextLabel?: string }) {
  const tokens: Token[] = [...d.lines, ...d.distractors].map((text, key) => ({ key, text }))
  const initial = () => {
    let s = shuffle(tokens.map((t) => t.key))
    // لا تبدأ البطاقات مرتبة ترتيبًا صحيحًا (ومنه ما تسمح به swap)
    for (let k = 0; k < 20 && !d.distractors.length && orderOk(d, s.map((i) => tokens[i].text)); k++) s = shuffle(s)
    return s
  }
  const [stage, setStage] = useState<number[]>(initial)
  const [back, setBack] = useState<number[]>([])
  const [checked, setChecked] = useState(false)
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const btnRefs = useRef(new Map<string, HTMLButtonElement>())

  const textOf = (k: number) => tokens[k].text
  const correct = orderOk(d, stage.map(textOf))

  // التركيز يتبع البطاقة بعد تحريكها بالأزرار
  useEffect(() => {
    if (focusKey) btnRefs.current.get(focusKey)?.focus()
  }, [focusKey, stage, back])

  // في البروفة يُقفل الترتيب بعد التحقق
  const locked = checked && !!onNext
  const edit = () => {
    if (!onNext) setChecked(false)
  }
  const move = (pos: number, dir: -1 | 1) => {
    if (locked) return
    const to = pos + dir
    if (to < 0 || to >= stage.length) return
    const next = [...stage]
    ;[next[pos], next[to]] = [next[to], next[pos]]
    setStage(next)
    const edge = to === 0 ? 1 : to === next.length - 1 ? -1 : dir
    setFocusKey(`${next[to]}:${edge}`)
    edit()
  }
  const toBack = (pos: number) => {
    if (locked) return
    const k = stage[pos]
    setStage(stage.filter((_, i) => i !== pos))
    setBack([...back, k])
    setFocusKey(`${k}:in`)
    edit()
  }
  const toStage = (pos: number) => {
    if (locked) return
    const k = back[pos]
    setBack(back.filter((_, i) => i !== pos))
    setStage([...stage, k])
    setFocusKey(`${k}:out`)
    edit()
  }

  // السحب بالمؤشر (لمس أو فأرة) من مقبض البطاقة
  const onDragStart = (e: RPointerEvent<HTMLElement>, k: number) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag(k)
  }
  const onDragMove = (e: RPointerEvent<HTMLElement>) => {
    if (drag === null || !listRef.current || locked) return
    const items = [...listRef.current.querySelectorAll<HTMLElement>('[data-key]')]
    const others = items.filter((el) => Number(el.dataset.key) !== drag)
    const idx = others.filter((el) => {
      const r = el.getBoundingClientRect()
      return r.top + r.height / 2 < e.clientY
    }).length
    const rest = stage.filter((k) => k !== drag)
    const next = [...rest.slice(0, idx), drag, ...rest.slice(idx)]
    if (next.join() !== stage.join()) {
      setStage(next)
      edit()
    }
  }
  const onDragEnd = () => setDrag(null)

  const reset = () => {
    setStage(initial())
    setBack([])
    setChecked(false)
  }

  const ref = (key: string) => (el: HTMLButtonElement | null) => {
    if (el) btnRefs.current.set(key, el)
  }
  const lineState = (k: number, i: number) => (!checked ? '' : slotOk(d, i, textOf(k)) ? 'is-ok' : 'is-err')

  return (
    <div className="drill-parsons" data-c="drill-parsons" data-id={d.id}>
      <p className="drill-task">
        <Inline text={d.task} />
      </p>
      <ol className="parsons-stage" ref={listRef} aria-label="الخشبة">
        {stage.map((k, i) => (
          <li key={k} data-key={k} className={`parsons-card ${lineState(k, i)} ${drag === k ? 'is-drag' : ''}`}>
            <span
              className="drag-handle"
              aria-hidden="true"
              onPointerDown={(e) => onDragStart(e, k)}
              onPointerMove={onDragMove}
              onPointerUp={onDragEnd}
              onPointerCancel={onDragEnd}
            >
              ⋮⋮
            </span>
            <code className="parsons-line" dir="ltr">
              {textOf(k)}
            </code>
            <span className="parsons-moves">
              <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`انقلي «${textOf(k).trim()}» للأعلى`} ref={ref(`${k}:-1`)}>
                ↑
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => move(i, 1)}
                disabled={i === stage.length - 1}
                aria-label={`انقلي «${textOf(k).trim()}» للأسفل`}
                ref={ref(`${k}:1`)}
              >
                ↓
              </button>
              <button type="button" className="icon-btn side-btn" onClick={() => toBack(i)} aria-label={`أخرجي «${textOf(k).trim()}» إلى الكواليس`} ref={ref(`${k}:out`)}>
                ⤓
              </button>
            </span>
          </li>
        ))}
      </ol>
      <div className="backstage">
        <p className="backstage-t">الكواليس</p>
        {back.length === 0 ? (
          <p className="backstage-empty">الأسطر التي لا تنتمي للكود تُترك هنا.</p>
        ) : (
          <ul className="parsons-back">
            {back.map((k, i) => (
              <li key={k} className={`parsons-card ${checked ? (d.lines.includes(textOf(k)) && !correct ? 'is-err' : '') : ''}`}>
                <code className="parsons-line" dir="ltr">
                  {textOf(k)}
                </code>
                <button type="button" className="icon-btn side-btn" onClick={() => toStage(i)} aria-label={`أعيدي «${textOf(k).trim()}» إلى الخشبة`} ref={ref(`${k}:in`)}>
                  ⤒
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {!checked ? (
        <button
          type="button"
          className="btn btn-main check-btn"
          onClick={() => {
            setChecked(true)
            if (correct) markDone(d.id)
            onDone?.(correct)
          }}
        >
          تحقّقي
        </button>
      ) : (
        <Feedback
          correct={correct}
          answer={
            !correct && (
              <>
                <p>الترتيب الصحيح:</p>
                <pre className="fb-code" dir="ltr">
                  {d.lines.join('\n')}
                </pre>
              </>
            )
          }
          why={d.why}
          href={d.href}
          report={reportText.item('تمرين', d.id, d.task, d.href)}
          onNext={onNext ?? (correct ? undefined : reset)}
          nextLabel={onNext ? nextLabel : 'حاولي مرة أخرى'}
        />
      )}
    </div>
  )
}
