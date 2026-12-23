import { Fragment } from 'react'
import { parseInline, type InlineNode } from '../content/inline'

// الكود القصير لا ينكسر بين سطرين (يبقى أقصر من عرض 360px)، والطويل يلتف كالنص
const NOWRAP_MAX = 24

function render(nodes: InlineNode[]): JSX.Element[] {
  return nodes.map((n, i) => {
    if (typeof n === 'string') return <Fragment key={i}>{n}</Fragment>
    if ('c' in n)
      return (
        <code key={i} className={n.c.length <= NOWRAP_MAX ? 'ic ic-nb' : 'ic'} dir="ltr">
          {n.c}
        </code>
      )
    if ('b' in n)
      return (
        <strong key={i} className="term">
          {render(n.b)}
        </strong>
      )
    return (
      <span key={i} className="desc" data-c="desc">
        {render(n.d)}
      </span>
    )
  })
}

export function Inline({ text }: { text: string }) {
  return <>{render(parseInline(text))}</>
}
