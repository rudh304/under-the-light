// رسم كتل المحتوى. سمات data-c يعدّها check:content لتطابق ما في الملفات.
import { createContext, useContext } from 'react'
import type { Block, CodeBlock as Code, LinkTarget, ListBlock, ListItem, NoteBlock, TableBlock } from '../content/types'
import { isWholeDesc, parseInline } from '../content/inline'
import { ContentIcon, ICON_ITEM } from './ContentIcon'
import { Inline } from './Inline'

// رابط [رابط] إلى قسم آخر: داخل الكتيّب «#قسم»، وفي المشهد إلى الكتيّب نفسه (مفتوح دائمًا)
export const NoteLinkBase = createContext<(t: LinkTarget) => string>((t) => t.href)
// في ورقة «ارجعي للقطة» يفتح [رابط] الكتيّب في نافذة جديدة، فلا تنتهي البروفة تحت الورقة
export const NoteLinkNewTab = createContext(false)
export const NEW_TAB = 'تُفتح في نافذة جديدة'

const LANG: Record<string, string> = { html: 'HTML', css: 'CSS', javascript: 'JavaScript' }

export function CodeBlock({ b }: { b: Code }) {
  const lines = b.code.split('\n')
  return (
    <figure className="code" data-c="code" dir="ltr">
      {LANG[b.lang] && <figcaption className="code-lang">{LANG[b.lang]}</figcaption>}
      <div className="code-scroll" tabIndex={0} role="region" aria-label={`كود ${LANG[b.lang] ?? ''}`.trim()}>
        <pre>
          <code>
            {lines.map((l, i) => (
              <span key={i} className="ln" data-line="">
                {l}
                {'\n'}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </figure>
  )
}

export function Table({ b }: { b: TableBlock }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="جدول">
      <table data-c="table">
        <thead>
          <tr>
            {b.head.map((h, i) => (
              <th key={i} scope="col">
                <Inline text={h} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {b.rows.map((r, ri) => (
            <tr key={ri} data-row={`${b.id}-${ri}`}>
              {r.map((c, ci) => (
                <td key={ci}>
                  {ci === 0 && <ContentIcon name={b.rowIcons?.[ri]} size={ICON_ITEM} />}
                  <Inline text={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// بند واحد بما تحته؛ className إضافي يستخدمه المشهد لحالة اللقطة
export function ListItemView({ it, className = '', ...rest }: { it: ListItem; className?: string } & React.LiHTMLAttributes<HTMLLIElement>) {
  const desc = isWholeDesc(parseInline(it.text)) ? 'is-desc' : ''
  return (
    <li value={it.n} data-c="item" className={`${desc} ${className}`.trim() || undefined} {...rest}>
      <ContentIcon name={it.icon} size={ICON_ITEM} />
      <Inline text={it.text} />
      {it.children.length > 0 && <Blocks blocks={it.children} />}
    </li>
  )
}

function List({ b }: { b: ListBlock }) {
  const items = b.items.map((it, i) => <ListItemView key={i} it={it} />)
  return b.ordered ? <ol className="list">{items}</ol> : <ul className="list">{items}</ul>
}

function Note({ b }: { b: NoteBlock }) {
  const linkFor = useContext(NoteLinkBase)
  const newTab = useContext(NoteLinkNewTab)
  if (b.kind === 'trap')
    return (
      <p className="note note-trap" data-c="note-trap">
        <span className="note-mark" aria-hidden="true">
          ⚠
        </span>
        <strong className="note-label">لا تخلطي</strong> <Inline text={b.text} />
      </p>
    )
  if (b.kind === 'study')
    return (
      <aside className="note note-study" data-c="note-study">
        <span className="note-label">ملاحظة على السلايد</span>
        <span>
          <Inline text={b.text} />
        </span>
      </aside>
    )
  return (
    <p className="note note-link" data-c="note-link">
      <span className="note-mark" aria-hidden="true">
        ↩
      </span>
      <Inline text={b.text} />
      {b.targets?.map((t) => (
        <a key={t.href} className="note-target" href={linkFor(t)} {...(newTab ? { target: '_blank', rel: 'noopener' } : {})}>
          <Inline text={t.label} />
          {newTab && <span className="sr-only"> ({NEW_TAB})</span>}
        </a>
      ))}
    </p>
  )
}

// كتلة واحدة (غير القائمة يعرضها المشهد لقطةً واحدة)
export function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case 'p': {
      const desc = isWholeDesc(parseInline(b.text))
      return (
        <p className={desc ? 'para is-desc' : 'para'}>
          <ContentIcon name={b.icon} size={ICON_ITEM} />
          <Inline text={b.text} />
        </p>
      )
    }
    case 'list':
      return <List b={b} />
    case 'table':
      return <Table b={b} />
    case 'code':
      return <CodeBlock b={b} />
    case 'note':
      return <Note b={b} />
  }
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => (
        <BlockView key={i} b={b} />
      ))}
    </>
  )
}
