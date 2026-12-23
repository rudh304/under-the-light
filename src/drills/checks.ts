// شروط الخشبة الحية: وصفها بلغة بسيطة، وصفحة الفحص التي تُبنى داخل iframe معزول.
// الإطار sandbox="allow-scripts allow-modals" بلا allow-same-origin، فالنتائج تعود بـ postMessage.
import { guardHtml, guardRuntime, prepend } from './guard'
import type { Check } from './types'

// المحددات والقيم كود بين ` (ltr داخل النص العربي، فلا تنقلب > ولا !)
const k = (s: string | number | boolean) => `\`${s}\``
const q = (s: string | number | boolean) => `«${k(s)}»`

// وصف الشرط من حقوله فقط، بلا معلومة جديدة
export function describe(c: Check): string {
  switch (c.type) {
    case 'exists':
      return `يوجد ${k(c.selector)}`
    case 'count':
      return `عدد ${k(c.selector)} لا يقل عن ${c.min}`
    case 'text':
      return c.selector === 'title' ? `عنوان التبويب ${q(c.equals)}` : `نص ${k(c.selector)} هو ${q(c.equals)}`
    case 'textContains':
      return `نص ${k(c.selector)} فيه ${q(c.value)}`
    case 'attr':
      return `${k(c.selector)}: ${k(`${c.attr}="${c.equals}"`)}`
    case 'hasAttr':
      return `${k(c.selector)} فيه الخاصية ${k(c.attr)}`
    case 'noAttr':
      return `${k(c.selector)} بلا الخاصية ${k(c.attr)}`
    case 'style':
      return `${k(c.selector)}: ${k(`${c.prop} = ${c.equals}`)}`
    case 'jsVar':
      return `المتغير ${k(c.name)} قيمته ${q(c.equals)}`
    case 'bodyTextContains':
      return `الصفحة تعرض ${q(c.value)}`
    case 'bodyTextNotContains':
      return `الصفحة لا تعرض ${q(c.value)}`
    case 'sourceContains':
      return `الكود فيه ${q(c.value)}`
    case 'clickAlert':
      return `النقر على ${k(c.selector)} يُظهر تنبيهًا ${q(c.value)}`
  }
}

// يُحقن في صفحة الفحص قبل كود المستخدم: يعترض النوافذ المنبثقة، ثم يفحص الشروط بعد التحميل.
// text يقارن innerText كما في CLAUDE.md، وtextContains يبحث في textContent: نص <video> البديل لا يُرسم فـinnerText له فارغ
const CHECKER = `(function(){
var NONCE=__NONCE__,CHECKS=__CHECKS__,SRC=__SRC__,alerts=[];
window.alert=function(m){alerts.push(String(m))};
window.confirm=function(){return false};
window.prompt=function(){return null};
function one(s){try{return document.querySelector(s)}catch(e){return null}}
function run(c){var e;switch(c.type){
case'exists':return!!one(c.selector);
case'count':try{return document.querySelectorAll(c.selector).length>=c.min}catch(x){return false}
case'text':if(c.selector==='title')return document.title.trim()===c.equals;e=one(c.selector);return!!e&&e.innerText.trim()===c.equals;
case'textContains':e=one(c.selector);return!!e&&e.textContent.indexOf(c.value)>=0;
case'attr':e=one(c.selector);return!!e&&e.getAttribute(c.attr)===c.equals;
case'hasAttr':e=one(c.selector);return!!e&&e.hasAttribute(c.attr);
case'noAttr':e=one(c.selector);return!!e&&!e.hasAttribute(c.attr);
case'style':e=one(c.selector);return!!e&&getComputedStyle(e).getPropertyValue(c.prop)===c.equals;
case'jsVar':return window[c.name]===c.equals;
case'bodyTextContains':return!!document.body&&document.body.innerText.indexOf(c.value)>=0;
case'bodyTextNotContains':return!document.body||document.body.innerText.indexOf(c.value)<0;
case'sourceContains':return SRC.indexOf(c.value)>=0;
case'clickAlert':e=one(c.selector);if(!e)return false;alerts=[];try{e.click()}catch(x){}return alerts.indexOf(c.value)>=0;
}return false}
addEventListener('load',function(){var r=CHECKS.map(function(c){try{return!!run(c)}catch(x){return false}});parent.postMessage({nonce:NONCE,results:r,loop:!!window.__utgTripped},'*')});
})();`

// JSON آمن داخل <script>: لا «</script>» ولا «<!--» تقطع الوسم
const safe = (x: unknown) =>
  JSON.stringify(x)
    .replace(/</g, String.raw`\u003c`)
    .replace(/\u2028/g, String.raw`\u2028`)
    .replace(/\u2029/g, String.raw`\u2029`)

// صفحة الفحص: حارس الحلقات وسكربت الفحص بعد <!DOCTYPE> مباشرة (لا يكسر وضع المستند)، ثم كود المستخدم محروسًا.
// sourceContains يفحص الكود كما كتبته المستخدمة، لا المحروس
export function checkerDoc(code: string, checks: Check[], nonce: string): string {
  // الاستبدال بدالة: «$» في كود المستخدم لا تُفسَّر نمطًا
  const filled = CHECKER.replace('__NONCE__', () => safe(nonce))
    .replace('__CHECKS__', () => safe(checks))
    .replace('__SRC__', () => safe(code))
  return prepend(guardHtml(code), guardRuntime(nonce) + filled)
}

export const SANDBOX = 'allow-scripts allow-modals'
