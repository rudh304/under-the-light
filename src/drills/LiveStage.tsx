// «الخشبة الحية»: محرر وعرض، وشروط تُفحص داخل iframe معزول بعد كل تعديل بتأخير 400ms.
// إطار الفحص مخفي ويعترض النوافذ المنبثقة؛ وإطار «العرض» يعمل كما يعمل الكود في المتصفح.
// في الإطارين حارس للحلقات (guard.ts): الحلقة التي لا تتوقف تُوقف، ويرسل الإطار loop فتظهر رسالة.
import { useEffect, useId, useRef, useState } from 'react'
import { Inline } from '../components/Inline'
import { BackLink, ReportButton } from '../components/SectionSheet'
import { reportText } from '../components/report'
import { plainText } from '../content/inline'
import { T } from '../prompter/Cue'
import { checkerDoc, describe, SANDBOX } from './checks'
import { CodeEditor } from './CodeEditor'
import { LOOP_MSG, viewDoc } from './guard'
import { markDone } from './store'
import type { Live } from './types'

export const CHECK_DELAY = 400

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

let seq = 0

export function LiveStage({ d }: { d: Live }) {
  const uid = useId()
  const [code, setCode] = useState(d.start)
  const [touched, setTouched] = useState(false)
  // الحل المعروض وحده لا يُعدّ إنجازًا؛ أي تعديل بعده يُعدّ
  const [fromSolution, setFromSolution] = useState(false)
  const [tab, setTab] = useState<'code' | 'view'>('code')
  const [hint, setHint] = useState(false)
  const [results, setResults] = useState<boolean[]>(() => d.checks.map(() => false))
  const settled = useDebounced(code, CHECK_DELAY)
  const [nonce, setNonce] = useState('')
  const frame = useRef<HTMLIFrameElement>(null)
  const view = useRef<HTMLIFrameElement>(null)
  // الكود الذي توقفت فيه حلقة (بمعرّف تشغيله)، فتختفي الرسالة مع أول تعديل
  const [loopAt, setLoopAt] = useState('')

  useEffect(() => setNonce(`${uid}-${++seq}`), [settled, uid])

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const fromChecker = e.source === frame.current?.contentWindow
      if (!fromChecker && e.source !== view.current?.contentWindow) return
      const data = e.data as { nonce?: string; results?: boolean[]; loop?: boolean }
      if (data?.nonce !== nonce) return
      if (data.loop) setLoopAt(nonce)
      if (fromChecker && Array.isArray(data.results)) setResults(data.results)
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [nonce])

  const passed = results.length === d.checks.length && results.every(Boolean)
  useEffect(() => {
    if (passed && touched && !fromSolution) markDone(d.id)
  }, [passed, touched, fromSolution, d.id])

  const edit = (v: string) => {
    setCode(v)
    setLoopAt('')
    setTouched(true)
    setFromSolution(false)
  }

  return (
    <div className={`drill-live ${passed && touched ? 'is-passed' : ''}`} data-c="drill-live" data-passed={passed && touched ? 'true' : 'false'}>
      <p className="drill-task">
        <Inline text={d.task} />
      </p>
      <ul className="conditions" aria-label="الشروط">
        {d.checks.map((c, i) => (
          <li key={i} className={results[i] ? 'is-ok' : ''} data-c="condition">
            <span className="cond-mark" aria-hidden="true">
              {results[i] ? '✓' : '○'}
            </span>
            <T text={describe(c)} />
            <span className="sr-only">{results[i] ? ' (تحقق)' : ' (لم يتحقق بعد)'}</span>
          </li>
        ))}
      </ul>
      <p className="loop-stop" role="status" data-c="loop-stop">
        {loopAt && loopAt === nonce ? LOOP_MSG : ''}
      </p>
      {passed && touched && (
        <p className="curtain-up" role="status">
          رُفعت الستارة
        </p>
      )}

      <div className="live-tabs" role="tablist" aria-label="الخشبة الحية">
        {(['code', 'view'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            id={`${uid}-tab-${t}`}
            aria-selected={tab === t}
            aria-controls={`${uid}-panel-${t}`}
            className="live-tab"
            onClick={() => setTab(t)}
          >
            {t === 'code' ? 'الكود' : 'العرض'}
          </button>
        ))}
      </div>
      <div className="live-panes">
        <div className={`live-pane ${tab === 'code' ? 'is-on' : ''}`} role="tabpanel" id={`${uid}-panel-code`} aria-labelledby={`${uid}-tab-code`}>
          <CodeEditor value={code} onChange={edit} label={`محرر الكود: ${plainText(d.task)}`} />
        </div>
        <div className={`live-pane ${tab === 'view' ? 'is-on' : ''}`} role="tabpanel" id={`${uid}-panel-view`} aria-labelledby={`${uid}-tab-view`}>
          <iframe ref={view} className="live-view" title="العرض" sandbox={SANDBOX} srcDoc={nonce ? viewDoc(settled, nonce) : ''} />
        </div>
      </div>
      {/* إطار الفحص: يُرسم خارج الشاشة (لا display:none) ليُحسب innerText والأنماط */}
      <iframe ref={frame} className="live-checker" title="فحص الشروط" aria-hidden="true" tabIndex={-1} sandbox={SANDBOX} srcDoc={nonce ? checkerDoc(settled, d.checks, nonce) : ''} />

      <div className="live-actions">
        <button type="button" className="btn" onClick={() => setHint((h) => !h)} aria-expanded={hint}>
          تلميح
        </button>
        {touched && (
          <button type="button" className="btn" onClick={() => {
              edit(d.solution)
              setFromSolution(true)
            }}
            data-c="show-solution">
            اعرضي الحل
          </button>
        )}
        <button
          type="button"
          className="btn btn-quiet-inline"
          onClick={() => {
            setCode(d.start)
            setLoopAt('')
            setTouched(false)
            setFromSolution(false)
          }}
        >
          ابدئي من جديد
        </button>
        <BackLink href={d.href} />
        <ReportButton text={reportText.item('تمرين', d.id, d.task, d.href)} />
      </div>
      {hint && (
        <p className="live-hint">
          <T text={d.hint} />
        </p>
      )}
    </div>
  )
}
