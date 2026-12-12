// المشهد: الستارة ← اللقطات تحت الضوء مع صف المقاعد ← تمارين الأكواد إن وُجدت ← البروفة بخمس إشارات
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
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
  const last = shots.length - 1
  const sectionFromHash = scene.sections.findIndex((s) => `#${s.id}` === decodeURIComponent(hash))

  const [phase, setPhase] = useState<Phase>(sectionFromHash >= 0 ? 'stage' : 'curtain')
  const [current, setCurrent] = useState(sectionFromHash >= 0 ? firstShotOf(shots, sectionFromHash) : 0)
  const [run, setRun] = useState<{ items: Item[]; key: number } | null>(null)
  const shown = spec ? Infinity : current

  const raise = () => {
    setPhase('opening')
    setTimeout(() => setPhase('stage'), reducedMotion() ? FADE_MS : OPEN_MS)
  }

  // «ارجعي للقطة» من البروفة: يفتح القسم في المشهد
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

  const next = useCallback(() => setCurrent((c) => Math.min(c + 1, last)), [last])
  const prev = useCallback(() => setCurrent((c) => Math.max(c - 1, 0)), [])

  const startRehearsal = useCallback(() => {
    setRun({ items: buildRehearsal(id, prevOf(id), pools), key: Date.now() })
    setPhase('rehearsal')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [id])

  // لوحة المفاتيح: ← أو المسافة للتالي، → أو Shift+المسافة للسابق (الصفحة RTL)
  useEffect(() => {
    if (phase !== 'stage' || spec) return
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable="true"], [role="tab"], .drill')) return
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

  // اللقطة الحالية تُحضر إلى مجال النظر
  useEffect(() => {
    if (phase !== 'stage' || spec) return
    const el = document.querySelector<HTMLElement>(`[data-shot="${current}"]`)
    if (!el) return
    const r = el.getBoundingClientRect()
    const bar = 140
    if (r.top < 100 || r.bottom > innerHeight - bar)
      el.scrollIntoView({ block: r.height > innerHeight - 240 ? 'start' : 'center', behavior: reducedMotion() ? 'instant' : 'smooth' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, phase, spec])

  const atEnd = spec || current === last
  const hasDrills = drillsOf(id).length > 0

  return (
    <>
      <Topbar />
      <Curtain state={phase === 'curtain' ? 'closed' : phase === 'opening' ? 'opening' : 'open'}>
        <p className="curtain-num">المشهد {arNum(scene.n)}</p>
        <p className="curtain-title">{scene.title}</p>
        <button type="button" className="btn btn-main raise-btn" onClick={raise} disabled={phase === 'opening'}>
          ارفعي الستارة
        </button>
      </Curtain>

      <main id="main" className={`theater ${spec ? 'is-full' : ''}`} tabIndex={-1} aria-hidden={phase === 'curtain' || undefined}>
        {phase === 'rehearsal' && run ? (
          <Rehearsal id={id} run={run} onRestart={startRehearsal} onBack={() => setPhase('stage')} />
        ) : (
          <>
            <SceneStage scene={scene} unit={unit} withIntro={withIntro} shots={shots} current={shown} onAdvance={next} />
            {atEnd && (
              <section className="scene-end" aria-label="بعد آخر لقطة">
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
        <nav className="shot-bar" aria-label="التنقل بين اللقطات">
          <div className="seats" aria-hidden="true">
            {shots.map((_, i) => (
              <span key={i} className={i <= current ? 'seat is-lit' : 'seat'} />
            ))}
          </div>
          <div className="shot-controls">
            <span className="shot-count" aria-live="polite">
              اللقطة {arNum(current + 1)} من {arNum(shots.length)}
            </span>
            <button type="button" className="btn" onClick={prev} disabled={current === 0}>
              السابق
            </button>
            {current < last ? (
              <button type="button" className="btn btn-main" onClick={next}>
                التالي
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
        onFinish={(score) => saveRehearsal(id, score)}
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
