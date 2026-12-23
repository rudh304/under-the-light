import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '../../components/Topbar'
import { usePageTitle } from '../../components/PageMeta'

export function PrompterLayout({ title, children, hub = false, wide = false }: { title: string; children: ReactNode; hub?: boolean; wide?: boolean }) {
  usePageTitle(title)
  return (
    <>
      <Topbar />
      <main id="main" className={wide ? 'prompter is-wide' : 'prompter'} tabIndex={-1}>
        {!hub && (
          <Link className="crumb" to="/prompter">
            صندوق الملقّن
          </Link>
        )}
        <h1 className="prompter-title">{title}</h1>
        {children}
      </main>
    </>
  )
}
