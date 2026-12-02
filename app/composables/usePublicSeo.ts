export function usePublicSeo(title: string, description: string, path: string, type: 'website' | 'article' = 'website') {
 const config = useRuntimeConfig()
 const origin = String(config.public.siteUrl).replace(/\/$/, '')
 const canonical = origin + path
 useSeoMeta({
  title: title + ' | WorkFlow', description,
  ogTitle: title + ' | WorkFlow', ogDescription: description,
  ogUrl: canonical, ogType: type, ogSiteName: 'WorkFlow', ogLocale: 'ru_RU',
  ogImage: origin + '/images/workflow-og.svg',
  twitterCard: 'summary_large_image',
 })
 useHead({ htmlAttrs: { lang: 'ru' }, link: [{ rel: 'canonical', href: canonical }] })
}
