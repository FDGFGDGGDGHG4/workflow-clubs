import EmbeddedPostgres from 'embedded-postgres'
import { mkdir, mkdtemp } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'

const root = fileURLToPath(new URL('../', import.meta.url))
const parent = new URL('../.data/e2e/', import.meta.url)
await mkdir(parent, { recursive: true })
const databaseDir = await mkdtemp(fileURLToPath(new URL('run-', parent)))
const db = new EmbeddedPostgres({ databaseDir, user: 'workflow', password: 'workflow', port: 55432,
 persistent: true, autoRehydrateSymlinks: true, postgresFlags: ['-h', '127.0.0.1'] })
const env = { ...process.env, NUXT_TEST_BUILD_DIR: databaseDir + '/.nuxt', DATABASE_URL: 'postgres://workflow:workflow@127.0.0.1:55432/workflow', NUXT_DATABASE_URL: 'postgres://workflow:workflow@127.0.0.1:55432/workflow' }
let app
let stopping = false
async function stop(code = 0) {
 if (stopping) return
 stopping = true
 app?.kill('SIGTERM')
 try { await db.stop() } finally { process.exit(code) }
}
process.on('SIGINT', () => { void stop() })
process.on('SIGTERM', () => { void stop() })
try {
 await db.initialise()
 await db.start()
 const client = db.getPgClient()
 await client.connect()
 try { await client.query("CREATE DATABASE workflow ENCODING 'UTF8' TEMPLATE template0 LC_COLLATE 'C' LC_CTYPE 'C'") }
 finally { await client.end() }
 await new Promise((resolve, reject) => {
  const seed = spawn(process.execPath, ['scripts/database.mjs', '--seed'], { cwd: root, env, stdio: 'inherit' })
  seed.on('error', reject)
  seed.on('exit', code => code === 0 ? resolve() : reject(new Error('Seed failed: ' + code)))
 })
 app = spawn(process.execPath, ['node_modules/nuxt/bin/nuxt.mjs', 'dev', '--port', '3100', '--host', '127.0.0.1'], { cwd: root, env, stdio: 'inherit' })
 app.on('error', error => { console.error(error); void stop(1) })
 app.on('exit', code => { void stop(code ?? 1) })
} catch (error) { console.error(error); await stop(1) }
