<script setup lang="ts">
import type { NuxtError } from '#app'
const props = defineProps<{ error: NuxtError }>()
const isArticle = computed(() => props.error.message === 'Статья не найдена')
useSeoMeta({ title: 'Страница не найдена | WorkFlow', robots: 'noindex, nofollow' })
</script>
<template>
 <NuxtLayout name="public">
  <section class="public-error"><strong>{{ error.statusCode }}</strong><h1>{{ error.statusCode === 404 ? (isArticle ? 'Статья не найдена' : 'Страница не найдена') : 'Не удалось загрузить страницу' }}</h1><p>Возможно, страница удалена или её адрес изменился.</p><a class="button" :href="isArticle ? '/articles' : '/'">{{ isArticle ? 'К списку статей' : 'На главную' }}</a></section>
 </NuxtLayout>
</template>
<style scoped>.public-error{min-height:60vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:20px}.public-error strong{font-size:32px;color:#78d1ee}.public-error h1{margin:0}.public-error p{color:#aaa5c4;font-size:13px}.public-error a{font-size:13px}</style>
