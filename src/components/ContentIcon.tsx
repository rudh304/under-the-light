// أيقونة محتوى من content/icons.json: Phosphor بنمط duotone ولون النحاس، مخفية عن قارئات الشاشة.
// رسم كل أيقونة يُولَّد وقت البناء من @phosphor-icons/react (src/data/icons.json).
import svgs from '../data/icons.json'

const ICONS = svgs as Record<string, string>

export const ICON_SECTION = 22
export const ICON_ITEM = 18

export function ContentIcon({ name, size }: { name?: string; size: number }) {
  const inner = name ? ICONS[name] : undefined
  if (!inner) return null
  return (
    <svg
      className="ci"
      data-icon={name}
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="#C8A25E"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  )
}
