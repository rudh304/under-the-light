// قسم واحد بعنوانه وكل كتله: في الكتيّب بمعرّفاته الثابتة (روابط #القسم والفهرس)،
// وفي ورقة «ارجعي للقطة» بلا أي id ثابت، فلا يتكرر معرّف بين الورقة والصفحة تحتها.
import { useId, type ReactNode } from 'react'
import type { Section } from '../content/types'
import { Blocks } from './Blocks'
import { ContentIcon, ICON_SECTION } from './ContentIcon'
import { Inline } from './Inline'

export function SectionTitle({ sec }: { sec: Section }) {
  return (
    <>
      <ContentIcon name={sec.icon} size={ICON_SECTION} />
      <span className="sec-num" dir="ltr">
        {sec.num}
      </span>
      <span>
        <Inline text={sec.title} />
      </span>
    </>
  )
}

export function SectionView({ sec, withIds = true, Heading = 'h4', report }: { sec: Section; withIds?: boolean; Heading?: 'h2' | 'h4'; report?: ReactNode }) {
  const uid = useId()
  const titleId = withIds ? `${sec.id}-t` : `${uid}-t`
  return (
    <section className="sec" id={withIds ? sec.id : undefined} data-toc={withIds ? sec.id : undefined} aria-labelledby={titleId}>
      <Heading className="sec-title" id={titleId} data-c="sec">
        <SectionTitle sec={sec} />
      </Heading>
      <Blocks blocks={sec.blocks} />
      {report}
    </section>
  )
}
