// البهو: لافتة «تحت الضوء» بلمبات نحاسية تضيء تباعًا مرة واحدة، ثم جدول العروض بحالات المشاهد الثلاث
import { Link } from 'react-router-dom'
import { booklet } from '../content/data'
import { arNum } from '../components/SceneView'
import { Topbar } from '../components/Topbar'
import { rehearsals, sceneStates, setSpectator, spectator, type SceneState } from '../theater/store'
import { SCENE_ORDER } from '../theater/order'
import { usePageTitle } from '../components/PageMeta'

const BULBS = 18 // لكل من الصفين العلوي والسفلي

function Bulbs({ row }: { row: 'top' | 'bottom' }) {
  return (
    <span className={`bulbs bulbs-${row}`} aria-hidden="true">
      {Array.from({ length: BULBS }, (_, i) => (
        <span key={i} className="bulb" style={{ '--d': `${(row === 'top' ? i : BULBS * 2 - 1 - i) * 45}ms` } as React.CSSProperties} />
      ))}
    </span>
  )
}

const STATE_LABEL: Record<SceneState, string> = { off: 'مطفأ', lit: 'مضاء', raised: 'رُفعت الستارة' }

export function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" className="lock">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

export function Lobby() {
  usePageTitle()
  const spec = spectator.use()
  const states = sceneStates(SCENE_ORDER, rehearsals.use(), spec)
  return (
    <>
      <Topbar />
      <main id="main" className="lobby" tabIndex={-1}>
        <header className="marquee">
          <Bulbs row="top" />
          <h1 className="marquee-title">تحت الضوء</h1>
          <p className="marquee-sub">مراجعة تفاعلية لمقرر تطوير تطبيقات الأجهزة الذكية</p>
          <Bulbs row="bottom" />
        </header>

        <section className="schedule" aria-labelledby="schedule-t">
          <h2 className="schedule-title" id="schedule-t">
            جدول العروض
          </h2>
          <p className="spectator-invite">
            تريدين مراجعة سريعة؟ اجلسي في مقعد المتفرّج{' '}
            <button
              type="button"
              className="invite-chair"
              aria-label="اجلسي في مقعد المتفرّج: مراجعة سريعة"
              aria-pressed={spec}
              onClick={() => setSpectator(true)}
            >
              🪑
            </button>
          </p>
          {booklet.units.map((u) => (
            <section key={u.n} className="schedule-unit" aria-labelledby={`su-${u.n}`}>
              <h3 className="schedule-unit-t" id={`su-${u.n}`}>
                {u.title}
              </h3>
              <ol className="schedule-list">
                {u.scenes.map((s) => {
                  const st = states[s.id]
                  const body = (
                    <>
                      <span className="row-n">{arNum(s.n)}</span>
                      <span className="row-t">{s.title}</span>
                      <span className="row-state">
                        {st === 'off' && <LockIcon />}
                        {st === 'raised' && <span className="raised-dot" aria-hidden="true" />}
                        <span className="sr-only">{STATE_LABEL[st]}</span>
                      </span>
                    </>
                  )
                  return (
                    <li key={s.id} className={`schedule-row is-${st}`} data-c="schedule-row" data-state={st}>
                      {st === 'off' ? (
                        <span className="row-body" aria-disabled="true">
                          {body}
                        </span>
                      ) : (
                        <Link className="row-body" to={`/scene/${s.id}`}>
                          {body}
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}
        </section>

        <nav className="lobby-links" aria-label="روابط البهو">
          <Link to="/booklet">كتيّب العرض</Link>
          <Link to="/prompter">صندوق الملقّن</Link>
          <Link to="/opening">ليلة الافتتاح</Link>
        </nav>
      </main>
    </>
  )
}
