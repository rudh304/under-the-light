// ورقتان فوق الصفحة، كل منهما <dialog> على body:
// - «ارجعي للقطة»: نص القسم بدل الانتقال إليه، فلا تضيع البروفة ولا الإجابات. على الجوال من أسفل الشاشة (85dvh)،
//   ومن 768px لوحة جانبية. البنية من ../rasin-night/src/components/SectionSheet.tsx.
// - «تبليغ عن خطأ»: نص جاهز يُنسخ ثم يُفتح حساب X (البنية من ../rasin-night/src/components/Report.tsx).
//   لا خادم ولا جمع بيانات ولا تخزين.
//
// السجل: كل ورقة تضيف خطوة واحدة على الرابط نفسه: { sheet: القسم } ثم { sheet, report: النص }. الإغلاق (زر أو Esc
// أو خارجها) يرجع خطوة واحدة، وزر رجوع الجهاز يزيل العليا وحدها، فتبقى التي تحتها والبروفة كما هي.
// Esc يصل إلى أعلى dialog مفتوح فقط. «للأمام» يعيد الخطوة نفسها بنصها. وبعد تحديث الصفحة يُرجَع بعدد الأوراق
// المفتوحة (لا replace)، فلا تبقى خطوات متطابقة.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { booklet } from '../content/data'
import type { Section } from '../content/types'
import { Blocks, NEW_TAB, NoteLinkBase, NoteLinkNewTab } from './Blocks'
import { reportText, X_URL } from './report'
import { SectionTitle } from './SectionView'

// القسم من رابط «ارجعي للقطة»: /booklet#القسم أو /scene/sNN#القسم
const SECTIONS = new Map<string, Section>(booklet.units.flatMap((u) => u.scenes.flatMap((s) => s.sections.map((sec) => [sec.id, sec] as const))))
export const sectionOfHref = (href: string): Section | undefined => {
  const m = href.match(/#(.+)$/)
  return m ? SECTIONS.get(decodeURIComponent(m[1])) : undefined
}

type SheetState = { sheet?: string; report?: string } | null
type Opener = (value: string, opener: HTMLElement) => void
const Open = createContext<{ section: Opener; report: Opener }>({ section: () => {}, report: () => {} })

// بعد إغلاق ورقة يعود التركيز إلى ما فتحها
function useFocusReturn(open: boolean) {
  const opener = useRef<HTMLElement | null>(null)
  const was = useRef(false)
  useEffect(() => {
    if (open) was.current = true
    else if (was.current) {
      was.current = false
      const el = opener.current
      if (el?.isConnected) el.focus({ preventScroll: true })
    }
  }, [open])
  return opener
}

export function SheetProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as SheetState
  const sec = state?.sheet ? SECTIONS.get(state.sheet) : undefined
  const report = state?.report
  const sheetOpener = useFocusReturn(!!sec)
  const reportOpener = useFocusReturn(!!report)
  // الإغلاق مرة واحدة لكل فتح: يُقفل حتى يتغير موضع السجل
  const closing = useRef(false)
  const first = useRef(true)

  useEffect(() => {
    closing.current = false
  }, [location.key])

  // بعد تحديث الصفحة وورقة مفتوحة أو اثنتان: الخطوات التي قبلها هي الصفحة نفسها بلا أوراق، فنرجع إليها
  useEffect(() => {
    if (!first.current) return
    first.current = false
    const n = (state?.sheet ? 1 : 0) + (state?.report ? 1 : 0)
    if (!n) return
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx >= n) navigate(-n)
    else navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const push = useCallback(
    (next: NonNullable<SheetState>) => navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { state: { ...(state ?? {}), ...next } }),
    [navigate, location.pathname, location.search, location.hash, state],
  )
  const openSection = useCallback<Opener>(
    (href, el) => {
      const target = sectionOfHref(href)
      if (!target || state?.sheet || state?.report) return
      sheetOpener.current = el
      push({ sheet: target.id })
    },
    [state, push, sheetOpener],
  )
  const openReport = useCallback<Opener>(
    (text, el) => {
      if (state?.report) return
      reportOpener.current = el
      push({ report: text })
    },
    [state, push, reportOpener],
  )

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    navigate(-1)
  }, [navigate])

  return (
    <Open.Provider value={{ section: openSection, report: openReport }}>
      {children}
      {sec && !first.current && <Sheet sec={sec} onClose={close} top={!report} />}
      {report && !first.current && <ReportSheet text={report} onClose={close} />}
    </Open.Provider>
  )
}

// قفل تمرير الصفحة خلف الأوراق، بعدّاد: overflow وحدها لا تكفي في Safari على الآيفون، فيُثبَّت body في موضعه
// (position: fixed مع top سالب). القفل الأول وحده يحفظ الموضع، والفك الأخير وحده يعيده، أيًا كان ترتيب الإغلاق
let locks = 0
let lockedY = 0
let saved: Partial<CSSStyleDeclaration> = {}
function useScrollLock() {
  useLayoutEffect(() => {
    const b = document.body.style
    if (locks++ === 0) {
      lockedY = window.scrollY
      saved = { position: b.position, top: b.top, insetInline: b.insetInline, width: b.width, overflow: b.overflow }
      b.position = 'fixed'
      b.top = `-${lockedY}px`
      b.insetInline = '0'
      b.width = '100%'
      b.overflow = 'hidden'
    }
    return () => {
      if (--locks === 0) {
        Object.assign(b, saved)
        window.scrollTo({ top: lockedY, behavior: 'instant' })
      }
    }
  }, [])
}

// إطار الورقة: يُفتح modal، وإغلاقه عند إزالة الورقة ليس طلب إغلاق جديدًا.
// الأحداث داخله لا تصل إلى ما تحته (الصفحة أو الورقة الأخرى)
function useDialog() {
  const ref = useRef<HTMLDialogElement>(null)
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
  return { ref, leaving }
}
const stop = (e: SyntheticEvent) => e.stopPropagation()

const toBooklet = (t: { href: string }) => `/booklet${t.href}`

function Sheet({ sec, onClose, top }: { sec: Section; onClose: () => void; top: boolean }) {
  const { ref, leaving } = useDialog()
  const uid = useId()
  return createPortal(
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={`${uid}-t`}
      data-c="sheet"
      onCancel={(e) => {
        e.preventDefault()
        if (top) onClose()
      }}
      // أُغلق دون cancel (مثل Esc المتكرر في Chrome): الإغلاق نفسه، مرة واحدة
      onClose={() => !leaving.current && onClose()}
      onClick={(e) => {
        e.stopPropagation()
        if (top && e.target === e.currentTarget) onClose()
      }}
      onKeyDown={stop}
      onPointerDown={stop}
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
        <ReportButton text={reportText.sectionById(sec.id)} />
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
  const { section } = useContext(Open)
  const sec = sectionOfHref(href)
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!sec || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    section(href, e.currentTarget)
  }
  return (
    <a className={`back-link ${className}`} href={sec ? `/booklet#${sec.id}` : href} onClick={onClick} aria-haspopup="dialog" data-c="back-link">
      ارجعي للقطة
    </a>
  )
}

// ---------- «تبليغ عن خطأ» ----------
export const REPORT = {
  button: 'تبليغ عن خطأ',
  copyOpen: 'نسخ النص وفتح X',
  copied: 'نُسخ النص، ويُلصق في رسالة خاصة',
  failed: 'تعذّر النسخ. النص محدد، انسخيه يدويًا ثم الصقيه في رسالة خاصة.',
  close: 'إغلاق',
}

export function ReportButton({ text, className = '' }: { text: string; className?: string }) {
  const { report } = useContext(Open)
  return (
    <button type="button" className={`report-btn ${className}`} onClick={(e) => report(text, e.currentTarget)} aria-haspopup="dialog" data-c="report-btn" data-text={text}>
      {REPORT.button}
    </button>
  )
}

function ReportSheet({ text, onClose }: { text: string; onClose: () => void }) {
  const { ref, leaving } = useDialog()
  const uid = useId()
  const area = useRef<HTMLTextAreaElement>(null)
  const [copied, setCopied] = useState<boolean | null>(null)

  const select = () => {
    const a = area.current
    if (!a) return
    a.focus({ preventScroll: true })
    a.setSelectionRange(0, a.value.length)
  }
  // داخل النقرة نفسها، قبل أن تفتح النافذة الجديدة ويذهب التركيز إليها: execCommand أولًا لأنه يكتمل في الحال،
  // وإن أعاد false أو لم يوجد فـwriteText في النقرة نفسها. رسالة النجاح بعد نجاح إحداهما فقط، وإلا يبقى النص محددًا
  const copy = () => {
    select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    if (ok) return setCopied(true)
    const clip = navigator.clipboard
    if (clip?.writeText) {
      clip.writeText(text).then(
        () => setCopied(true),
        () => {
          setCopied(false)
          select()
        },
      )
    } else setCopied(false)
  }

  return createPortal(
    <dialog
      ref={ref}
      className="report-sheet"
      aria-labelledby={`${uid}-t`}
      data-c="report-sheet"
      onCancel={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }}
      onClose={() => !leaving.current && onClose()}
      onClick={(e) => {
        e.stopPropagation()
        if (e.target === e.currentTarget) onClose()
      }}
      onKeyDown={stop}
      onPointerDown={stop}
    >
      <div className="report-card">
        <span className="sheet-grip" aria-hidden="true" />
        <h2 className="report-h" id={`${uid}-t`}>
          {REPORT.button}
        </h2>
        <textarea ref={area} className="report-text" readOnly value={text} rows={3} aria-label={REPORT.button} data-c="report-text" />
        <p className={`report-note ${copied === false ? 'is-err' : ''}`} role="status" data-c="report-note">
          {copied === true ? REPORT.copied : copied === false ? REPORT.failed : ''}
        </p>
        <a className="btn btn-main report-go" href={X_URL} target="_blank" rel="noopener noreferrer" onClick={copy} data-c="report-go">
          {REPORT.copyOpen}
          <span className="sr-only"> ({NEW_TAB})</span>
        </a>
        <button type="button" className="btn report-close" onClick={onClose}>
          {REPORT.close}
        </button>
      </div>
    </dialog>,
    document.body,
  )
}
