// الستارة: لوحان مخمليان ينفتحان في 0.9 ثانية (مع تقليل الحركة: تلاشٍ فقط)،
// ثم تبقى حافتاهما على الجانبين إطارًا ضيقًا.
import { useEffect, useRef, type ReactNode } from 'react'

export const OPEN_MS = 900
export const FADE_MS = 300 // مع تقليل الحركة: تلاشٍ فقط

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function Curtain({ state, children }: { state: 'closed' | 'opening' | 'open'; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  // مع الستارة المغلقة يبقى التركيز داخلها على زر رفعها
  useEffect(() => {
    if (state === 'closed') ref.current?.querySelector<HTMLElement>('button')?.focus()
  }, [state])
  return (
    <div className={`curtain is-${state}`} ref={ref}>
      <div className="curtain-panel curtain-start" aria-hidden="true" />
      <div className="curtain-panel curtain-end" aria-hidden="true" />
      {state !== 'open' && <div className="curtain-content">{children}</div>}
    </div>
  )
}
