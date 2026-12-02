export default defineNuxtConfig({
 compatibilityDate: '2025-07-15',
 buildDir: process.env.NUXT_TEST_BUILD_DIR || '.nuxt',
 devtools: { enabled: !process.env.NUXT_TEST_BUILD_DIR },
 vite: { ssr: { noExternal: [/shared/] } },
 modules: ['@pinia/nuxt'],
 ssr: true,
 experimental: { defaults: { nuxtLink: { prefetch: false } } },
 nitro: { compressPublicAssets: true },
 routeRules: {
  '/': { prerender: true },
  '/faq': { prerender: true },
  '/help': { prerender: true },
  '/articles': { ssr: true },
  '/articles/**': { ssr: true },
  '/requests/**': { headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
  '/dashboard': { headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
 },
 runtimeConfig: {
  databaseUrl: process.env.DATABASE_URL || 'postgres://workflow:workflow@localhost:5432/workflow',
  public: { siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000' },
 }
})
