import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { booklet } from '../content/data'
import { BookletView } from '../components/BookletView'
import { Inline } from '../components/Inline'
import { arNum } from '../components/SceneView'
import { Topbar } from '../components/Topbar'
import { usePageTitle } from '../components/PageMeta'

// القسم الذي تقرأ فيه الآن: آخر قسم تجاوز رأسه أعلى الشاشة
function useActiveSection() {
  const [active, setActive] = useState<string>(booklet.units[0].scenes[0].sections[0].id)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      // رأس المشهد (الفصل والعنوان وسطر المكان) يحسب لأول أقسامه
      const marks = document.querySelectorAll<HTMLElement>('.scene, .sec')
      let cur: string | undefined
      for (const m of marks) {
        if (m.getBoundingClientRect().top > 140) break
        cur = m.classList.contains('scene') ? m.querySelector('.sec')?.id : m.id
      }
      cur ??= marks[1]?.id
      if (cur) setActive(cur)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])
  return active
}

function Toc({ active, onPick }: { active: string; onPick?: () => void }) {
  const activeScene = active.split('--')[0]
  return (
    <ol className="toc">
      {booklet.units.map((u) => (
        <li key={u.n} className="toc-unit">
          <a href={`#u${u.n}`} onClick={onPick}>
            {u.title}
          </a>
          <ol>
            {u.scenes.map((s) => {
              const on = s.id === activeScene
              return (
                <li key={s.id} className={on ? 'toc-scene is-on' : 'toc-scene'}>
                  <a href={`#${s.id}`} onClick={onPick} aria-current={on ? 'location' : undefined}>
                    <span className="toc-n">{arNum(s.n)}</span>
                    <span>{s.title}</span>
                  </a>
                  {on && (
                    <ol className="toc-secs">
                      {s.sections.map((sec) => (
                        <li key={sec.id}>
                          <a href={`#${sec.id}`} onClick={onPick} aria-current={sec.id === active ? 'true' : undefined}>
                            <span className="toc-secnum" dir="ltr">
                              {sec.num}
                            </span>
                            <span>
                              <Inline text={sec.title} />
                            </span>
                          </a>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              )
            })}
          </ol>
        </li>
      ))}
    </ol>
  )
}

// درج الفهرس على الجوال: Esc يغلقه، والتركيز يبقى داخله ويعود لزر الفتح عند الإغلاق
function Drawer({ open, onClose, active }: { open: boolean; onClose: () => void; active: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const el = ref.current!
    const prev = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    el.querySelector<HTMLElement>('.drawer-close')?.focus()
    el.querySelector<HTMLElement>('[aria-current="location"]')?.scrollIntoView({ block: 'center' })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
      if (e.key !== 'Tab') return
      const f = [...el.querySelectorAll<HTMLElement>('a[href], button')]
      if (!f.length) return
      const first = f[0]
      const last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus()
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="drawer-layer">
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="drawer" role="dialog" aria-modal="true" aria-label="الفهرس" ref={ref}>
        <div className="drawer-top">
          <span className="drawer-title">الفهرس</span>
          <button type="button" className="drawer-close" onClick={onClose} aria-label="إغلاق الفهرس">
            ✕
          </button>
        </div>
        <nav aria-label="فهرس الكتيّب">
          <Toc active={active} onPick={onClose} />
        </nav>
      </div>
    </div>
  )
}

export function BookletPage() {
  usePageTitle('كتيّب العرض')
  const active = useActiveSection()
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const sideRef = useRef<HTMLElement>(null)
  const { hash } = useLocation()

  // الدخول برابط قسم: انتقل إليه بعد الرسم
  useEffect(() => {
    if (!hash) return
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'instant' })
  }, [hash])

  // يبقي البند النشط ظاهرًا داخل الفهرس الجانبي دون تحريك الصفحة
  useEffect(() => {
    const side = sideRef.current
    const a = side?.querySelector<HTMLElement>('a[aria-current="true"]') ?? side?.querySelector<HTMLElement>('a[aria-current="location"]')
    if (!side || !a) return
    const top = a.offsetTop - side.offsetTop
    if (top < side.scrollTop + 40 || top > side.scrollTop + side.clientHeight - 80) side.scrollTop = top - side.clientHeight / 3
  }, [active])

  return (
    <>
      <Topbar>
        <button type="button" className="toc-toggle" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
          <span aria-hidden="true">☰</span> الفهرس
        </button>
      </Topbar>
      <div className="booklet">
        <aside className="toc-side" ref={sideRef}>
          <nav aria-label="فهرس الكتيّب">
            <Toc active={active} />
          </nav>
        </aside>
        <main id="main" className="booklet-main" tabIndex={-1}>
          <header className="booklet-head">
            <h1 className="booklet-title">كتيّب العرض</h1>
          </header>
          <BookletView booklet={booklet} />
        </main>
      </div>
      <Drawer open={open} onClose={close} active={active} />
    </>
  )
}
