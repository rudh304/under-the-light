// ما يُنجز من تمارين الأكواد: خطأ حُلّ، أو ترتيب صحيح، أو خشبة حية تحققت شروطها كلها
import { persisted } from '../storage'

type Done = Record<string, true>
const isDone = (x: unknown): x is Done => !!x && typeof x === 'object' && !Array.isArray(x) && Object.values(x).every((v) => v === true)
export const drillsDone = persisted<Done>('drills', {}, isDone)

export const markDone = (id: string) => drillsDone.set((d) => (d[id] ? d : { ...d, [id]: true }))
