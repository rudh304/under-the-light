// المعامل العشرة (DESIGN.md): بعد المشهد وقبل البروفة. لا تضيف معلومة غير موجودة في content/،
// ولكل اختيار بديل بالنقر ولوحة المفاتيح (لا سحب فيها).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CodeBlock } from '../components/Blocks'
import { Inline } from '../components/Inline'
import { reportText } from '../components/report'
import { ReportButton } from '../components/SectionSheet'
import { booklet } from '../content/data'
import { plainText } from '../content/inline'
import type { Block, Section } from '../content/types'
import { Feedback, QuestionCue, T } from '../prompter/Cue'
import { shuffle } from '../prompter/engine'
import type { Question } from '../prompter/types'
import { APP_TYPES, BACKSTAGE, CHAIR, COLORS, COUNTER, LIGHTING, OPERATORS, POPUPS, SEASONS, SEATS } from './texts'

const plain = plainText
const sceneOf = (id: string) => booklet.units.flatMap((u) => u.scenes).find((s) => s.id === id)!
const section = (scene: string, num: string) => sceneOf(scene).sections.find((s) => s.num === num)!
const secHref = (scene: string, num: string) => `/booklet#${section(scene, num).id}`
const noop = () => {}

function Lab({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const scene = LABS.find((l) => l.id === id)?.scene ?? ''
  return (
    <section className="lab" data-c="lab" data-lab={id} aria-labelledby={`lab-${id}`}>
      <p className="lab-kicker">معمل</p>
      <h2 className="lab-title" id={`lab-${id}`}>
        {title}
      </h2>
      {children}
      <ReportButton text={reportText.place(scene, title)} />
    </section>
  )
}

// ---------- 1. الكرسي الذكي (s01) ----------
function ChairIcon({ lit }: { lit: boolean }) {
  return (
    <svg className={`lab-chair ${lit ? 'is-lit' : ''}`} viewBox="0 0 80 90" width="80" height="90" aria-hidden="true">
      <ellipse cx="40" cy="84" rx="30" ry="5" className="chair-spot" />
      <path d="M22 8h36v36H22zM16 44h48v10H16zM20 54v28M60 54v28" />
    </svg>
  )
}

export function ChairLab() {
  const [cards] = useState(() => shuffle([...CHAIR.needed, ...CHAIR.notNeeded]))
  const [picked, setPicked] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const right = checked && picked.every((p) => CHAIR.needed.includes(p))
  const toggle = (c: string) => {
    if (checked) return
    setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : p.length < 3 ? [...p, c] : p))
  }
  return (
    <Lab id="chair" title="الكرسي الذكي">
      <div className="chair-row">
        <ChairIcon lit={right} />
        <p className="lab-hint">اختاري الصفات الثلاث ({picked.length} من 3)</p>
      </div>
      <ul className="lab-cards">
        {cards.map((c) => {
          const on = picked.includes(c)
          const st = checked && on ? (CHAIR.needed.includes(c) ? 'is-ok' : 'is-err') : ''
          return (
            <li key={c}>
              <button type="button" className={`toggle lab-card ${st}`} aria-pressed={on} onClick={() => toggle(c)} disabled={checked && !on}>
                {c}
              </button>
            </li>
          )
        })}
      </ul>
      {!checked ? (
        <button type="button" className="btn btn-main" disabled={picked.length !== 3} onClick={() => setChecked(true)}>
          تحقّقي
        </button>
      ) : (
        <Feedback
          correct={right}
          why={right ? CHAIR.definition : CHAIR.notNeededLine}
          href={secHref('s01', '1.1')}
          onNext={() => {
            setPicked([])
            setChecked(false)
          }}
          nextLabel="من جديد"
        />
      )}
    </Lab>
  )
}

// ---------- 2. أرشيف المواسم (s03) ----------
export function SeasonsLab() {
  const steps: Question[] = useMemo(() => {
    const base = { scene: 's03', why: '', href: secHref('s03', '3.4') }
    return [
      { ...base, id: 'lab-seasons-1', type: 'order', q: 'رتّبي الأجيال:', items: SEASONS.map((s) => s.added) },
      { ...base, id: 'lab-seasons-2', type: 'match', q: 'طابقي كل جيل بسرعته:', pairs: SEASONS.map((s) => [s.g, s.speed]) },
      { ...base, id: 'lab-seasons-3', type: 'match', q: 'طابقي كل جيل بتقنيته:', pairs: SEASONS.map((s) => [s.g, s.tech]) },
    ]
  }, [])
  const [step, setStep] = useState(0)
  const [round, setRound] = useState(0)
  return (
    <Lab id="seasons" title="أرشيف المواسم">
      {step < steps.length ? (
        <QuestionCue
          key={`${round}-${step}`}
          q={steps[step]}
          onDone={noop}
          noReport
          onNext={() => setStep(step + 1)}
          nextLabel={step < steps.length - 1 ? 'التالي' : 'أنهي'}
        />
      ) : (
        <div className="lab-done">
          <ol className="season-strip">
            {SEASONS.map((s) => (
              <li key={s.g}>
                <strong>{s.g}</strong> <bdi>{s.decade}</bdi>
                <span>{s.speed}</span>
                <span dir="auto">{s.tech}</span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setStep(0)
              setRound(round + 1)
            }}
          >
            من جديد
          </button>
        </div>
      )}
    </Lab>
  )
}

// ---------- 3. قرار المخرجة (s05) ----------
// أسطر «متى تلجأ؟» من الأقسام 4.3–4.6 كما هي في الكتيّب
export function situations() {
  const out: { text: string; type: number; href: string }[] = []
  ;['4.3', '4.4', '4.5', '4.6'].forEach((num, type) => {
    const sec: Section = section('s05', num)
    const i = sec.blocks.findIndex((b) => b.t === 'p' && b.text.includes('متى تلجأ'))
    const list = sec.blocks.slice(i + 1).find((b): b is Extract<Block, { t: 'list' }> => b.t === 'list')
    list?.items.forEach((it) => out.push({ text: plain(it.text), type, href: `/booklet#${sec.id}` }))
  })
  return out
}

export function DirectorLab() {
  const [order] = useState(() => shuffle(situations()))
  const [k, setK] = useState(0)
  const s = order[k % order.length]
  const q: Question = { id: `lab-dir-${k}`, scene: 's05', type: 'mcq', q: s.text, options: APP_TYPES, answer: s.type, why: '', href: s.href }
  return (
    <Lab id="director" title="قرار المخرجة">
      <p className="lab-hint">
        الموقف {k % order.length + 1} من {order.length}: أي نوع تختارين؟
      </p>
      <QuestionCue key={k} q={q} order={[0, 1, 2, 3]} onDone={noop} noReport onNext={() => setK(k + 1)} nextLabel="موقف آخر" />
    </Lab>
  )
}

// ---------- 4. الكواليس والخشبة (s06) ----------
export function BackstageLab() {
  const [place, setPlace] = useState<Record<string, 'head' | 'body' | undefined>>({})
  const [checked, setChecked] = useState(false)
  const all = BACKSTAGE.tags.every((t) => place[t.code])
  const right = BACKSTAGE.tags.every((t) => place[t.code] === t.place)
  const inHead = BACKSTAGE.tags.filter((t) => place[t.code] === 'head')
  const inBody = BACKSTAGE.tags.filter((t) => place[t.code] === 'body')
  return (
    <Lab id="backstage" title="الكواليس والخشبة">
      <ul className="lab-rows">
        {BACKSTAGE.tags.map((t) => (
          <li key={t.code} className={checked ? (place[t.code] === t.place ? 'is-ok' : 'is-err') : ''}>
            <code className="ic" dir="ltr">
              {t.code}
            </code>
            <span className="seg" role="group" aria-label={t.code}>
              {(['head', 'body'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  className="toggle"
                  aria-pressed={place[t.code] === p}
                  onClick={() => {
                    setPlace({ ...place, [t.code]: p })
                    setChecked(false)
                  }}
                >
                  <bdi dir="ltr">{`<${p}>`}</bdi>
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <div className="mock-browser" aria-label="المعاينة">
        <div className="mock-tab" dir="ltr">
          {inHead.filter((t) => t.code.startsWith('<title>')).map((t) => t.show)[0] ?? ''}
        </div>
        <div className="mock-page" dir="ltr">
          {inBody.map((t) =>
            t.code.startsWith('<h1>') ? <h4 key={t.code}>{t.show}</h4> : t.code.startsWith('<p>') ? <p key={t.code}>{t.show}</p> : <p key={t.code}>{t.show}</p>,
          )}
        </div>
      </div>
      {!checked ? (
        <button type="button" className="btn btn-main" disabled={!all} onClick={() => setChecked(true)}>
          تحقّقي
        </button>
      ) : (
        <Feedback correct={right} why={BACKSTAGE.titleLine} wrong={BACKSTAGE.bodyLine} href={secHref('s06', '2.0.3')} />
      )}
    </Lab>
  )
}

// ---------- 5. شبّاك التذاكر (s11) ----------
export function ticketRows() {
  const tb = section('s11', '2.5.2').blocks.find((b): b is Extract<Block, { t: 'table' }> => b.t === 'table')!
  return tb.rows.map((r) => ({ type: r[0].match(/type="(\w+)"/)![1], desc: r[1] }))
}

export function TicketLab() {
  const rows = useMemo(ticketRows, [])
  const [options] = useState(() => shuffle(rows.map((r) => r.type)))
  const [chosen, setChosen] = useState<Record<number, string>>({})
  return (
    <Lab id="ticket" title="شبّاك التذاكر">
      <p className="lab-hint">لكل حقل اختاري قيمة type المناسبة، ثم جربي الحقل الحقيقي.</p>
      <ol className="ticket-rows">
        {rows.map((r, i) => {
          const c = chosen[i]
          return (
            <li key={i} className={c ? (c === r.type ? 'is-ok' : 'is-err') : ''}>
              <span className="ticket-desc">
                <Inline text={r.desc} />
              </span>
              <label className="ticket-pick">
                <code className="ic" dir="ltr">
                  type=
                </code>
                <select value={c ?? ''} onChange={(e) => setChosen({ ...chosen, [i]: e.target.value })} aria-label={`قيمة type: ${plain(r.desc)}`}>
                  <option value="" disabled>
                    …
                  </option>
                  {options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
                {c && <span className="mark">{c === r.type ? '✓' : `✗ ${r.type}`}</span>}
              </label>
              {c && (
                <span className="ticket-live" dir="ltr">
                  <input type={c} aria-label={`حقل حقيقي من نوع ${c}`} />
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </Lab>
  )
}

// ---------- 6. مخطط المقاعد (s09) ----------
type SeatCell = { tag: 'th' | 'td'; text: string }
const target: SeatCell[][] = [SEATS.head.map((t) => ({ tag: 'th', text: t })), ...SEATS.rows.map((r) => r.map((t) => ({ tag: 'td' as const, text: t })))]

export function SeatsLab() {
  const [rows, setRows] = useState<SeatCell[][]>([])
  const [checked, setChecked] = useState(false)
  const textAt = (r: number, c: number) => target[r]?.[c]?.text ?? ''
  const add = (tag: 'th' | 'td') => {
    if (!rows.length) return
    const r = rows.length - 1
    setRows(rows.map((row, i) => (i === r ? [...row, { tag, text: textAt(r, row.length) }] : row)))
    setChecked(false)
  }
  const undo = () => {
    const last = rows[rows.length - 1]
    setRows(last && last.length ? rows.map((r, i) => (i === rows.length - 1 ? r.slice(0, -1) : r)) : rows.slice(0, -1))
    setChecked(false)
  }
  const same = rows.length === target.length && rows.every((r, i) => r.length === target[i].length && r.every((c, j) => c.tag === target[i][j].tag))
  const code = [
    '<table border="1">',
    `    <caption>${SEATS.caption}</caption>`,
    ...rows.flatMap((r) => ['    <tr>', ...r.map((c) => `        <${c.tag}>${c.text}</${c.tag}>`), '    </tr>']),
    '</table>',
  ].join('\n')
  return (
    <Lab id="seats" title="مخطط المقاعد">
      <div className="seat-tools">
        <button type="button" className="btn" onClick={() => setRows([...rows, []])}>
          <bdi dir="ltr">+ &lt;tr&gt;</bdi>
        </button>
        <button type="button" className="btn" onClick={() => add('th')} disabled={!rows.length}>
          <bdi dir="ltr">+ &lt;th&gt;</bdi>
        </button>
        <button type="button" className="btn" onClick={() => add('td')} disabled={!rows.length}>
          <bdi dir="ltr">+ &lt;td&gt;</bdi>
        </button>
        <button type="button" className="btn btn-quiet-inline" onClick={undo} disabled={!rows.length}>
          تراجعي
        </button>
      </div>
      <div className="seat-preview" dir="ltr">
        <table border={1}>
          <caption>{SEATS.caption}</caption>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>{r.map((c, j) => (c.tag === 'th' ? <th key={j}>{c.text}</th> : <td key={j}>{c.text}</td>))}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <CodeBlock b={{ t: 'code', lang: 'html', code, page: 0 }} />
      {!checked ? (
        <button type="button" className="btn btn-main" onClick={() => setChecked(true)} disabled={!rows.length}>
          طابقي المثال
        </button>
      ) : (
        <Feedback correct={same} href={secHref('s09', '2.3.1')} onNext={() => setChecked(false)} nextLabel="أكملي التركيب" />
      )}
    </Lab>
  )
}

// ---------- 7. غرفة الإضاءة (s12) ----------
export function LightingLab() {
  const [sel, setSel] = useState('')
  const [lit, setLit] = useState<boolean[]>([false, false, false, false])
  const [bad, setBad] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const els = [...(stage.current?.querySelectorAll<HTMLElement>('[data-el]') ?? [])]
    if (!sel.trim()) {
      setLit(els.map(() => false))
      setBad(false)
      return
    }
    try {
      const hits = new Set(stage.current!.querySelectorAll(sel))
      setLit(els.map((e) => hits.has(e)))
      setBad(false)
    } catch {
      setLit(els.map(() => false))
      setBad(true)
    }
  }, [sel])
  return (
    <Lab id="lighting" title="غرفة الإضاءة">
      <label className="lab-field">
        <span>المحدد</span>
        <input dir="ltr" value={sel} onChange={(e) => setSel(e.target.value)} spellCheck={false} autoCapitalize="off" autoComplete="off" />
      </label>
      <div className="lab-chips" role="group" aria-label="محددات من المحتوى">
        {LIGHTING.chips.map((c) => (
          <button key={c} type="button" className="toggle" aria-pressed={sel === c} onClick={() => setSel(c)}>
            <bdi dir="ltr">{c}</bdi>
          </button>
        ))}
      </div>
      <p className="lab-status" role="status">
        {bad ? 'محدد غير صالح' : sel.trim() ? `يضيء ${lit.filter(Boolean).length} من ${lit.length}` : ''}
      </p>
      <div className="light-stage" ref={stage} dir="ltr">
        <h1 data-el className={lit[0] ? 'is-lit' : ''}>
          {LIGHTING.elements[0]}
        </h1>
        <p data-el className={lit[1] ? 'is-lit' : ''}>
          {LIGHTING.elements[1]}
        </p>
        <p data-el className={`center ${lit[2] ? 'is-lit' : ''}`}>
          {LIGHTING.elements[2]}
        </p>
        <p data-el id="demo" className={lit[3] ? 'is-lit' : ''}>
          {LIGHTING.elements[3]}
        </p>
      </div>
    </Lab>
  )
}

// ---------- 8. خالطة الألوان (s13) ----------
export function ColorsLab() {
  const [rgb, setRgb] = useState([255, 243, 220])
  const [hexOpts] = useState(() => shuffle(COLORS.map((c) => c.hex)))
  const [rgbOpts] = useState(() => shuffle(COLORS.map((c) => c.rgb)))
  const [pick, setPick] = useState<Record<string, { hex?: string; rgb?: string }>>({})
  const [checked, setChecked] = useState(false)
  const color = `rgb(${rgb.join(', ')})`
  const complete = COLORS.every((c) => pick[c.name]?.hex && pick[c.name]?.rgb)
  const right = COLORS.every((c) => pick[c.name]?.hex === c.hex && pick[c.name]?.rgb === c.rgb)
  const names = ['الأحمر', 'الأخضر', 'الأزرق']
  return (
    <Lab id="colors" title="خالطة الألوان">
      <div className="mixer">
        <div className="mixer-spot" style={{ background: `radial-gradient(ellipse at center, ${color}, transparent 70%)` }} aria-hidden="true" />
        <code className="ic mixer-value" dir="ltr">
          {color}
        </code>
        {rgb.map((v, i) => (
          <label key={i} className="mixer-slider">
            <span>{names[i]}</span>
            <input type="range" dir="ltr" min={0} max={255} value={v} onChange={(e) => setRgb(rgb.map((x, k) => (k === i ? Number(e.target.value) : x)))} />
            <output dir="ltr">{v}</output>
          </label>
        ))}
      </div>
      <p className="lab-hint">طابقي كل لون باسمه بـ hex وبـ rgb:</p>
      <ul className="color-rows">
        {COLORS.map((c) => {
          const p = pick[c.name] ?? {}
          const st = checked ? (p.hex === c.hex && p.rgb === c.rgb ? 'is-ok' : 'is-err') : ''
          return (
            <li key={c.name} className={st}>
              <button
                type="button"
                className="btn color-name"
                onClick={() => setRgb(c.rgb.match(/\d+/g)!.map(Number))}
                aria-label={`جربي ${c.name} في الخالطة`}
              >
                <span className="swatch" style={{ background: c.name }} aria-hidden="true" />
                <bdi dir="ltr">{c.name}</bdi>
              </button>
              <select dir="ltr" value={p.hex ?? ''} aria-label={`hex لـ ${c.name}`} onChange={(e) => (setPick({ ...pick, [c.name]: { ...p, hex: e.target.value } }), setChecked(false))}>
                <option value="" disabled>
                  hex
                </option>
                {hexOpts.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
              <select dir="ltr" value={p.rgb ?? ''} aria-label={`rgb لـ ${c.name}`} onChange={(e) => (setPick({ ...pick, [c.name]: { ...p, rgb: e.target.value } }), setChecked(false))}>
                <option value="" disabled>
                  rgb
                </option>
                {rgbOpts.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </li>
          )
        })}
      </ul>
      {!checked ? (
        <button type="button" className="btn btn-main" disabled={!complete} onClick={() => setChecked(true)}>
          تحقّقي
        </button>
      ) : (
        <Feedback correct={right} href={secHref('s13', '3.6')} />
      )}
    </Lab>
  )
}

// ---------- 9. الملقّن الصغير (s20) ----------
const RETURNS = ['true', 'false', 'null', POPUPS.input]
const expected = (w: 'confirm' | 'prompt', b: 'ok' | 'cancel') => (w === 'confirm' ? (b === 'ok' ? 'true' : 'false') : b === 'ok' ? POPUPS.input : 'null')

export function PopupsLab() {
  const [win, setWin] = useState<'alert' | 'confirm' | 'prompt' | null>(null)
  const [btn, setBtn] = useState<'ok' | 'cancel' | null>(null)
  const [guess, setGuess] = useState<string | null>(null)
  const [real, setReal] = useState<string | null>(null)
  const reset = (w: typeof win) => {
    setWin(w)
    setBtn(null)
    setGuess(null)
    setReal(null)
  }
  const tryIt = () => {
    if (win === 'confirm') setReal(String(window.confirm(POPUPS.confirmMsg)))
    else if (win === 'prompt') {
      const v = window.prompt(POPUPS.promptMsg, POPUPS.promptDefault)
      setReal(v === null ? 'null' : JSON.stringify(v))
    }
  }
  return (
    <Lab id="popups" title="الملقّن الصغير">
      <div className="lab-chips" role="group" aria-label="النافذة">
        {(['alert', 'confirm', 'prompt'] as const).map((w) => (
          <button key={w} type="button" className="toggle" aria-pressed={win === w} onClick={() => reset(w)}>
            <bdi dir="ltr">{w}</bdi>
          </button>
        ))}
      </div>
      {win === 'alert' && <p className="lab-answer">{POPUPS.alertOnly}</p>}
      {(win === 'confirm' || win === 'prompt') && (
        <>
          <div className="lab-chips" role="group" aria-label="الزر">
            {(['ok', 'cancel'] as const).map((b) => (
              <button
                key={b}
                type="button"
                className="toggle"
                aria-pressed={btn === b}
                onClick={() => {
                  setBtn(b)
                  setGuess(null)
                }}
              >
                {b === 'ok' ? POPUPS.ok : POPUPS.cancel}
              </button>
            ))}
          </div>
          {btn && (
            <>
              <p className="lab-hint">ماذا ترجع؟</p>
              <div className="lab-chips" role="group" aria-label="ما ترجعه">
                {RETURNS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`toggle ${guess ? (r === expected(win, btn) ? 'is-ok' : r === guess ? 'is-err' : '') : ''}`}
                    aria-pressed={guess === r}
                    disabled={!!guess}
                    onClick={() => setGuess(r)}
                  >
                    <T text={r} />
                  </button>
                ))}
              </div>
              {guess && <Feedback correct={guess === expected(win, btn)} answer={<p>الإجابة: <T text={expected(win, btn)} /></p>} href={secHref('s20', win === 'confirm' ? '4.6.2' : '4.6.3')} />}
            </>
          )}
          <button type="button" className="btn" onClick={tryIt}>
            جربيها
          </button>
          {real !== null && (
            <p className="lab-answer">
              <code className="ic" dir="ltr">
                {real}
              </code>
            </p>
          )}
        </>
      )}
    </Lab>
  )
}

// ---------- 10. عدّاد التحية: for وwhile (s21) ----------
const loopCodes = () =>
  sceneOf('s21')
    .sections.flatMap((s) => s.blocks)
    .filter((b): b is Extract<Block, { t: 'code' }> => b.t === 'code' && b.lang === 'javascript')

export function CounterLab() {
  const codes = useMemo(loopCodes, [])
  const [kind, setKind] = useState<0 | 1>(0)
  const [steps, setSteps] = useState<{ i: number; cond: boolean }[]>([])
  const done = steps.length > 0 && !steps[steps.length - 1].cond
  const step = () => {
    const i = steps.length
    setSteps([...steps, { i, cond: i <= 5 }])
  }
  return (
    <Lab id="counter" title="عدّاد التحية">
      <div className="lab-chips" role="group" aria-label="الحلقة">
        {(['for', 'while'] as const).map((k, i) => (
          <button
            key={k}
            type="button"
            className="toggle"
            aria-pressed={kind === i}
            onClick={() => {
              setKind(i as 0 | 1)
              setSteps([])
            }}
          >
            <bdi dir="ltr">{k}</bdi>
          </button>
        ))}
      </div>
      {codes[kind] && <CodeBlock b={codes[kind]} />}
      <div className="table-wrap" tabIndex={0} role="region" aria-label="تتبع الحلقة">
        <table>
          <thead>
            <tr>
              <th>
                <bdi dir="ltr">i</bdi>
              </th>
              <th>
                <bdi dir="ltr">{COUNTER.condition}</bdi>
              </th>
              <th>
                <bdi dir="ltr">document.write</bdi>
              </th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s) => (
              <tr key={s.i} className={s.cond ? '' : 'is-stop'}>
                <td dir="ltr">{s.i}</td>
                <td dir="ltr">{String(s.cond)}</td>
                <td dir="ltr">{s.cond ? COUNTER.printed + s.i : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="lab-actions">
        <button type="button" className="btn btn-main" onClick={step} disabled={done}>
          خطوة
        </button>
        <button type="button" className="btn" onClick={() => setSteps([])} disabled={!steps.length}>
          من البداية
        </button>
      </div>
      <p className="lab-status" role="status">
        {done ? `توقفت الحلقة عند i = ${steps[steps.length - 1].i}، وطُبع ${steps.length - 1} أسطر` : ''}
      </p>
    </Lab>
  )
}

// ---------- 10. عدّاد التحية: جدول العوامل (s18) ----------
const initialXY = (assume: string) => ({ x: Number(assume.match(/x=(\d+)/)?.[1] ?? 5), y: Number(assume.match(/y=(\d+)/)?.[1] ?? 5) })

function evaluate(op: string, x: number, y: number): string {
  switch (op) {
    case '++':
      return `y=${y + 1}`
    case '--':
      return `y=${y - 1}`
    case '%':
      return `x=${y % 2} · y=${y}`
    case '==':
      return String(x == 8)
    case '>':
      return String(x > 8)
    case '<=':
      return String(x <= 8)
    case '&&':
      return String(x < 10 && y > 1)
    case '||':
      return String(x == 5 || y == 5)
    case '!':
      return String(!(x == y))
  }
  return ''
}

export function OperatorsLab() {
  const [vals, setVals] = useState(() => OPERATORS.map((o) => initialXY(o.assume)))
  // x في x=y%2 يُسند ولا يُقرأ
  const uses = (o: (typeof OPERATORS)[number], v: 'x' | 'y') => !(o.op === '%' && v === 'x') && new RegExp(`\\b${v}\\b`).test(o.expr)
  const set = (i: number, k: 'x' | 'y', d: number) => setVals(vals.map((v, j) => (j === i ? { ...v, [k]: v[k] + d } : v)))
  return (
    <Lab id="operators" title="عدّاد التحية: العوامل">
      <div className="table-wrap" tabIndex={0} role="region" aria-label="جدول العوامل">
        <table className="ops">
          <thead>
            <tr>
              <th>مثال</th>
              <th>
                <bdi dir="ltr">x</bdi>
              </th>
              <th>
                <bdi dir="ltr">y</bdi>
              </th>
              <th>الناتج</th>
            </tr>
          </thead>
          <tbody>
            {OPERATORS.map((o, i) => (
              <tr key={o.op}>
                <td>
                  <code className="ic" dir="ltr">
                    {o.expr}
                  </code>
                  <span className="ops-assume">{o.assume}</span>
                </td>
                {(['x', 'y'] as const).map((k) => (
                  <td key={k}>
                    {uses(o, k) ? (
                      <span className="stepper" dir="ltr">
                        <button type="button" className="icon-btn" onClick={() => set(i, k, -1)} aria-label={`أنقصي ${k} في ${o.expr}`}>
                          −
                        </button>
                        <output>{vals[i][k]}</output>
                        <button type="button" className="icon-btn" onClick={() => set(i, k, 1)} aria-label={`زيدي ${k} في ${o.expr}`}>
                          +
                        </button>
                      </span>
                    ) : (
                      ''
                    )}
                  </td>
                ))}
                <td dir="ltr" className="ops-result" data-c="op-result">
                  {evaluate(o.op, vals[i].x, vals[i].y)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Lab>
  )
}

// المعامل لكل مشهد (عدّاد التحية جزءان: for وwhile في s21، والعوامل في s18)
export const LABS: { scene: string; id: string; title: string; C: () => JSX.Element }[] = [
  { scene: 's01', id: 'chair', title: 'الكرسي الذكي', C: ChairLab },
  { scene: 's03', id: 'seasons', title: 'أرشيف المواسم', C: SeasonsLab },
  { scene: 's05', id: 'director', title: 'قرار المخرجة', C: DirectorLab },
  { scene: 's06', id: 'backstage', title: 'الكواليس والخشبة', C: BackstageLab },
  { scene: 's09', id: 'seats', title: 'مخطط المقاعد', C: SeatsLab },
  { scene: 's11', id: 'ticket', title: 'شبّاك التذاكر', C: TicketLab },
  { scene: 's12', id: 'lighting', title: 'غرفة الإضاءة', C: LightingLab },
  { scene: 's13', id: 'colors', title: 'خالطة الألوان', C: ColorsLab },
  { scene: 's18', id: 'operators', title: 'عدّاد التحية: العوامل', C: OperatorsLab },
  { scene: 's20', id: 'popups', title: 'الملقّن الصغير', C: PopupsLab },
  { scene: 's21', id: 'counter', title: 'عدّاد التحية', C: CounterLab },
]

export function SceneLabs({ scene }: { scene: string }) {
  return (
    <>
      {LABS.filter((l) => l.scene === scene).map((l) => (
        <l.C key={l.id} />
      ))}
    </>
  )
}
