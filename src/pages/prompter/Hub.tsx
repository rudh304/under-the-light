import { Link } from 'react-router-dom'
import { ResetProgress } from '../../components/ResetProgress'
import { arNum } from '../../components/SceneView'
import { prompter } from '../../prompter/data'
import { forgotten, mistakes } from '../../prompter/store'
import { allDrills } from '../../drills/data'
import { drillsDone } from '../../drills/store'
import { PrompterLayout } from './Layout'

const whoseLines = prompter.whose.reduce((a, g) => a + g.lines.length, 0)

export function PrompterHub() {
  const m = Object.keys(mistakes.use()).length
  const f = forgotten.use().length
  const done = drillsDone.use()
  const dd = allDrills.filter((d) => done[d.id]).length
  const tools = [
    { to: '/prompter/cloze', name: 'أكملي السطر', note: `${arNum(prompter.cloze.length)} سطرًا${f ? ` · ${arNum(f)} منسيّ` : ''}` },
    { to: '/prompter/whose', name: 'لمن هذه الجملة؟', note: `${arNum(prompter.whose.length)} مجموعة · ${arNum(whoseLines)} جملة` },
    { to: '/prompter/rehearsal', name: 'بروفة مفتوحة', note: `${arNum(prompter.questions.length)} سؤالًا من الوحدات الأربع` },
    { to: '/prompter/code', name: 'تدريب الأكواد', note: `${arNum(allDrills.length)} تمرينًا${dd ? ` · أنجزتِ ${arNum(dd)}` : ''}` },
    { to: '/prompter/mistakes', name: 'أخطائي', note: m ? `${arNum(m)} للمراجعة` : 'لا شيء للمراجعة' },
  ]
  return (
    <PrompterLayout title="صندوق الملقّن" hub>
      <ul className="tools">
        {tools.map((t) => (
          <li key={t.to}>
            <Link className="tool" to={t.to}>
              <span className="tool-name">{t.name}</span>
              <span className="tool-note">{t.note}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="hub-reset">
        <ResetProgress />
      </p>
    </PrompterLayout>
  )
}
