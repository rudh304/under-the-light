// تمارين مشهد واحد بأنواعها الثلاثة. يُستخدم في صندوق الملقّن، وبعد آخر لقطة في المشهد.
import { plainText } from '../content/inline'
import { record } from '../prompter/store'
import { BugDrill } from './BugDrill'
import { drills } from './data'
import { LiveStage } from './LiveStage'
import { ParsonsDrill } from './ParsonsDrill'
import { drillsDone } from './store'
import type { Drill } from './types'

export const KIND_NAMES = { bug: 'خطأ في البروفة', parsons: 'ترتيب المشهد', live: 'الخشبة الحية' } as const

function Card({ d, done, children }: { d: Drill; done: boolean; children: React.ReactNode }) {
  return (
    <article className={`drill ${done ? 'is-done' : ''}`} id={`drill-${d.id}`} aria-label={plainText(d.task)}>
      {done && (
        <span className="drill-done" aria-label="أُنجز">
          ✓
        </span>
      )}
      {children}
    </article>
  )
}

export function SceneDrills({ scene }: { scene: string }) {
  const done = drillsDone.use()
  const groups = [
    { kind: 'bug' as const, items: drills.bugs.filter((d) => d.scene === scene) },
    { kind: 'parsons' as const, items: drills.parsons.filter((d) => d.scene === scene) },
    { kind: 'live' as const, items: drills.live.filter((d) => d.scene === scene) },
  ].filter((g) => g.items.length)

  return (
    <div className="scene-drills" data-scene={scene}>
      {groups.map((g) => (
        <section key={g.kind} className="drill-group" aria-labelledby={`dg-${scene}-${g.kind}`}>
          <h3 className="drill-group-t" id={`dg-${scene}-${g.kind}`}>
            {KIND_NAMES[g.kind]}
          </h3>
          {g.items.map((d) => (
            <Card key={d.id} d={d} done={!!done[d.id]}>
              {d.kind === 'bug' && <BugDrill d={d} onDone={(clean) => record(d.id, clean)} />}
              {d.kind === 'parsons' && <ParsonsDrill d={d} />}
              {d.kind === 'live' && <LiveStage d={d} />}
            </Card>
          ))}
        </section>
      ))}
    </div>
  )
}
