// حالة محفوظة في localStorage داخل try/catch؛ إن تعذّر التخزين تبقى في الذاكرة لهذه الجلسة.
// المفاتيح كلها تبدأ بـ PREFIX، و«تصفير التقدم» يمسحها وحدها.
import { useSyncExternalStore } from 'react'

export const PREFIX = 'under-the-light:'

export function persisted<T>(name: string, fallback: T, valid: (x: unknown) => x is T) {
  const key = PREFIX + name
  let value: T | null = null
  const listeners = new Set<() => void>()
  const get = (): T => {
    if (value !== null) return value
    try {
      const raw = globalThis.localStorage?.getItem(key)
      const parsed: unknown = raw ? JSON.parse(raw) : null
      value = valid(parsed) ? parsed : fallback
    } catch {
      value = fallback
    }
    return value
  }
  const set = (update: (v: T) => T) => {
    value = update(get())
    try {
      globalThis.localStorage?.setItem(key, JSON.stringify(value))
    } catch {
      // التخزين غير متاح: تبقى القيمة في الذاكرة
    }
    listeners.forEach((l) => l())
  }
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }
  const use = () => useSyncExternalStore(subscribe, get, () => fallback)
  return { get, set, use }
}

export function resetSite() {
  try {
    const s = globalThis.localStorage
    if (s) {
      const keys: string[] = []
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i)
        if (k?.startsWith(PREFIX)) keys.push(k)
      }
      keys.forEach((k) => s.removeItem(k))
    }
  } catch {
    // التخزين غير متاح: لا شيء محفوظ أصلًا
  }
  // تحميل جديد: كل الحالات في الذاكرة تبدأ من الصفر
  globalThis.location?.assign('/')
}
