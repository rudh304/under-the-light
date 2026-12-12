import { prompter } from '../../prompter/data'

// اختيار الوحدات: أزرار تبديل، ولا يُسمح بإلغاء آخر وحدة
export function UnitPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const toggle = (n: number) => {
    const on = value.includes(n)
    if (on && value.length === 1) return
    onChange(on ? value.filter((x) => x !== n) : [...value, n].sort())
  }
  return (
    <fieldset className="picker">
      <legend>الوحدات</legend>
      <div className="picker-row">
        {prompter.units.map((u) => (
          <button key={u.n} type="button" className="toggle" aria-pressed={value.includes(u.n)} onClick={() => toggle(u.n)}>
            {u.title}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export const ALL_UNITS = prompter.units.map((u) => u.n)
