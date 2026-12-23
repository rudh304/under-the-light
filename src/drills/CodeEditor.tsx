// محرر بسيط: textarea بخط Mono وترقيم أسطر، وTab يضيف مسافتين.
// Esc ثم Tab يخرج من المحرر، فلا تُحبس لوحة المفاتيح داخله.
import { useId, useRef, useState } from 'react'

export function CodeEditor({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const ta = useRef<HTMLTextAreaElement>(null)
  const gutter = useRef<HTMLDivElement>(null)
  const [escaped, setEscaped] = useState(false)
  // معرّف فريد لكل محرر: في الصفحة الواحدة أكثر من تمرين خشبة حية
  const keysId = `${useId()}-keys`
  const lines = value.split('\n').length

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      setEscaped(true)
      return
    }
    if (e.key === 'Tab' && !e.shiftKey && !escaped) {
      e.preventDefault()
      const el = e.currentTarget
      const { selectionStart: s, selectionEnd: en } = el
      // insertText يحفظ سجل التراجع؛ وإن لم يُدعم نعدّل القيمة مباشرة
      if (!document.execCommand?.('insertText', false, '  ')) {
        onChange(value.slice(0, s) + '  ' + value.slice(en))
        requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2))
      }
      return
    }
    if (escaped) setEscaped(false)
  }

  return (
    <div className="editor" dir="ltr">
      <div className="editor-gutter" ref={gutter} aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <span key={i}>{i + 1}</span>
        ))}
      </div>
      <textarea
        ref={ta}
        className="editor-area"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => setEscaped(false)}
        onScroll={(e) => {
          if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop
        }}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        wrap="off"
        aria-label={label}
        aria-describedby={keysId}
        data-c="editor"
      />
      <span id={keysId} className="sr-only">
        Tab يضيف مسافتين. للخروج من المحرر اضغطي Esc ثم Tab.
      </span>
    </div>
  )
}
