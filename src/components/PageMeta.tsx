// عنوان التبويب لكل صفحة «{اسم الصفحة} · تحت الضوء» (والبهو بعنوانه في index.html)،
// ورابط canonical واحد في head يتبع مسار الصفحة على الدومين، بلا ?scene= ولا #.
// لا canonical ثابت في index.html: كل المسارات تُقدَّم من الملف نفسه.
import { useEffect, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'

export const SITE = 'https://under-the-light.raghdalmrshdi.com'
const HOME_TITLE = typeof document === 'undefined' ? '' : document.title

// اسم الصفحة الحالية لزر «تبليغ عن خطأ» في التذييل (والبهو «البهو»)
let pageName = 'البهو'
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
export const usePageName = () => useSyncExternalStore(subscribe, () => pageName, () => pageName)

export function usePageTitle(name?: string) {
  useEffect(() => {
    document.title = name ? `${name} · تحت الضوء` : HOME_TITLE
    pageName = name ?? 'البهو'
    listeners.forEach((l) => l())
  }, [name])
}

export function Canonical() {
  const { pathname } = useLocation()
  useEffect(() => {
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'canonical'
      document.head.append(link)
    }
    link.href = SITE + pathname
  }, [pathname])
  return null
}
