<script setup lang="ts">
import { articles, categories } from '~/utils/knowledge'
definePageMeta({ layout: 'public', key: route => route.path })
const route = useRoute()
const article = articles.find(item => item.slug === route.params.slug)
if (!article) throw createError({ statusCode: 404, statusMessage: 'Article not found', message: 'Статья не найдена' })
usePublicSeo(article.title, article.description, '/articles/' + article.slug, 'article')
// A fixed date and timezone produce the same text in SSR and browser hydration.
const updated = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(article.updated + 'T12:00:00Z'))
const ready = ref(false)
onMounted(() => { ready.value = true })
const feedback = ref('')
</script>
<template>
 <article>
  <h1>{{ article!.title }}</h1>
  <p class="knowledge-meta">{{ categories.find(item => item.id === article!.category)?.title }} · Обновлено <time :datetime="article!.updated">{{ updated }}</time></p>
  <div class="knowledge-card article-body">
   <section v-for="section in article!.sections" :key="section.title"><h2>{{ section.title }}</h2><p>{{ section.text }}</p></section>
   <p class="feedback-label">Была ли статья полезна?</p>
   <div class="feedback"><button type="button" :disabled="!ready" :aria-pressed="feedback === 'yes'" @click="feedback = 'yes'">Да</button><button type="button" :disabled="!ready" :aria-pressed="feedback === 'no'" @click="feedback = 'no'">Нет</button></div>
   <p v-if="feedback" role="status">{{ feedback === 'yes' ? 'Спасибо за отзыв!' : 'Спасибо! Если ответа не хватило, создайте заявку в центре помощи.' }}</p>
  </div>
 </article>
</template>
<style scoped>
.article-body{margin-top:22px}.article-body section{margin-bottom:20px}.article-body h2{margin:0 0 12px;font-size:18px}.article-body p{max-width:78ch;line-height:1.75}.feedback-label{margin:20px 0 12px!important;color:#eeecfa!important}.feedback{display:flex;gap:10px;margin-bottom:12px}.feedback button{background:transparent;border:1px solid #514a81;padding:8px 14px;font-size:12px}.feedback button[aria-pressed=true]{background:#443d70}
</style>
