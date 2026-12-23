// حارس الحلقات في «الخشبة الحية»: يضيف __utg() إلى شرط كل for وwhile (ومنها while الخاصة بـ do) في كود الطالبة،
// فتتوقف الحلقة التي لا تنتهي بعد LOOP_LIMIT لفة بدل أن يتعلق الإطار. الإضافة على الشرط وحده، والجسم كما هو.
// for...in وfor...of وما فيه خطأ صياغة (مثل الفواصل بدل الفاصلة المنقوطة) يبقى كما كتبته الطالبة.

export const LOOP_LIMIT = 10000
export const LOOP_MSG = 'الحلقة لا تتوقف. راجعي الشرط والزيادة.'
const G = '__utg()'

const isId = (c: string | undefined) => !!c && /[\w$]/.test(c)
// بعد هذه الكلمات تبدأ / تعبيرًا نمطيًا لا قسمة
const BEFORE_REGEX = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else'])

// نهاية نص أو تعليق أو تعبير نمطي يبدأ عند i، أو -1 إن لم يبدأ شيء منها
function skip(src: string, i: number, regexOk: boolean): number {
  const c = src[i]
  if (c === '/' && src[i + 1] === '/') {
    const e = src.indexOf('\n', i)
    return e < 0 ? src.length : e
  }
  if (c === '/' && src[i + 1] === '*') {
    const e = src.indexOf('*/', i + 2)
    return e < 0 ? src.length : e + 2
  }
  if (c === '"' || c === "'" || c === '`') {
    for (let j = i + 1; j < src.length; j++) {
      if (src[j] === '\\') j++
      else if (src[j] === c) return j + 1
      else if (c !== '`' && src[j] === '\n') return j
    }
    return src.length
  }
  if (c === '/' && regexOk) {
    let cls = false
    for (let j = i + 1; j < src.length; j++) {
      const d = src[j]
      if (d === '\\') j++
      else if (d === '\n') return j
      else if (d === '[') cls = true
      else if (d === ']') cls = false
      else if (d === '/' && !cls) {
        while (isId(src[j + 1])) j++
        return j + 1
      }
    }
    return src.length
  }
  return -1
}

// يمرّ على الكود رمزًا رمزًا، ويستدعي onWord لكل كلمة خارج النصوص والتعليقات
function scan(src: string, from: number, to: number, onWord: (w: string, start: number, end: number, afterDot: boolean) => number | void, onPunct?: (c: string, i: number) => boolean | void) {
  let prev = '' // آخر رمز له معنى: كلمة أو علامة
  for (let i = from; i < to; ) {
    const c = src[i]
    if (/\s/.test(c)) {
      i++
      continue
    }
    const regexOk = prev === '' || (!isId(prev[prev.length - 1]) && prev !== ')' && prev !== ']') || BEFORE_REGEX.has(prev)
    const e = skip(src, i, regexOk)
    if (e >= 0) {
      if (src[i] === '/' && src[i + 1] !== '/' && src[i + 1] !== '*') prev = 'x' // التعبير النمطي قيمة
      else if (src[i] !== '/') prev = 'x' // والنص قيمة
      i = e
      continue
    }
    if (isId(c)) {
      let j = i
      while (isId(src[j])) j++
      const w = src.slice(i, j)
      const next = onWord(w, i, j, prev === '.')
      prev = w
      i = typeof next === 'number' ? next : j
      continue
    }
    if (onPunct?.(c, i)) return
    prev = c
    i++
  }
}

// القوس المقابل لـ ( عند open، ومواضع ; في مستواه الأول. أو null إن لم يُغلق
function parens(src: string, open: number): { close: number; semis: number[] } | null {
  let depth = 0
  const semis: number[] = []
  let close = -1
  scan(
    src,
    open,
    src.length,
    () => {},
    (c, i) => {
      if (c === '(' || c === '[' || c === '{') depth++
      else if (c === ')' || c === ']' || c === '}') {
        if (--depth === 0) {
          close = i
          return true
        }
      } else if (c === ';' && depth === 1) semis.push(i)
    },
  )
  return close < 0 ? null : { close, semis }
}

// الإضافات مواضع إدراج فقط، فلا يتغير حرف من الكود الأصلي
export function guardJs(src: string): string {
  const ins: [number, string][] = []
  scan(src, 0, src.length, (w, _s, end, afterDot) => {
    if (afterDot || (w !== 'for' && w !== 'while')) return
    let j = end
    for (;;) {
      while (/\s/.test(src[j] ?? '')) j++
      const e = src[j] === '/' && (src[j + 1] === '/' || src[j + 1] === '*') ? skip(src, j, false) : -1
      if (e < 0) break
      j = e
    }
    if (src[j] !== '(') return
    const p = parens(src, j)
    if (!p) return
    if (w === 'while') {
      if (!src.slice(j + 1, p.close).trim()) return
      ins.push([j + 1, `${G} && (`], [p.close, ')'])
    } else {
      // for (أ; ب; ج) فقط. for...in وfor...of وما فيه خطأ صياغة كما هو
      if (p.semis.length !== 2) return
      const [a, b] = p.semis
      if (src.slice(a + 1, b).trim()) ins.push([a + 1, `${G} && (`], [b, ')'])
      else ins.push([a + 1, G])
    }
    // يكمل بعد ( فتُحرس الحلقات المتداخلة أيضًا
    return j + 1
  })
  let out = src
  for (const [at, s] of ins.sort((x, y) => y[0] - x[0])) out = out.slice(0, at) + s + out.slice(at)
  return out
}

// عناصر محتواها نص خام: لا يُبحث فيها عن وسوم
const RAW = new Set(['script', 'style', 'textarea', 'title'])
const JS_TYPE = /^(text\/javascript|application\/javascript|module|text\/ecmascript)$/i

// يحرس كود <script> وقيم خصائص الأحداث on* في صفحة HTML كاملة
export function guardHtml(html: string): string {
  let out = ''
  let i = 0
  const lower = html.toLowerCase()
  while (i < html.length) {
    const lt = html.indexOf('<', i)
    if (lt < 0) {
      out += html.slice(i)
      break
    }
    out += html.slice(i, lt)
    if (html.startsWith('<!--', lt)) {
      const e = html.indexOf('-->', lt + 4)
      const end = e < 0 ? html.length : e + 3
      out += html.slice(lt, end)
      i = end
      continue
    }
    const m = /^<([a-zA-Z][\w:-]*)/.exec(html.slice(lt, lt + 64))
    if (!m) {
      out += '<'
      i = lt + 1
      continue
    }
    let tag = m[0]
    let j = lt + m[0].length
    while (j < html.length && html[j] !== '>') {
      const a = /^\s*([^\s"'>/=]+)(\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/.exec(html.slice(j, j + 4096))
      if (!a || !a[0]) {
        tag += html[j++]
        continue
      }
      let piece = a[0]
      if (/^on/i.test(a[1]) && a[3]) {
        const v = a[3]
        const q = v[0] === '"' || v[0] === "'" ? v[0] : ''
        const body = q ? v.slice(1, -1) : v
        piece = piece.slice(0, piece.length - v.length) + q + guardJs(body) + q
      }
      tag += piece
      j += a[0].length
    }
    if (j < html.length) tag += '>'
    out += tag
    i = j + 1
    const name = m[1].toLowerCase()
    if (RAW.has(name)) {
      const close = lower.indexOf(`</${name}`, i)
      const end = close < 0 ? html.length : close
      const inner = html.slice(i, end)
      const type = /\stype\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1]
      const js = name === 'script' && !/\ssrc\s*=/i.test(tag) && (!type || JS_TYPE.test(type))
      out += js ? guardJs(inner) : inner
      i = end
    }
  }
  return out
}

// يُحقن قبل كود الطالبة. العدّ يبدأ من الصفر مع كل مهمة جديدة (تحميل، نقرة، مؤقت)،
// وإذا توقف الحارس يبقى مغلقًا في هذه الصفحة: أي حلقة بعده تتوقف فورًا، حتى يُعدَّل الكود فتُبنى الصفحة من جديد.
export const guardRuntime = (nonce: string) => `(function(){
var n=0,armed=false,NONCE=${JSON.stringify(nonce).replace(/</g, '\\u003c')};
function stop(){window.__utgTripped=true;try{parent.postMessage({nonce:NONCE,loop:true},'*')}catch(e){}throw new Error('loop guard')}
window.__utg=function(){if(window.__utgTripped)stop();if(!armed){armed=true;setTimeout(function(){armed=false;n=0},0)}if(++n>${LOOP_LIMIT})stop();return true};
})();`

// سكربت بعد <!DOCTYPE> مباشرة (لا يكسر وضع المستند)، ثم الكود
export function prepend(code: string, script: string): string {
  const tag = `<script>${script}</script>`
  const m = code.match(/^\s*<!DOCTYPE[^>]*>/i)
  return m ? m[0] + tag + code.slice(m[0].length) : tag + code
}

// صفحة إطار «العرض»: الكود محروسًا، ويعمل كما يعمل في المتصفح
export const viewDoc = (code: string, nonce: string) => prepend(guardHtml(code), guardRuntime(nonce))
