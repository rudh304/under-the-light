import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// صفحة جديدة بلا رابط قسم تبدأ من أعلاها
export function ScrollTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])
  return null
}
