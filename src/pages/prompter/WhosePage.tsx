import { useState } from 'react'
import { arNum } from '../../components/SceneView'
import { T } from '../../prompter/Cue'
import { prompter } from '../../prompter/data'
import { shuffle } from '../../prompter/engine'
import { Runner, type Item } from '../../prompter/Runner'
import { PrompterLayout } from './Layout'

const itemsOf = (groupId: string | 'all'): Item[] =>
  shuffle(prompter.whose.filter((g) => groupId === 'all' || g.id === groupId).flatMap((group) => group.lines.map((line) => ({ kind: 'w' as const, line, group }))))

export function WhosePage() {
  const [run, setRun] = useState<{ group: string; items: Item[]; key: number } | null>(null)
  const start = (group: string) => setRun({ group, items: itemsOf(group), key: Date.now() })

  return (
    <PrompterLayout title="لمن هذه الجملة؟">
      {run ? (
        <>
          <button type="button" className="btn btn-quiet" onClick={() => setRun(null)}>
            مجموعة أخرى
          </button>
          <Runner key={run.key} items={run.items} onRestart={() => start(run.group)} restartLabel="من جديد" />
        </>
      ) : (
        <ul className="groups">
          {prompter.whose.map((g) => (
            <li key={g.id}>
              <button type="button" className="group-btn" onClick={() => start(g.id)}>
                <T text={g.a} /> <span className="vs">أم</span> <T text={g.b} />
                <span className="group-n">{arNum(g.lines.length)}</span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" className="group-btn group-all" onClick={() => start('all')}>
              كل المجموعات مخلوطة
              <span className="group-n">{arNum(prompter.whose.reduce((a, g) => a + g.lines.length, 0))}</span>
            </button>
          </li>
        </ul>
      )}
    </PrompterLayout>
  )
}
