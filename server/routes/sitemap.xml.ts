import { articles } from '../../app/utils/knowledge'
export default defineEventHandler(event => {
 const origin = String(useRuntimeConfig(event).public.siteUrl).replace(/\/$/, '')
 const paths = ['/', '/faq', '/help', '/articles', ...articles.map(article => '/articles/' + article.slug)]
 const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
 setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
 return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + paths.map(path => '<url><loc>' + escape(origin + path) + '</loc></url>').join('') + '</urlset>'
})
