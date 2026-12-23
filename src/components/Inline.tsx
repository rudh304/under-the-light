import { Fragment } from 'react'
import { parseInline, type InlineNode } from '../content/inline'

// الكود القصير لا ينكسر بين سطرين (يبقى أقصر من عرض 360px)، والطويل يلتف كالنص
const NOWRAP_MAX = 24

// كلمة عربية داخل كود ltr (مثل `<وسم_البداية اسم_الخاصية="قيم_الخاصية">`): تُعزل وحدها،
// وإلا تتجاور الكلمات العربية في مقطع واحد من اليمين وتنقلب مواضعها مع = و" بينها
const AR_WORD = /([؀-ۿ]+(?:_[؀-ۿ]+)*)/
function codeText(c: string) {
  if (!AR_WORD.test(c)) return c
  return c.split(AR_WORD).map((p, i) =>
    i % 2 ? (
      <bdi key={i} dir="rtl">
        {p}
      </bdi>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    ),
  )
}

function render(nodes: InlineNode[]): JSX.Element[] {
  return nodes.map((n, i) => {
    if (typeof n === 'string') return <Fragment key={i}>{n}</Fragment>
    if ('c' in n)
      return (
        <code key={i} className={AR_WORD.test(n.c) ? 'ic ic-ar' : n.c.length <= NOWRAP_MAX ? 'ic ic-nb' : 'ic'} dir="ltr">
          {codeText(n.c)}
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
