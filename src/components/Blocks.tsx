// رسم كتل المحتوى. سمات data-c يعدّها check:content لتطابق ما في الملفات.
import type { Block, CodeBlock as Code, ListBlock, NoteBlock, TableBlock } from '../content/types'
import { isWholeDesc, parseInline } from '../content/inline'
import { Inline } from './Inline'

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

function List({ b }: { b: ListBlock }) {
  const items = b.items.map((it, i) => (
    <li key={i} value={it.n} data-c="item" className={isWholeDesc(parseInline(it.text)) ? 'is-desc' : undefined}>
      <Inline text={it.text} />
      {it.children.length > 0 && <Blocks blocks={it.children} />}
    </li>
  ))
  return b.ordered ? <ol className="list">{items}</ol> : <ul className="list">{items}</ul>
}

function Note({ b }: { b: NoteBlock }) {
  if (b.kind === 'trap')
    return (
      <p className="note note-trap" data-c="note-trap">
        <span className="note-mark" aria-hidden="true">
          ⚠
        </span>
        <strong className="note-label">لا تخلطين</strong> <Inline text={b.text} />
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
        <a key={t.href} className="note-target" href={t.href}>
          <Inline text={t.label} />
        </a>
      ))}
    </p>
  )
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'p': {
            const desc = isWholeDesc(parseInline(b.text))
            return (
              <p key={i} className={desc ? 'para is-desc' : 'para'}>
                <Inline text={b.text} />
              </p>
            )
          }
          case 'list':
            return <List key={i} b={b} />
          case 'table':
            return <Table key={i} b={b} />
          case 'code':
            return <CodeBlock key={i} b={b} />
          case 'note':
            return <Note key={i} b={b} />
        }
      })}
    </>
  )
}
