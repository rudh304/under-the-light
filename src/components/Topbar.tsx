import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { spectator, toggleSpectator } from '../theater/store'

export function ChairIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="chair">
      <path d="M6 3h12v8H6zM5 11h14v4H5zM7 15v6M17 15v6M5 13h0" />
    </svg>
  )
}

// «من مقعد المتفرّج»: مفتاح ثابت يُحفظ في الجهاز
export function SpectatorToggle() {
  const on = spectator.use()
  return (
    <button type="button" className={`spectator ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={toggleSpectator}>
      <ChairIcon />
      <span className="spectator-t">من مقعد المتفرّج</span>
    </button>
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
