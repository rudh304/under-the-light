// صورة المشاركة (1200×630) وأيقونات الموقع، بألوان تحت الضوء (مثل bi-order).
// الاستعمال: npm run og  (يكتب في public/). يحتاج Chrome أو Edge (أو مساره في BROWSER).
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'
import { root } from './build-content'

const CANDIDATES = [
  process.env.BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter((p): p is string => !!p)

// نصا البطاقة من STORY.md (لافتة البهو وما تحتها)
const story = readFileSync(join(root, 'STORY.md'), 'utf8').replace(/\r/g, '')
const title = story.match(/اللافتة: \*\*([^*]+)\*\*/)?.[1]
const sub = story.match(/تحتها: \*([^*]+)\*/)?.[1]
if (!title || !sub) throw new Error('STORY.md: لا توجد اللافتة أو ما تحتها')

const fonts = 'https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@700&family=IBM+Plex+Sans+Arabic:wght@400&display=swap'
const velvet = 'repeating-linear-gradient(90deg,#7A1A2E 0,#6c1729 11px,#5E1323 21px,#6c1729 31px,#7A1A2E 42px)'
const og = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link rel="stylesheet" href="${fonts}">
<style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#110C0F}
.edge{position:absolute;top:0;bottom:0;width:120px;background:linear-gradient(180deg,rgba(0,0,0,.35),transparent 20%,transparent 80%,rgba(0,0,0,.5)),${velvet};box-shadow:inset 0 0 40px rgba(0,0,0,.55)}
.l{left:0}.r{right:0}
.beam{position:absolute;left:50%;top:-20px;width:520px;height:560px;transform:translateX(-50%);clip-path:polygon(43% 0,57% 0,100% 100%,0 100%);background:linear-gradient(180deg,rgba(255,243,220,.02),rgba(255,243,220,.16))}
.pool{position:absolute;left:50%;top:470px;width:760px;height:150px;transform:translateX(-50%);background:radial-gradient(ellipse at center,rgba(255,243,220,.35),rgba(255,243,220,.08) 55%,transparent 72%)}
.spot{position:absolute;inset:0;background:radial-gradient(ellipse 46% 40% at 50% 46%,rgba(255,243,220,.16),transparent 70%)}
.wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
h1{margin:0;font-family:'Reem Kufi',sans-serif;font-weight:700;font-size:150px;line-height:1.3;color:#FFF3DC;text-shadow:0 0 40px rgba(255,243,220,.35)}
p{margin:10px 0 0;font-family:'IBM Plex Sans Arabic',sans-serif;font-size:38px;color:#C9BCB2}
.rule{width:140px;height:3px;margin-top:34px;background:#C8A25E;border-radius:2px}
</style></head>
<body><div class="spot"></div><div class="beam"></div><div class="pool"></div><div class="edge l"></div><div class="edge r"></div>
<div class="wrap"><h1>${title}</h1><p>${sub}</p><div class="rule"></div></div></body></html>`

const icon = readFileSync(join(root, 'public', 'favicon.svg'), 'utf8')
// الأيقونة المربعة تملأ الإطار (بلا زوايا شفافة ولا هامش)
const iconPage = (n: number) =>
  `<!doctype html><html><body style="margin:0;width:${n}px;height:${n}px;background:#7A1A2E">${icon
    .replace('<svg ', `<svg width="${n}" height="${n}" style="display:block" `)
    .replace('rx="14"', 'rx="0"')}</body></html>`

const exe = CANDIDATES.find((p) => existsSync(p))
if (!exe) throw new Error('لا يوجد Chrome أو Edge. ضعي مسار المتصفح في BROWSER.')
const b = await puppeteer.launch({ executablePath: exe, headless: true })
try {
  const p = await b.newPage()
  await p.setViewport({ width: 1200, height: 630 })
  await p.setContent(og, { waitUntil: 'networkidle0' })
  await p.evaluate('document.fonts.ready')
  await p.screenshot({ path: join(root, 'public', 'og.png') })
  for (const [n, name] of [
    [180, 'apple-touch-icon.png'],
    [192, 'icon-192.png'],
    [512, 'icon-512.png'],
  ] as const) {
    await p.setViewport({ width: n, height: n })
    await p.setContent(iconPage(n))
    await p.screenshot({ path: join(root, 'public', name) })
  }
  console.log('og.png و apple-touch-icon.png و icon-192.png و icon-512.png ← public/')
} finally {
  await b.close()
}
