import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = new URL('../', import.meta.url)
function edit(path, old, replacement) {
 const url = new URL(path, root), source = readFileSync(url, 'utf8')
 if (!source.includes(old)) throw new Error('Missing edit: '+path)
 writeFileSync(url, source.replace(old, replacement))
}
edit('app/components/CreateRequestModal.vue', "  title.value = ''", "  attempted.value = false\n  title.value = ''")
edit('app/components/CreateRequestModal.vue', '<style scoped>', '<style scoped>\n.field-error { color: #ff8fab; font-size: 12px; }\n[aria-invalid=true] { border-color: #cc5596; }\n[role=alert]:not(.field-error) { padding: 16px; border: 1px solid #b64f85; background: #3c2340; }')
edit('app/composables/useRequests.ts', 'query, retry: 0', "query, retry: 0, dedupe: 'cancel'")
edit('app/pages/requests/[id].vue', " }catch(e:any){actionError.value=e.statusCode===409?", " }catch(e:any){if ((e.statusCode ?? e.status) === 409) await response.refresh();actionError.value=(e.statusCode ?? e.status)===409?")
edit('app/pages/requests/[id].vue', "await $fetch('/api/requests/'+encodeURIComponent(id.value),{method:'PATCH',body:", "await $fetch('/api/requests/'+encodeURIComponent(id.value),{method:'PATCH',retry:0,body:")
const pkgUrl = new URL('package.json', root)
const pkg = JSON.parse(readFileSync(pkgUrl, 'utf8'))
pkg.scripts.test = 'node --experimental-strip-types --test tests/unit/*.test.ts'
pkg.scripts['test:e2e'] = 'playwright test'
pkg.scripts.lint = 'eslint .'
writeFileSync(pkgUrl, JSON.stringify(pkg, null, 2)+'\n')
console.log('Level 5 edits applied to '+fileURLToPath(root))
