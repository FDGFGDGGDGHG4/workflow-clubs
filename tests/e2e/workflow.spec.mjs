import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import pg from 'pg'

async function login(page, role) {
 await page.goto('/login')
 await expect(page.getByRole('button', { name: 'Войти', exact: true })).toBeEnabled({ timeout: 120_000 })
 await page.getByLabel('Электронная почта').fill(role+'@workflow.local')
 await page.getByLabel('Пароль', { exact: true }).fill(process.env.SEED_PASSWORD || 'Workflow123!')
 await page.getByRole('button', { name: 'Войти', exact: true }).click()
 await expect(page).toHaveURL(/\/requests$/)
}
async function logout(page) {
 await page.getByRole('button', { name: 'Выйти', exact: true }).click()
 await expect(page).toHaveURL(/\/login$/)
}
test('login → create → assign → change status → comment → logout', async ({ page }) => {
 let id
 try {
  await login(page, 'client')
  await page.getByRole('button', {name:'Создать заявку',exact:true}).click()
  const dialog = page.getByRole('dialog')
  const title = 'E2E '+randomUUID()
  await dialog.getByLabel('Название заявки').fill(title)
  await dialog.getByLabel('Описание', {exact:true}).fill('Проверка полного пользовательского сценария')
  await dialog.getByLabel('Категория').selectOption('access')
  await dialog.getByRole('button', {name:'Создать заявку',exact:true}).click()
  await expect(page.getByRole('heading', {name:title})).toBeVisible()
  id = new URL(page.url()).pathname.split('/').pop()
  await logout(page)
  await login(page,'operator')
  await page.goto('/requests/'+id)
  await page.getByRole('button',{name:'Назначить исполнителя',exact:true}).click()
  await dialog.getByLabel('Исполнитель',{exact:true}).selectOption('agent')
  const current = await (await page.request.get('/api/requests/'+id)).json()
  const concurrent = await page.request.patch('/api/requests/'+id, {data:{version:current.version,priority:'Высокий'}})
  expect(concurrent.ok()).toBeTruthy()
  await dialog.getByRole('button',{name:'Назначить',exact:true}).click()
  await expect(dialog.getByRole('alert')).toContainText('Заявка изменилась')
  await expect(dialog.getByLabel('Исполнитель',{exact:true})).toHaveValue('agent')
  await dialog.getByRole('button',{name:'Назначить',exact:true}).click()
  await expect(dialog).not.toBeVisible()
  await expect(page.locator('.tags')).toContainText('Назначена')
  await logout(page)
  await login(page,'agent')
  await page.goto('/requests/'+id)
  await page.getByRole('button',{name:'Изменить статус',exact:true}).click()
  await dialog.getByLabel('Новый статус').selectOption('В работе')
  await dialog.getByRole('button',{name:'Сохранить',exact:true}).click()
  await expect(page.locator('.tags')).toContainText('В работе')
  await page.getByLabel('Ваш комментарий').fill('Регрессионная проверка комментария')
  let releaseComment
  const commentGate = new Promise(resolve => { releaseComment = resolve })
  let commentStarted
  const commentReceived = new Promise(resolve => { commentStarted = resolve })
  let submissions = 0
  await page.route('**/api/requests/'+id+'/comments', async route => {
   submissions++
   commentStarted()
   await commentGate
   await route.continue()
  })
  const send = page.getByRole('button',{name:'Отправить комментарий',exact:true})
  await send.click()
  await commentReceived
  try {
   await expect(page.getByRole('button',{name:'Отправляем…',exact:true})).toBeDisabled()
   await expect(page.getByLabel('Ваш комментарий')).toBeDisabled()
  } finally { releaseComment() }
  await expect(page.locator('.comment')).toHaveCount(1)
  expect(submissions).toBe(1)
  await page.reload()
  await expect(page.locator('.comment')).toHaveCount(1)
  await expect(page.locator('.tags')).toContainText('В работе')
  await logout(page)
  await page.goBack()
  await expect(page).toHaveURL(/\/login/)
  await page.goto('/requests/'+id)
  await expect(page).toHaveURL(/\/login/)
 } finally {
  if (id) {
   const pool = new pg.Pool({connectionString:process.env.DATABASE_URL || 'postgres://workflow:workflow@localhost:5432/workflow'})
   try { await pool.query('DELETE FROM requests WHERE id=$1',[id]) } finally { await pool.end() }
  }
 }
})
test('invalid creation shows field errors without sending a request', async ({ page }) => {
 await login(page, 'client')
 await page.getByRole('button', { name: 'Создать заявку', exact: true }).click()
 const dialog = page.getByRole('dialog')
 await dialog.getByLabel('Категория').selectOption('access')
 let submissions = 0
 await page.route('**/api/requests', async route => {
  if (route.request().method() === 'POST') submissions++
  await route.continue()
 })
 await dialog.getByRole('button', { name: 'Создать заявку', exact: true }).click()
 await expect(dialog.getByRole('alert')).toHaveCount(2)
 await expect(dialog.getByLabel('Название заявки')).toHaveAttribute('aria-invalid', 'true')
 await expect(dialog.getByLabel('Описание', { exact: true })).toHaveAttribute('aria-invalid', 'true')
 expect(submissions).toBe(0)
 await page.screenshot({ path: 'test-results/creation-validation.png', fullPage: true })
})

test('missing request returns HTTP 404 for an authenticated client', async ({ page }) => {
 await login(page, 'client')
 const response = await page.request.get('/requests/WF-999999999')
 expect(response.status()).toBe(404)
})

for (const status of [500, 409]) {
test(`${status} preserves creation fields and offers retry`, async ({page}) => {
 await login(page,'client')
 await page.route('**/api/requests', async route => {
  if (route.request().method()==='POST') await route.fulfill({status,json:{message:'Injected failure'}})
  else await route.continue()
 })
 await page.getByRole('button',{name:'Создать заявку',exact:true}).click()
 const dialog=page.getByRole('dialog')
 await dialog.getByLabel('Название заявки').fill('Сохранённый черновик')
 await dialog.getByLabel('Описание',{exact:true}).fill('Описание проблемы')
 await dialog.getByLabel('Категория').selectOption('access')
 await dialog.getByRole('button',{name:'Создать заявку',exact:true}).click()
 await expect(dialog.getByRole('alert')).toContainText(status === 409 ? 'Данные изменились' : 'Данные не потеряны')
 await expect(dialog.getByLabel('Название заявки')).toHaveValue('Сохранённый черновик')
 await expect(dialog.getByRole('button',{name:'Повторить',exact:true})).toBeEnabled()
})
}

test('401 redirects to login and removes private content', async ({ page }) => {
 await login(page, 'client')
 await page.route('**/api/requests?**', route => route.fulfill({ status: 401, json: { message: 'Session expired' } }))
 await page.getByRole('searchbox').fill('expired-session')
 await expect(page).toHaveURL(/\/login\?expired=1/)
 await expect(page.getByRole('heading', { name: 'С возвращением' })).toBeVisible()
 await expect(page.getByRole('searchbox')).toHaveCount(0)
})

test('a delayed old search response never replaces the latest results; URL survives refresh', async ({page}) => {
 await login(page,'client')
 let release
 const gate=new Promise(resolve=>{release=resolve})
 let received
 const oldStarted=new Promise(resolve=>{received=resolve})
 await page.route('**/api/requests?**', async route => {
  const search=new URL(route.request().url()).searchParams.get('search')
  if (search==='old') { received(); await gate }
  if (search==='old'||search==='new') await route.fulfill({json:{items:[],total:search==='new'?0:99,page:1,pageSize:6}})
  else await route.continue()
 })
 try {
  await page.getByRole('searchbox').fill('old')
  await oldStarted
  const newer=page.waitForResponse(r=>new URL(r.url()).searchParams.get('search')==='new')
  await page.getByRole('searchbox').fill('new')
  await newer
  release()
  await expect(page).toHaveURL(/search=new/)
  await expect(page.locator('.pagination')).toContainText('из 0')
  await page.reload()
  await expect(page.getByRole('searchbox')).toHaveValue('new')
  await expect(page.locator('.pagination')).toContainText('из 0')
 } finally { release() }
})
