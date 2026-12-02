<script setup lang="ts">
import { faq } from '~/utils/knowledge'
definePageMeta({ layout: 'public' })
usePublicSeo('Частые вопросы', 'Ответы на вопросы о создании заявок, статусах обращений, решениях и SLA в WorkFlow.', '/faq')
const ready = ref(false)
onMounted(() => { ready.value = true })
const search = ref('')
const filtered = computed(() => faq.filter(item => (item.question + ' ' + item.answer).toLocaleLowerCase('ru').includes(search.value.toLocaleLowerCase('ru'))))
</script>
<template>
 <section>
  <h1>Частые вопросы</h1><p class="public-description">Ответы о работе с сервисными заявками</p>
  <label class="knowledge-search"><span>Поиск по вопросам</span><input v-model="search" :disabled="!ready" type="search" placeholder="Что вы хотите узнать?"></label>
  <div class="knowledge-list">
   <article v-for="item in filtered" :key="item.question" class="knowledge-card"><h2>{{ item.question }}</h2><p>{{ item.answer }}</p></article>
  </div>
  <p v-if="!filtered.length" role="status">Ничего не найдено. Попробуйте другой запрос или откройте <NuxtLink to="/help">центр помощи</NuxtLink>.</p>
 </section>
</template>
<style scoped>.knowledge-card h2{font-size:15px}</style>
