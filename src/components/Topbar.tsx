import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'

export function Topbar({ children }: { children?: ReactNode }) {
  return (
    <header className="topbar">
      <a className="skip" href="#main">
        تخطّي إلى المحتوى
      </a>
      <Link to="/" className="brand">
        تحت الضوء
      </Link>
      <div className="topbar-actions">{children}</div>
      <nav className="topnav" aria-label="أقسام الموقع">
        <NavLink to="/booklet">كتيّب العرض</NavLink>
        <NavLink to="/prompter">صندوق الملقّن</NavLink>
      </nav>
    </header>
  )
}
