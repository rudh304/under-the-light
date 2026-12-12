import { useSyncExternalStore, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { spectator, spectatorHint, toggleSpectator } from '../theater/store'

export function ChairIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="chair">
      <path d="M6 3h12v8H6zM5 11h14v4H5zM7 15v6M17 15v6M5 13h0" />
    </svg>
  )
}

// «من مقعد المتفرّج»: مفتاح ثابت يُحفظ في الجهاز، وبجانب الكرسي «مراجعة سريعة» (تحته على الجوال)
export function SpectatorToggle() {
  const on = spectator.use()
  return (
    <button
      type="button"
      className={`spectator ${on ? 'is-on' : ''}`}
      aria-pressed={on}
      aria-label="من مقعد المتفرّج: مراجعة سريعة"
      onClick={toggleSpectator}
    >
      <ChairIcon />
      <span className="spectator-t">مراجعة سريعة</span>
    </button>
  )
}

// سطر يظهر تحت الشريط أول مرة يُشغَّل فيها الوضع على هذا الجهاز، ثم يختفي بعد 4 ثوانٍ
export function SpectatorHint() {
  const on = useSyncExternalStore(spectatorHint.subscribe, spectatorHint.get, () => false)
  return (
    <div className="spectator-hint" role="status" aria-live="polite">
      {on && <p>من مقعد المتفرّج: مراجعة سريعة. المشاهد كلها مفتوحة وتظهر كاملة، والبروفات اختيارية.</p>}
    </div>
  )
}

export function Topbar({ children }: { children?: ReactNode }) {
  return (
    <header className="topbar">
      <a className="skip" href="#main">
        تخطّي إلى المحتوى
      </a>
      <Link to="/" className="brand">
        تحت الضوء
      </Link>
      <div className="topbar-actions">
        {children}
        <SpectatorToggle />
      </div>
      <nav className="topnav" aria-label="أقسام الموقع">
        <NavLink to="/" end>
          البهو
        </NavLink>
        <NavLink to="/booklet">كتيّب العرض</NavLink>
        <NavLink to="/prompter">صندوق الملقّن</NavLink>
      </nav>
    </header>
  )
}
