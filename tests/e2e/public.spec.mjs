import { test, expect } from '@playwright/test'
const pages = [
 ['/', 'Поддержка, в которой ничего не теряется'],
 ['/faq', 'Частые вопросы'],
 ['/help', 'Центр помощи'],
 ['/articles', 'Статьи и инструкции'],
 ['/articles?category=sla', 'Статьи и инструкции'],
 ['/articles/create-request', 'Как создать первую заявку'],
]
for (const [path, heading] of pages) {
 test('public SSR and hydration: ' + path, async ({ page, request }) => {
  const response = await request.get(path)
  expect(response.status()).toBe(200)
  const html = await response.text()
  expect(html).toContain(heading)
  expect(html).toMatch(/<title>[^<]+WorkFlow<\/title>/)
  expect(html).toContain('rel="canonical"')
  expect(html).toContain('property="og:description"')
  const hydration = []
  page.on('console', message => { if (/hydration|mismatch/i.test(message.text())) hydration.push(message.text()) })
  page.on('pageerror', error => hydration.push(error.message))
  await page.goto(path)
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
  if (path === '/faq') {
   await page.getByRole('searchbox').fill('SLA')
   await expect(page.getByRole('article')).toHaveCount(1)
  }
  if (path === '/articles/create-request') {
   await page.getByRole('button', { name: 'Да', exact: true }).click()
   await expect(page.getByRole('status').filter({ hasText: 'Спасибо за отзыв!' })).toBeVisible()
  }
  expect(hydration).toEqual([])
 })
}
test('missing public pages return HTTP 404 instead of login or soft 404', async ({ request }) => {
 for (const path of ['/articles/does-not-exist', '/does-not-exist']) {
  const response = await request.get(path)
  expect(response.status()).toBe(404)
  expect(await response.text()).toContain('не найдена')
 }
})
test('sitemap contains only public URLs', async ({ request }) => {
 const response = await request.get('/sitemap.xml')
 expect(response.status()).toBe(200)
 const xml = await response.text()
 expect(xml).toContain('/articles/create-request')
 expect(xml).not.toContain('/requests')
})
