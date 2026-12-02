import { chromium } from '@playwright/test'
import { mkdir, writeFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
const browserRoot = root + '.data/playwright'
const installations = await readdir(browserRoot).catch(() => [])
const chromiumDir = installations.find(name => name.startsWith('chromium-'))
const executablePath = chromiumDir ? browserRoot + '/' + chromiumDir + '/chrome-win64/chrome.exe' : undefined
const browser = await chromium.launch({ executablePath, headless: true })
const results = []
try {
 for (const path of ['/', '/faq', '/help', '/articles', '/articles/create-request']) {
  const samples = []
  for (let run = 0; run < 3; run++) {
   const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
   const page = await context.newPage()
   await page.bringToFront()
   const errors = []
   page.on('console', msg => { if (/hydration|mismatch/i.test(msg.text())) errors.push(msg.text()) })
   await page.addInitScript(() => {
    window.__metrics = { lcp: 0, cls: 0 }
    new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__metrics.lcp = entry.startTime }).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__metrics.cls += entry.value }).observe({ type: 'layout-shift', buffered: true })
   })
   await page.goto((process.env.TEST_BASE_URL || 'http://localhost:3000') + path, { waitUntil: 'networkidle' })
   samples.push(await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0]
    const resources = performance.getEntriesByType('resource')
    return { ttfb: n.responseStart - n.requestStart, fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0, ...window.__metrics, jsBytes: resources.filter(r => r.name.includes('/_nuxt/') && new URL(r.name).pathname.endsWith('.js')).reduce((sum,r) => sum + r.encodedBodySize,0) }
   }))
   if (errors.length) throw new Error(errors.join('\n'))
   await context.close()
  }
  const median = key => samples.map(sample => sample[key]).sort((a,b) => a-b)[1]
  results.push({ path, ttfb: median('ttfb'), fcp: median('fcp'), lcp: median('lcp'), cls: median('cls'), jsBytes: median('jsBytes'), samples })
 }
 await mkdir(root + 'docs/performance', { recursive: true })
 const target = root + 'docs/performance/' + (process.argv[2] || 'baseline') + '.json'
 await writeFile(target, JSON.stringify({ environment: 'local Chromium, production, 1280x800, fresh context, no throttling, median of 3', results }, null, 2))
 console.log(JSON.stringify(results.map(({samples,...result}) => result), null, 2))
} finally { await browser.close() }
