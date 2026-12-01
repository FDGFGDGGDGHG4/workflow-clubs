export default defineNuxtConfig({
 compatibilityDate: '2025-07-15',
 buildDir: process.env.NUXT_TEST_BUILD_DIR || '.nuxt',
 devtools: { enabled: !process.env.NUXT_TEST_BUILD_DIR },
 vite: { ssr: { noExternal: [/shared/] } },
 modules: ['@pinia/nuxt'],
 runtimeConfig: { databaseUrl: process.env.DATABASE_URL || 'postgres://workflow:workflow@localhost:5432/workflow' }
})
