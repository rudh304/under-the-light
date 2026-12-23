// ورقة «ارجعي للقطة»: تفتح نص القسم فوق الصفحة بدل الانتقال إليه، فلا تضيع البروفة ولا الإجابات.
// على الجوال من أسفل الشاشة (85dvh)، ومن 768px لوحة جانبية. البنية من ../rasin-night/src/components/SectionSheet.tsx.
//
// السجل: الفتح يضيف خطوة واحدة على الرابط نفسه بحالة { sheet: القسم }، والإغلاق (زر أو Esc أو خارجها) يرجع خطوة
// واحدة، وزر رجوع الجهاز يزيلها هو، فيعود السجل كما كان. المسار لا يتغير، فلا يُعاد بناء الصفحة تحتها.
// «للأمام» بعد الإغلاق يعيد الخطوة نفسها فتُفتح الورقة سليمة. وبعد تحديث الصفحة والورقة مفتوحة يُرجَع خطوة
// (لا replace)، فلا تبقى خطوتان متطابقتان.
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { booklet } from '../content/data'
import type { Section } from '../content/types'
import { Blocks, NEW_TAB, NoteLinkBase, NoteLinkNewTab } from './Blocks'
import { SectionTitle } from './SectionView'

// القسم من رابط «ارجعي للقطة»: /booklet#القسم أو /scene/sNN#القسم
const SECTIONS = new Map<string, Section>(booklet.units.flatMap((u) => u.scenes.flatMap((s) => s.sections.map((sec) => [sec.id, sec] as const))))
export const sectionOfHref = (href: string): Section | undefined => {
  const m = href.match(/#(.+)$/)
  return m ? SECTIONS.get(decodeURIComponent(m[1])) : undefined
}

type SheetState = { sheet?: string } | null
const Open = createContext<(href: string, opener: HTMLElement) => void>(() => {})

export function SheetProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as SheetState
  const sec = state?.sheet ? SECTIONS.get(state.sheet) : undefined
  const opener = useRef<HTMLElement | null>(null)
  // الإغلاق مرة واحدة لكل فتح: يُقفل حتى يتغير موضع السجل
  const closing = useRef(false)
  const first = useRef(true)

  useEffect(() => {
    closing.current = false
  }, [location.key])

  // بعد تحديث الصفحة والورقة مفتوحة: الخطوة التي قبلها هي الصفحة نفسها بلا ورقة، فنرجع إليها
  useEffect(() => {
    if (!first.current) return
    first.current = false
    if (!state?.sheet) return
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const open = useCallback(
    (href: string, el: HTMLElement) => {
      const target = sectionOfHref(href)
      if (!target || state?.sheet) return
      opener.current = el
      navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { state: { ...(state ?? {}), sheet: target.id } })
    },
    [navigate, location.pathname, location.search, location.hash, state],
  )

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    navigate(-1)
  }, [navigate])

  // بعد الإغلاق يعود التركيز إلى الرابط الذي فتحها
  const wasOpen = useRef(false)
  useEffect(() => {
    if (sec) wasOpen.current = true
    else if (wasOpen.current) {
      wasOpen.current = false
      const el = opener.current
      if (el?.isConnected) el.focus({ preventScroll: true })
    }
  }, [sec])

  return (
    <Open.Provider value={open}>
      {children}
      {sec && !first.current && <Sheet sec={sec} onClose={close} />}
    </Open.Provider>
  )
}

// قفل تمرير الصفحة خلف الورقة: overflow وحدها لا تكفي في Safari على الآيفون، فيُثبَّت body في موضعه
// (position: fixed مع top سالب)، ثم يُعاد موضع التمرير كما كان بعد الإغلاق
function useScrollLock() {
  useLayoutEffect(() => {
    const y = window.scrollY
    const b = document.body.style
    const prev = { position: b.position, top: b.top, insetInline: b.insetInline, width: b.width, overflow: b.overflow }
    b.position = 'fixed'
    b.top = `-${y}px`
    b.insetInline = '0'
    b.width = '100%'
    b.overflow = 'hidden'
    return () => {
      Object.assign(b, prev)
      window.scrollTo({ top: y, behavior: 'instant' })
    }
  }, [])
}

const toBooklet = (t: { href: string }) => `/booklet${t.href}`

function Sheet({ sec, onClose }: { sec: Section; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const uid = useId()
  // إغلاق الإطار عند إزالة الورقة ليس طلب إغلاق جديدًا
  const leaving = useRef(false)
  useScrollLock()

  useEffect(() => {
    const d = ref.current
    leaving.current = false
    if (d && !d.open) d.showModal()
    return () => {
      leaving.current = true
      d?.close()
    }
  }, [])

  return createPortal(
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={`${uid}-t`}
      data-c="sheet"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // أُغلق دون cancel (مثل Esc المتكرر في Chrome): الإغلاق نفسه، مرة واحدة
      onClose={() => !leaving.current && onClose()}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <SheetBody sec={sec} titleId={`${uid}-t`} onClose={onClose} />
    </dialog>,
    document.body,
  )
}

// محتوى الورقة: القسم بمكوّنات الكتيّب نفسها، بلا أي id ثابت إلا معرّف العنوان المولّد (يفحصه check:content)
export function SheetBody({ sec, titleId, onClose }: { sec: Section; titleId: string; onClose: () => void }) {
  return (
    <div className="sheet-body">
      <div className="sheet-head">
        <span className="sheet-grip" aria-hidden="true" />
        <h2 className="sheet-title sec-title" id={titleId}>
          <SectionTitle sec={sec} />
        </h2>
      </div>
      <div className="sheet-content">
        <NoteLinkBase.Provider value={toBooklet}>
          <NoteLinkNewTab.Provider value>
            <Blocks blocks={sec.blocks} />
          </NoteLinkNewTab.Provider>
        </NoteLinkBase.Provider>
      </div>
      <div className="sheet-actions">
        <a className="sheet-booklet" href={`/booklet#${sec.id}`} target="_blank" rel="noopener">
          افتحيه في الكتيّب<span className="sr-only"> ({NEW_TAB})</span>
        </a>
        <button type="button" className="btn sheet-close" onClick={onClose}>
          إغلاق
        </button>
      </div>
    </div>
  )
}

// «ارجعي للقطة»: رابط حقيقي إلى القسم في الكتيّب (للنقر مع Ctrl أو بالزر الأوسط)، والنقر العادي يفتح الورقة
export function BackLink({ href, className = '' }: { href: string; className?: string }) {
  const open = useContext(Open)
  const sec = sectionOfHref(href)
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!sec || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    open(href, e.currentTarget)
  }
  return (
    <a className={`back-link ${className}`} href={sec ? `/booklet#${sec.id}` : href} onClick={onClick} aria-haspopup="dialog" data-c="back-link">
      ارجعي للقطة
    </a>
  )
}
