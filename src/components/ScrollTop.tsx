import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// صفحة جديدة بلا رابط قسم تبدأ من أعلاها (تغيّر الرابط داخل الصفحة نفسها لا يحركها)
export function ScrollTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])
  return null
}
