// شروط الخشبة الحية: وصفها بلغة بسيطة، وصفحة الفحص التي تُبنى داخل iframe معزول.
// الإطار sandbox="allow-scripts allow-modals" بلا allow-same-origin، فالنتائج تعود بـ postMessage.
import type { Check } from './types'

const q = (s: string | number | boolean) => `«${s}»`

// وصف الشرط من حقوله فقط، بلا معلومة جديدة
export function describe(c: Check): string {
  switch (c.type) {
    case 'exists':
      return `يوجد ${c.selector}`
    case 'count':
      return `عدد ${c.selector} لا يقل عن ${c.min}`
    case 'text':
      return c.selector === 'title' ? `عنوان التبويب ${q(c.equals)}` : `نص ${c.selector} هو ${q(c.equals)}`
    case 'textContains':
      return `نص ${c.selector} فيه ${q(c.value)}`
    case 'attr':
      return `${c.selector}: ${c.attr}=${q(c.equals)}`
    case 'hasAttr':
      return `${c.selector} فيه الخاصية ${c.attr}`
    case 'noAttr':
      return `${c.selector} بلا الخاصية ${c.attr}`
    case 'style':
      return `${c.selector}: ${c.prop} = ${c.equals}`
    case 'jsVar':
      return `المتغير ${c.name} قيمته ${q(c.equals)}`
    case 'bodyTextContains':
      return `الصفحة تعرض ${q(c.value)}`
    case 'bodyTextNotContains':
      return `الصفحة لا تعرض ${q(c.value)}`
    case 'sourceContains':
      return `الكود فيه ${q(c.value)}`
    case 'clickAlert':
      return `النقر على ${c.selector} يُظهر تنبيهًا ${q(c.value)}`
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
addEventListener('load',function(){var r=CHECKS.map(function(c){try{return!!run(c)}catch(x){return false}});parent.postMessage({nonce:NONCE,results:r},'*')});
})();`

// JSON آمن داخل <script>: لا «</script>» ولا «<!--» تقطع الوسم
const safe = (x: unknown) =>
  JSON.stringify(x)
    .replace(/</g, String.raw`\u003c`)
    .replace(/\u2028/g, String.raw`\u2028`)
    .replace(/\u2029/g, String.raw`\u2029`)

// صفحة الفحص: سكربت الفحص بعد <!DOCTYPE> مباشرة (لا يكسر وضع المستند)، ثم كود المستخدم كما هو
export function checkerDoc(code: string, checks: Check[], nonce: string): string {
  // الاستبدال بدالة: «$» في كود المستخدم لا تُفسَّر نمطًا
  const filled = CHECKER.replace('__NONCE__', () => safe(nonce))
    .replace('__CHECKS__', () => safe(checks))
    .replace('__SRC__', () => safe(code))
  const script = `<script>${filled}</script>`
  const m = code.match(/^\s*<!DOCTYPE[^>]*>/i)
  return m ? m[0] + script + code.slice(m[0].length) : script + code
}

export const SANDBOX = 'allow-scripts allow-modals'
