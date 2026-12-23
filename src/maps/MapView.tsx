// خريطة SVG بزر «أطفئي الإضاءة / أضيئي»: في الإطفاء تُطمس الكلمات وتبقى الأشكال، والنقر على خانة (أو Enter) يكشفها.
import { useId, useState, type KeyboardEvent } from 'react'
import { FONT, LH, PAD, type Cell, type Layout } from './layout'
import type { MapDef } from './data'
import { reportText } from '../components/report'
import { ReportButton } from '../components/SectionSheet'

function CellView({ c, hidden, onReveal }: { c: Cell; hidden: boolean; onReveal: () => void }) {
  const interactive = hidden
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onReveal()
    }
  }
  // النص في وسط الخانة عموديًا (الخانات في صف واحد تتساوى ارتفاعًا)
  const block = c.lines.length * LH - (LH - FONT)
  const top = c.y + (c.h - block) / 2 + FONT - 2
  const box = c.kind !== 'label'
  return (
    <g
      className={`map-cell is-${c.kind} ${hidden ? 'is-hidden' : ''}`}
      data-c="map-cell"
      data-fixed={c.fixed ? 'true' : undefined}
      {...(interactive ? { role: 'button', tabIndex: 0, 'aria-label': 'اكشفي الخانة', onClick: onReveal, onKeyDown: key } : {})}
    >
      {box && <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={7} />}
      {hidden
        ? c.lines.map((l, i) => {
            const w = Math.min(c.w - PAD * 2, l.t.length * 6.4)
            return <rect key={i} className="map-bar" x={c.x + (c.w - w) / 2} y={top + i * LH - FONT + 3} width={w} height={8} rx={4} />
          })
        : c.lines.map((l, i) => (
            <text
              key={i}
              x={c.x + c.w / 2}
              y={top + i * LH}
              textAnchor="middle"
              direction={l.rtl ? 'rtl' : 'ltr'}
              className={`${l.mono ? 'is-mono' : ''} ${l.strong ? 'is-strong' : ''}`}
            >
              {l.t}
            </text>
          ))}
    </g>
  )
}

export function MapSvg({ layout, title, dark, revealed, onReveal }: { layout: Layout; title: string; dark: boolean; revealed: Set<string>; onReveal: (id: string) => void }) {
  const m = 8
  const arrow = `arrow${useId().replace(/:/g, '')}`
  return (
    <div className={`map-scroll ${layout.w > 400 ? 'is-wide' : ''}`} tabIndex={layout.w > 400 ? 0 : undefined} role={layout.w > 400 ? 'region' : undefined} aria-label={layout.w > 400 ? title : undefined}>
      <svg
        className="map-svg"
        viewBox={`${-m} ${-m} ${layout.w + 2 * m} ${layout.h + 2 * m}`}
        style={{ minWidth: layout.w > 400 ? layout.w + 2 * m : undefined, maxWidth: layout.w > 400 ? undefined : layout.w * 1.6 }}
        role="group"
        aria-label={title}
      >
        <defs>
          <marker id={arrow} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" className="map-arrow" />
          </marker>
        </defs>
        {layout.frames.map((f, i) => (
          <rect key={i} className={`map-frame ${f.dashed ? 'is-dashed' : ''}`} x={f.x} y={f.y} width={f.w} height={f.h} rx={10} />
        ))}
        {layout.edges.map((e, i) => (
          <line key={i} className={`map-edge ${e.dashed ? 'is-dashed' : ''}`} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} markerEnd={e.arrow ? `url(#${arrow})` : undefined} />
        ))}
        {layout.cells.map((c) => (
          <CellView key={c.id} c={c} hidden={dark && !c.fixed && !revealed.has(c.id)} onReveal={() => onReveal(c.id)} />
        ))}
      </svg>
    </div>
  )
}

export function MapView({ map }: { map: MapDef }) {
  const uid = useId()
  const [dark, setDark] = useState(false)
  const [revealed, setRevealed] = useState<Set<string>>(new Set())
  const [hiddenCols, setHiddenCols] = useState<Set<number>>(new Set())
  const layout = map.build(hiddenCols)
  const toggleCol = (i: number) =>
    setHiddenCols((h) => {
      const n = new Set(h)
      if (n.has(i)) n.delete(i)
      else if (n.size < (map.columns?.length ?? 0) - 1) n.add(i)
      return n
    })

  return (
    <figure className={`map ${dark ? 'is-dark' : ''}`} data-c="map" data-map={map.id} aria-labelledby={`${uid}-t`}>
      <figcaption className="map-head">
        <span className="map-title" id={`${uid}-t`}>
          {map.title}
        </span>
        <button
          type="button"
          className="btn map-light"
          aria-pressed={dark}
          onClick={() => {
            setDark(!dark)
            setRevealed(new Set())
          }}
        >
          {dark ? 'أضيئي' : 'أطفئي الإضاءة'}
        </button>
      </figcaption>
      {map.columns && (
        <div className="map-cols" role="group" aria-label="الأعمدة الظاهرة">
          {map.columns.map((c, i) => (
            <button key={i} type="button" className="toggle" aria-pressed={!hiddenCols.has(i)} onClick={() => toggleCol(i)}>
              {c}
            </button>
          ))}
        </div>
      )}
      <MapSvg layout={layout} title={map.title} dark={dark} revealed={revealed} onReveal={(id) => setRevealed((r) => new Set(r).add(id))} />
      <ReportButton text={reportText.place(map.scene, map.title)} />
    </figure>
  )
}
