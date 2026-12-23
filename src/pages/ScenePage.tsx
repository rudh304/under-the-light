// المشهد: الستارة ← اللقطات تحت الضوء مع صف المقاعد ← تمارين الأكواد إن وُجدت ← البروفة بخمس إشارات.
// المشهدان 4 و5 مقسّمان إلى أجزاء (parts.ts)، وأبعد لقطة وصلتها تُحفظ (position.ts) فتكمل منها.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { usePageTitle } from '../components/PageMeta'
import { reportText } from '../components/report'
import { ReportButton } from '../components/SectionSheet'
import { arNum, hasIntro } from '../components/SceneView'
import { Topbar } from '../components/Topbar'
import { drills, drillsOf } from '../drills/data'
import { SceneDrills } from '../drills/SceneDrills'
import { SceneLabs } from '../labs/Labs'
import { mapsOf } from '../maps/data'
import { MapView } from '../maps/MapView'
import { prompter } from '../prompter/data'
import { MissedList, Runner, type Item } from '../prompter/Runner'
import { Curtain, FADE_MS, OPEN_MS, reducedMotion } from '../theater/Curtain'
import { nextOf, prevOf, SCENE_ORDER, sceneEntry } from '../theater/order'
import { partAt, partsOf } from '../theater/parts'
import { anchorOf, clearFurthest, furthest, resolveAnchor, saveFurthest } from '../theater/position'
import { buildRehearsal } from '../theater/rehearsal'
import { SceneStage } from '../theater/SceneStage'
import { buildShots, firstShotOf } from '../theater/shots'
import { CUES, PASS_SCORE, rehearsals, saveRehearsal, sceneStates, spectator } from '../theater/store'
import { LockIcon } from './Lobby'

const pools = { questions: prompter.questions, bugs: drills.bugs, parsons: drills.parsons }

// المشهد يُبنى من جديد عند تغيّره (لا تنتقل حالته إلى مشهد آخر)
export function SceneRoute() {
  const { id = '' } = useParams()
  return <ScenePage key={id} id={id} />
}

function ScenePage({ id }: { id: string }) {
  const entry = sceneEntry(id)
  // عنوان التبويب للمشهد (والمقفل)، مثل «المشهد ٥: تطوير التطبيقات وأنواعها · تحت الضوء»
  usePageTitle(entry ? `المشهد ${arNum(entry.scene.n)}: ${entry.scene.title}` : undefined)
  const results = rehearsals.use()
  const spec = spectator.use()
  if (!entry) return <Navigate to="/" replace />
  const state = sceneStates(SCENE_ORDER, results, spec)[id]
  if (state === 'off') return <Locked n={entry.scene.n} title={entry.scene.title} />
  return <Theater id={id} />
}

function Locked({ n, title }: { n: number; title: string }) {
  return (
    <>
      <Topbar />
      <main id="main" className="locked" tabIndex={-1}>
        <LockIcon />
        <h1 className="locked-title">
          المشهد {arNum(n)}: {title}
        </h1>
        <p>هذا المشهد مطفأ بعد. يُضاء حين تُرفع ستارة المشهد الذي قبله.</p>
        <Link className="btn btn-main" to="/">
          البهو
        </Link>
      </main>
    </>
  )
}

type Phase = 'curtain' | 'opening' | 'stage' | 'rehearsal'

function Theater({ id }: { id: string }) {
  const { scene, unit, firstInUnit } = sceneEntry(id)!
  const spec = spectator.use()
  const { hash } = useLocation()
  const navigate = useNavigate()
  const withIntro = firstInUnit && hasIntro(unit)
  const shots = useMemo(() => buildShots(scene, withIntro), [scene, withIntro])
  const parts = useMemo(() => partsOf(scene, shots), [scene, shots])
  const last = shots.length - 1
  const sectionFromHash = scene.sections.findIndex((s) => `#${s.id}` === decodeURIComponent(hash))

  // أبعد لقطة وصلتها (محفوظة بموضعها في المحتوى). إن لم يعد قسمها موجودًا يُمسح الموضع
  const [saved] = useState(() => {
    const a = furthest.get()[id]
    if (!a) return null
    const i = resolveAnchor(scene, unit, shots, a)
    if (i === null) clearFurthest(id)
    return i
  })
  const reach = useRef(saved ?? 0)
  // داخل الزيارة: أبعد لقطة في كل جزء، فالعودة إلى جزء تجد مكانها فيه
  const partReach = useRef(new Map<number, number>())

  const [phase, setPhase] = useState<Phase>(sectionFromHash >= 0 ? 'stage' : 'curtain')
  const [current, setCurrent] = useState(sectionFromHash >= 0 ? firstShotOf(shots, sectionFromHash) : 0)
  const [run, setRun] = useState<{ items: Item[]; key: number } | null>(null)
  const shown = spec ? Infinity : current
  const partIdx = parts ? partAt(parts, current) : 0
  const part = parts && !spec ? parts[partIdx] : undefined

  const raise = (from: number) => {
    setCurrent(from)
    setPhase('opening')
    setTimeout(() => setPhase('stage'), reducedMotion() ? FADE_MS : OPEN_MS)
  }

  // رابط فيه قسم المشهد (/scene/sNN#القسم): يفتح القسم في المشهد
  useEffect(() => {
    if (sectionFromHash < 0) return
    setPhase('stage')
    setCurrent(firstShotOf(shots, sectionFromHash))
    requestAnimationFrame(() => {
      document.getElementById(scene.sections[sectionFromHash].id)?.scrollIntoView({ behavior: 'instant' })
      // يُزال رابط القسم بعد الوصول، ليعود التقدم لقطة لقطة طبيعيًا
      navigate(`/scene/${id}`, { replace: true })
    })
  }, [hash, sectionFromHash, shots, scene.sections, id, navigate])

  // الانتقال إلى لقطة: الخطوة الطبيعية للأمام وحدها تزيد أبعد لقطة (الرجوع والقفز إلى جزء لا يغيّرانها)
  const goTo = useCallback(
    (to: number, from: number) => {
      setCurrent(to)
      if (to === from + 1 && to > reach.current) {
        reach.current = to
        saveFurthest(id, anchorOf(scene, unit, shots, to))
      }
    },
    [id, scene, unit, shots],
  )

  // الجزء: آخر لقطة وصلتها فيه في هذه الزيارة؛ وإلا فما قبل أبعد لقطة يُعدّ مقروءًا، وما بعدها يبدأ من أوله
  const partTarget = useCallback(
    (p: number) => {
      const ps = parts!
      const mem = partReach.current.get(p)
      if (mem !== undefined) return mem
      const r = partAt(ps, reach.current)
      return p < r ? ps[p].end : p === r ? reach.current : ps[p].start
    },
    [parts],
  )

  // التقدم («التالي» والسهم والمسافة والنقر على اللقطة). في آخر الجزء «الجزء التالي» يبدأ الجزء من أوله،
  // إلا إذا زارته في هذه الزيارة فتعود إلى مكانها فيه. وأزرار الأجزاء وحدها تعرض الجزء المقروء كاملًا (partTarget)
  const next = useCallback(() => {
    if (current >= last) return
    if (parts && current === parts[partAt(parts, current)].end) {
      const p = partAt(parts, current) + 1
      goTo(partReach.current.get(p) ?? parts[p].start, current)
    } else goTo(current + 1, current)
  }, [current, last, parts, goTo])
  const prev = useCallback(() => setCurrent((c) => Math.max(c - 1, 0)), [])
  const goPart = (p: number) => setCurrent(partTarget(p))

  // على الخشبة فقط: والستارة مغلقة لم تصل الطالبة إلى أي لقطة بعد
  useEffect(() => {
    if (!parts || spec || phase !== 'stage') return
    const p = partAt(parts, current)
    partReach.current.set(p, Math.max(partReach.current.get(p) ?? current, current))
  }, [current, parts, spec, phase])

  const startRehearsal = useCallback(() => {
    setRun({ items: buildRehearsal(id, prevOf(id), pools), key: Date.now() })
    setPhase('rehearsal')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [id])

  // لوحة المفاتيح: ← أو المسافة للتالي، → أو Shift+المسافة للسابق (الصفحة RTL). لا تعمل وورقة مفتوحة
  useEffect(() => {
    if (phase !== 'stage' || spec) return
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (document.querySelector('dialog[open]')) return
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable="true"], [role="tab"], .drill, dialog')) return
      const onControl = !!t.closest('button, a')
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        next()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        prev()
      } else if (e.key === ' ' && !onControl) {
        e.preventDefault()
        if (e.shiftKey) prev()
        else next()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [phase, spec, next, prev])

  // اللقطة الحالية تُحضر إلى مجال النظر. وعند تغيّر الجزء ينتقل التركيز إلى أول عنوان فيه،
  // وتعود الصفحة إلى أعلى الخشبة إن كانت اللقطة أول الجزء
  // ارتفاع شريط اللقطات الفعلي في --shot-bar-h، فلا يغطي التذييل وزره في آخر الصفحة (والشريط أطول بصف الأجزاء)
  const barRef = useRef<HTMLElement>(null)
  const showBar = phase === 'stage' && !spec
  useEffect(() => {
    const bar = barRef.current
    if (!showBar || !bar) return
    const root = document.documentElement.style
    const set = () => root.setProperty('--shot-bar-h', `${Math.ceil(bar.getBoundingClientRect().height)}px`)
    set()
    const ro = new ResizeObserver(set)
    ro.observe(bar)
    return () => {
      ro.disconnect()
      root.removeProperty('--shot-bar-h')
    }
  }, [showBar])

  const lastPart = useRef(partIdx)
  useEffect(() => {
    if (phase !== 'stage' || spec) return
    const partChanged = lastPart.current !== partIdx
    lastPart.current = partIdx
    if (partChanged && part) {
      const head = document.querySelector<HTMLElement>('.stage .sec-title')
      if (head) {
        head.tabIndex = -1
        head.focus({ preventScroll: true })
      }
      if (current === part.start) {
        document.querySelector('.stage')?.scrollIntoView({ block: 'start', behavior: 'instant' })
        return
      }
    }
    const el = document.querySelector<HTMLElement>(`[data-shot="${current}"]`)
    if (!el) return
    const r = el.getBoundingClientRect()
    const bar = part ? 190 : 140 // ارتفاع شريط اللقطات (بصف الأجزاء أطول)
    if (partChanged || r.top < 100 || r.bottom > innerHeight - bar)
      el.scrollIntoView({ block: r.height > innerHeight - 240 ? 'start' : 'center', behavior: reducedMotion() || partChanged ? 'instant' : 'smooth' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, phase, spec])

  // التدوير أو تقسيم الشاشة: تعود اللقطة الحالية إلى مجال النظر. تغيّر الارتفاع وحده لا يحرّك الصفحة، فشريط
  // عنوان Safari يختفي ويعود أثناء التمرير، والكيبورد يغيّر الارتفاع أيضًا
  const lastWidth = useRef(document.documentElement.clientWidth)
  useEffect(() => {
    if (phase !== 'stage' || spec) return
    let t: ReturnType<typeof setTimeout> | undefined
    const onResize = () => {
      clearTimeout(t)
      t = setTimeout(() => {
        const w = document.documentElement.clientWidth
        if (w === lastWidth.current) return
        lastWidth.current = w
        if (document.documentElement.classList.contains('kb-open')) return
        document.querySelector(`[data-shot="${current}"]`)?.scrollIntoView({ block: 'center', behavior: 'instant' })
      }, 150)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      clearTimeout(t)
    }
  }, [phase, spec, current])

  const atEnd = spec || current === last
  const hasDrills = drillsOf(id).length > 0
  const atPartEnd = !!part && current === part.end && current < last
  // زر المتابعة: الرئيسي وعليه التركيز، و«ارفعي الستارة» تحته ثانويًا. لا يظهر عند اللقطة الأولى
  const resume = !spec && saved !== null && saved > 0 ? saved : null
  const resumeLabel =
    resume === null
      ? ''
      : parts
        ? `أكملي من الجزء ${arNum(partAt(parts, resume) + 1)}، اللقطة ${arNum(resume - parts[partAt(parts, resume)].start + 1)}`
        : `أكملي من اللقطة ${arNum(resume + 1)}`

  return (
    <>
      <Topbar />
      <Curtain state={phase === 'curtain' ? 'closed' : phase === 'opening' ? 'opening' : 'open'}>
        <p className="curtain-num">المشهد {arNum(scene.n)}</p>
        <p className="curtain-title">{scene.title}</p>
        {resume !== null && (
          <button type="button" className="btn btn-main raise-btn" onClick={() => raise(resume)} disabled={phase === 'opening'} data-c="resume">
            {resumeLabel}
          </button>
        )}
        <button
          type="button"
          className={resume === null ? 'btn btn-main raise-btn' : 'btn raise-btn raise-quiet'}
          onClick={() => raise(0)}
          disabled={phase === 'opening'}
          data-c="raise"
        >
          ارفعي الستارة
        </button>
      </Curtain>

      <main id="main" className={`theater ${spec ? 'is-full' : ''} ${part ? 'has-parts' : ''}`} tabIndex={-1} aria-hidden={phase === 'curtain' || undefined}>
        {phase === 'rehearsal' && run ? (
          <Rehearsal id={id} run={run} onRestart={startRehearsal} onBack={() => setPhase('stage')} />
        ) : (
          <>
            <SceneStage scene={scene} unit={unit} withIntro={withIntro} shots={shots} current={shown} part={part} onAdvance={next} />
            {atEnd && (
              <section className="scene-end" aria-label="بعد آخر لقطة">
                <ReportButton text={reportText.scene(scene)} className="scene-report" />
                {mapsOf(id).map((m) => (
                  <MapView key={m.id} map={m} />
                ))}
                <SceneLabs scene={id} />
                {hasDrills && (
                  <section className="scene-drills-wrap" aria-labelledby="sd-t">
                    <h2 className="scene-drills-t" id="sd-t">
                      تدريب الأكواد
                    </h2>
                    <SceneDrills scene={id} />
                  </section>
                )}
                <button type="button" className="btn btn-main to-rehearsal" onClick={startRehearsal}>
                  إلى البروفة
                </button>
              </section>
            )}
          </>
        )}
      </main>

      {phase === 'stage' && !spec && (
        <nav className="shot-bar" aria-label="التنقل بين اللقطات" ref={barRef}>
          {parts && (
            <div className="parts" role="group" aria-label="أجزاء المشهد" data-c="parts">
              {parts.map((_, p) => (
                <button key={p} type="button" className="part-btn" aria-current={p === partIdx ? 'step' : undefined} onClick={() => goPart(p)}>
                  الجزء {arNum(p + 1)}
                </button>
              ))}
            </div>
          )}
          <div className="seats" aria-hidden="true">
            {shots.slice(part?.start ?? 0, (part?.end ?? last) + 1).map((_, k) => (
              <span key={k} className={k + (part?.start ?? 0) <= current ? 'seat is-lit' : 'seat'} />
            ))}
          </div>
          <div className="shot-controls">
            <span className="shot-count" aria-live="polite" data-c="shot-count">
              {part && parts ? (
                <>
                  {/* تحت 400px يُخفى الجزء عن العين فقط (زره مضاء فوقه)، ويبقى لقارئات الشاشة */}
                  <span className="count-part">{`الجزء ${arNum(partIdx + 1)} من ${arNum(parts.length)} · `}</span>
                  {`اللقطة ${arNum(current - part.start + 1)} من ${arNum(part.end - part.start + 1)}`}
                </>
              ) : (
                `اللقطة ${arNum(current + 1)} من ${arNum(shots.length)}`
              )}
            </span>
            <button type="button" className="btn" onClick={prev} disabled={current === 0}>
              السابق
            </button>
            {current < last ? (
              <button type="button" className="btn btn-main" onClick={next}>
                {atPartEnd ? 'الجزء التالي' : 'التالي'}
              </button>
            ) : (
              <button type="button" className="btn btn-main" onClick={startRehearsal}>
                إلى البروفة
              </button>
            )}
          </div>
        </nav>
      )}
    </>
  )
}

function Rehearsal({ id, run, onRestart, onBack }: { id: string; run: { items: Item[]; key: number }; onRestart: () => void; onBack: () => void }) {
  const next = nextOf(id)
  return (
    <section className="rehearsal" aria-labelledby="reh-t">
      <h1 className="rehearsal-title" id="reh-t">
        البروفة
      </h1>
      <Runner
        key={run.key}
        items={run.items}
        hands
        onRestart={onRestart}
        restartLabel="نعيد البروفة؟"
        onFinish={(score) => {
          saveRehearsal(id, score)
          // ارتفعت الستارة: زيارة المراجعة تبدأ من أول المشهد
          if (score >= PASS_SCORE) clearFurthest(id)
        }}
        summary={(score, missed) =>
          score >= PASS_SCORE ? (
            <div className="result is-pass" data-c="pass">
              <div className="curtain-rise" aria-hidden="true" />
              <h2 className="result-title" tabIndex={-1} ref={(el) => el?.focus()}>
                رُفعت الستارة
              </h2>
              <p className="result-score">
                {arNum(score)} من {arNum(CUES)}
              </p>
              <MissedList missed={missed} />
              <div className="result-actions">
                {next ? (
                  <Link className="btn btn-main" to={`/scene/${next}`}>
                    المشهد التالي
                  </Link>
                ) : (
                  <Link className="btn btn-main" to="/opening">
                    ليلة الافتتاح
                  </Link>
                )}
                <Link className="btn" to="/">
                  البهو
                </Link>
              </div>
            </div>
          ) : (
            <div className="result is-fail" data-c="fail">
              <h2 className="result-title" tabIndex={-1} ref={(el) => el?.focus()}>
                نعيد البروفة؟
              </h2>
              <p className="result-score">
                {arNum(score)} من {arNum(CUES)} · ترتفع الستارة عند {arNum(PASS_SCORE)} من {arNum(CUES)}
              </p>
              <MissedList missed={missed} />
              <div className="result-actions">
                <button type="button" className="btn btn-main" onClick={onRestart}>
                  بروفة جديدة
                </button>
                <button type="button" className="btn" onClick={onBack}>
                  إلى المشهد
                </button>
              </div>
            </div>
          )
        }
      />
    </section>
  )
}
