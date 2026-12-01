export default defineNuxtConfig({
 compatibilityDate: '2025-07-15',
 devtools: { enabled: true },
 vite: { ssr: { noExternal: [/shared/] } },
 modules: ['@pinia/nuxt'],
 runtimeConfig: { databaseUrl: process.env.DATABASE_URL || 'postgres://workflow:workflow@localhost:5432/workflow' }
})
