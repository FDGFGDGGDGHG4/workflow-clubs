import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const browsers = fileURLToPath(new URL('./.data/playwright', import.meta.url))
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(browsers)) process.env.PLAYWRIGHT_BROWSERS_PATH = browsers
const external = Boolean(process.env.TEST_BASE_URL)
if (!external) process.env.DATABASE_URL = 'postgres://workflow:workflow@127.0.0.1:55432/workflow'

export default defineConfig({
 testDir: './tests/e2e', fullyParallel: false, workers: 1, retries: 0,
 timeout: 180_000, expect: { timeout: 10_000 },
 use: { baseURL: process.env.TEST_BASE_URL || 'http://127.0.0.1:3100', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
 webServer: external ? undefined : {
  command: 'node scripts/test-server.mjs', url: 'http://127.0.0.1:3100/login', timeout: 120_000,
  reuseExistingServer: false,
 },
 reporter: [['list'], ['html', { open: 'never' }]],
})
