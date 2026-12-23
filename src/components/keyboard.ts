// الكيبورد على أجهزة اللمس (المرحلة 5): حين يكون حقل كتابة نصي في التركيز (textarea، أو input نصي أو رقمي،
// لا checkbox ولا radio ولا range ولا color) يُضاف kb-open إلى html، فيختفي شريط اللقطات ويصعد الشريط العلوي
// مع التمرير (styles.css)، فلا يغطيان ما يُكتب.
// - عند خروج التركيز يعود الشريط بعد مهلة قصيرة، فالنقرة التي أخرجت التركيز (على زر تحت المحرر) تكتمل على الزر
//   ولا تقع على الشريط العائد.
// - عند ظهور الكيبورد تتحرك الصفحة مرة واحدة فقط، وفقط إن كان مكان الكتابة مغطى، ولا إن مرّرت الطالبة بنفسها.
const TEXT =
  'textarea:not([readonly]), input:not([type]), input[type="text"], input[type="number"], input[type="email"], input[type="search"], input[type="url"], input[type="tel"], input[type="password"]'
const RETURN_MS = 400
// مكان الكتابة: أعلى الحقل حتى هذا الارتفاع (المحرر أطول من الجزء الظاهر فوق الكيبورد)
const CARET_ZONE = 120

const isText = (t: EventTarget | null): t is HTMLElement => t instanceof HTMLElement && t.matches(TEXT)

function revealOnce(el: HTMLElement) {
  const vv = window.visualViewport
  if (!vv) return
  let done = false
  let userMoved = false
  const onUser = () => {
    userMoved = true
  }
  const finish = () => {
    done = true
    vv.removeEventListener('resize', onResize)
    window.removeEventListener('touchmove', onUser)
    el.removeEventListener('blur', finish)
    clearTimeout(timer)
  }
  const onResize = () => {
    if (done) return
    if (!userMoved) {
      const r = el.getBoundingClientRect()
      const top = vv.offsetTop
      const bottom = vv.offsetTop + vv.height
      const need = Math.min(r.bottom, r.top + CARET_ZONE)
      if (r.top < top) window.scrollBy({ top: r.top - top - 16, behavior: 'instant' })
      else if (need > bottom) window.scrollBy({ top: need - bottom + 16, behavior: 'instant' })
    }
    finish()
  }
  // إن لم يظهر الكيبورد (مثل لوحة مفاتيح خارجية في الآيباد) فلا حركة
  const timer = setTimeout(finish, 1200)
  vv.addEventListener('resize', onResize)
  window.addEventListener('touchmove', onUser, { passive: true })
  el.addEventListener('blur', finish)
}

export function installKeyboard() {
  if (typeof window === 'undefined' || typeof matchMedia !== 'function') return
  const coarse = matchMedia('(pointer: coarse)')
  const root = document.documentElement
  let back: ReturnType<typeof setTimeout> | undefined
  document.addEventListener('focusin', (e) => {
    if (!coarse.matches || !isText(e.target)) return
    clearTimeout(back)
    root.classList.add('kb-open')
    revealOnce(e.target)
  })
  document.addEventListener('focusout', (e) => {
    if (!isText(e.target)) return
    clearTimeout(back)
    back = setTimeout(() => {
      if (!isText(document.activeElement)) root.classList.remove('kb-open')
    }, RETURN_MS)
  })
}
