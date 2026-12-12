import raw from '../data/booklet.json'
import type { Booklet } from './types'

// يكتبه scripts/build-content.ts من content/ قبل التشغيل والبناء
export const booklet = raw as unknown as Booklet
