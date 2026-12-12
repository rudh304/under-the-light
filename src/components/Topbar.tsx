import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function Topbar({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="topbar">
      <a className="skip" href="#main">
        تخطّي إلى المحتوى
      </a>
      <Link to="/" className="brand">
        تحت الضوء
      </Link>
      <span className="topbar-title">{title}</span>
      <div className="topbar-actions">{children}</div>
    </header>
  )
}
