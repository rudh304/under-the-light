// تذييل الموقع (DESIGN.md «التذييل»، بنمط bi-order): هادئ في آخر كل صفحة، بلا صندوق.
import raw from '../data/footer.json'
import type { Footer } from '../content/footer'
import { usePageName } from './PageMeta'
import { reportText } from './report'
import { ReportButton } from './SectionSheet'

const f = raw as Footer

function Cap() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="sf-icon">
      <path d="M12 4 2 9l10 5 10-5-10-5Z" />
      <path d="M6 11.2V16c0 1.3 2.7 3 6 3s6-1.7 6-3v-4.8" />
      <path d="M22 9v5" />
    </svg>
  )
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" className="sf-icon">
      <path d="M4.5 4h4.2l10.8 16h-4.2Z" />
      <path d="M19.5 4 13.4 11M10.6 13 4.5 20" />
    </svg>
  )
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="sf-icon">
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M8 10.5V17M8 7.2v.1M11.5 17v-6.5M11.5 13.2c0-1.6 1.2-2.7 2.6-2.7s2.4 1 2.4 2.7V17" />
    </svg>
  )
}

export function SiteFooter() {
  const page = usePageName()
  return (
    <footer className="site-foot">
      <p className="sf-verse">
        <span>{f.verse[0]}</span>
        <span>{f.verse[1]}</span>
      </p>
      <p className="sf-poet">— {f.poet}</p>
      <p className="sf-dua">{f.dua}</p>
      <p className="sf-sign">
        <Cap /> {f.name}
      </p>
      <p className="sf-links">
        <a href={f.x} target="_blank" rel="noopener noreferrer" aria-label={`حساب ${f.name} في X (نافذة جديدة)`}>
          <XIcon />
        </a>
        <a href={f.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`حساب ${f.name} في LinkedIn (نافذة جديدة)`}>
          <LinkedInIcon />
        </a>
      </p>
      <ReportButton text={reportText.page(page)} className="sf-report" />
    </footer>
  )
}
