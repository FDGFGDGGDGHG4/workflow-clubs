<script setup lang="ts">
import { articles, categories } from '~/utils/knowledge'
defineProps<{ help?: boolean }>()
const route = useRoute()
const ready = ref(false)
onMounted(() => { ready.value = true })
const search = ref('')
const category = computed(() => typeof route.query.category === 'string' ? route.query.category : '')
const filtered = computed(() => articles.filter(article => (!category.value || article.category === category.value) && (article.title + ' ' + article.description).toLocaleLowerCase('ru').includes(search.value.toLocaleLowerCase('ru'))))
</script>
<template>
 <div>
  <label class="knowledge-search"><span>Поиск</span><input v-model="search" :disabled="!ready" type="search" placeholder="Поиск по базе знаний"></label>
  <div class="knowledge-categories">
   <NuxtLink v-for="item in categories" :key="item.id" class="knowledge-card" :to="{ path: '/articles', query: { category: item.id } }"><h2>{{ item.title }}</h2><p>{{ item.description }}</p><span class="open">Открыть</span></NuxtLink>
  </div>
  <h2>{{ help ? 'Популярные инструкции' : 'Все статьи' }}</h2>
  <NuxtLink v-if="category" to="/articles" class="reset">Сбросить категорию</NuxtLink>
  <div class="knowledge-list">
   <NuxtLink v-for="article in filtered" :key="article.slug" class="knowledge-card" :to="'/articles/' + article.slug"><h3>{{ article.title }}</h3><p>{{ categories.find(item => item.id === article.category)?.title }} · 3 минуты</p></NuxtLink>
  </div>
  <p v-if="!filtered.length" role="status">Статьи не найдены. Измените запрос или сбросьте категорию.</p>
  <NuxtLink v-if="help" class="button create" to="/requests">Создать заявку</NuxtLink>
 </div>
</template>
<style scoped>.reset{color:#78d1ee;font-size:13px}.create{display:inline-block;text-align:center}@media(max-width:900px){.create{display:block;width:100%}}</style>
