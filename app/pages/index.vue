<script setup lang="ts">
definePageMeta({ layout: false })
usePublicSeo('KidsConnect — кружки для детей', 'Найдите подходящий кружок для вашего ребёнка.', '/')

const search = ref('')
const price = ref('Все')
const age = ref('Любой')
const selectedCategory = ref('Все направления')
const selected = ref<number | null>(null)
const showMap = ref(false)
const categories = ['Все направления', 'Силовой спорт', 'Единоборства', 'Танцы', 'Творчество', 'Музыка', 'Плавание']
const clubs = [
  { id: 1, category: 'Силовой спорт', name: 'Тяжёлая атлетика', place: 'в Юбилейном микрорайоне', age: '10–16 лет', address: 'г. Иркутск, Юбилейный мкр., стр. 40/1', venue: 'ОСК «Юбилейный»', price: 'Бесплатно', days: 'Пн, Ср, Пт', times: ['09:00 – 10:30', '12:00 – 13:30', '18:00 – 19:30'], image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=500&q=80' },
  { id: 2, category: 'Силовой спорт', name: 'Тяжёлая атлетика', place: 'ул. Байкальская', age: '10–16 лет', address: 'г. Иркутск, ул. Байкальская, 267', venue: 'Спортивная школа', price: '1 500 ₽ / месяц', days: 'Пн, Ср, Пт', times: ['09:00 – 10:30', '12:00 – 13:30'], image: '' },
  { id: 3, category: 'Силовой спорт', name: 'Пауэрлифтинг', place: 'для начинающих', age: '12–17 лет', address: 'г. Иркутск, Юбилейный мкр., стр. 40/1', venue: 'ОСК «Юбилейный»', price: 'Бесплатно', days: 'Пн, Ср, Пт', times: ['09:00 – 10:30', '18:00 – 19:30'], image: '' },
  { id: 4, category: 'Единоборства', name: 'Дзюдо', place: 'для детей', age: '6–10 лет', address: 'г. Иркутск, ул. Трудовая, 15А', venue: 'СК «Байкал»', price: 'Бесплатно', days: 'Пн, Ср, Пт', times: ['09:00 – 10:30', '12:00 – 13:30', '18:00 – 19:30'], image: '' },
  { id: 5, category: 'Единоборства', name: 'Вольная борьба', place: 'на ул. Норильской', age: '6–16 лет', address: 'г. Иркутск, ул. Норильская, 2', venue: 'Спортивная школа', price: '2 000 ₽ / месяц', days: 'Пн, Ср, Пт', times: ['09:00 – 10:30', '18:00 – 19:30'], image: '' },
  { id: 6, category: 'Танцы', name: 'Современные танцы', place: 'для начинающих', age: '7–12 лет', address: 'г. Иркутск, ул. Ленина, 12', venue: 'Центр творчества', price: '1 800 ₽ / месяц', days: 'Вт, Чт', times: ['16:00 – 17:00'], image: '' },
]
const filtered = computed(() => clubs.filter(c => {
  const query = search.value.trim().toLowerCase()
  const matchesAge = age.value === 'Любой' || (() => { const [min, max] = c.age.match(/\d+/g)!.map(Number); const value = Number(age.value); return value >= min! && value <= max! })()
  return (!query || [c.name, c.place, c.address, c.venue].join(' ').toLowerCase().includes(query)) && (price.value === 'Все' || (price.value === 'Бесплатные' ? c.price === 'Бесплатно' : c.price !== 'Бесплатно')) && (selectedCategory.value === 'Все направления' || c.category === selectedCategory.value) && matchesAge
}))
const groups = computed(() => [...new Set(filtered.value.map(c => c.category))])
const club = computed(() => clubs.find(c => c.id === selected.value))
function resetFilters() { search.value = ''; price.value = 'Все'; age.value = 'Любой'; selectedCategory.value = 'Все направления' }
</script>

<template>
  <div class="kids-app">
    <header class="topbar"><a href="/" class="brand"><span class="brand-icon">✿</span><span>KidsConnect</span></a><span class="header-note">Кружки и секции для детей</span></header>
    <main class="workspace">
      <template v-if="!club">
        <div class="toolbar">
          <label class="search"><span>⌕</span><input v-model="search" placeholder="Поиск кружка" aria-label="Поиск кружка"></label>
          <div class="tabs" aria-label="Стоимость"><button v-for="option in ['Все', 'Платные', 'Бесплатные']" :key="option" :class="{ active: price === option }" @click="price = option">{{ option }}</button></div>
          <button class="map-button" @click="showMap = !showMap">{{ showMap ? 'Списком' : 'На карте' }} <span>⌖</span></button>
        </div>
        <div v-if="showMap" class="map-message">Просмотр на карте пока недоступен. Адрес каждого кружка указан в карточке.</div>
        <div class="catalog-layout">
          <section class="results" aria-label="Каталог кружков">
            <template v-for="group in groups" :key="group">
              <h2>{{ group }}</h2>
              <article v-for="item in filtered.filter(c => c.category === group)" :key="item.id" class="club-card">
                <div class="thumb"><img v-if="item.image" :src="item.image" :alt="item.name"><span v-else aria-hidden="true">◈</span></div>
                <div class="card-info"><h3>{{ item.name }} <small>({{ item.place }})</small></h3><span class="category-label">{{ item.category }}</span>
                  <p><b>♟</b> {{ item.age }}</p><p><b>⌖</b> {{ item.address }}</p><p><b>●</b> {{ item.venue }}</p>
                  <div class="schedule"><b>◷</b> {{ item.days }} <span v-for="time in item.times" :key="time">{{ time }}</span></div>
                </div>
                <div class="card-actions"><span class="price">{{ item.price }}</span><button @click="selected = item.id">Подробнее</button></div>
              </article>
            </template>
            <div v-if="!filtered.length" class="empty"><h2>Кружки не найдены</h2><p>Попробуйте изменить запрос или условия поиска.</p><button @click="resetFilters">Сбросить фильтры</button></div>
          </section>
          <aside class="filters"><h2>Фильтры</h2><label>Возраст<select v-model="age"><option>Любой</option><option v-for="n in 17" :key="n" :value="String(n)">{{ n }} лет</option></select></label><div class="filter-title">Направления</div><button v-for="category in categories" :key="category" class="filter-option" :class="{ chosen: selectedCategory === category }" @click="selectedCategory = category">{{ category }} <span>{{ selectedCategory === category ? '✓' : '›' }}</span></button><button class="reset" @click="resetFilters">Сбросить фильтры</button></aside>
        </div>
      </template>
      <template v-else>
        <div class="detail-toolbar"><button class="back" @click="selected = null">‹ &nbsp; Назад</button></div>
        <h1>{{ club.name }} <span>({{ club.place }})</span></h1>
        <section class="detail-card detail-intro"><div class="thumb detail-thumb"><img v-if="club.image" :src="club.image" :alt="club.name"><span v-else>◈</span></div><div class="card-info"><span class="category-label">{{ club.category }}</span><p><b>♟</b> {{ club.age }}</p><p><b>⌖</b> {{ club.address }}</p><p><b>●</b> {{ club.venue }}</p></div><span class="price">{{ club.price }}</span></section>
        <section class="detail-card detail-columns"><div><h2>Группы</h2><p>Этап начальной подготовки</p><p>● &nbsp; {{ club.age }}</p><p>● &nbsp; {{ club.venue }}</p></div><div><h2>Расписание занятий</h2><p>● &nbsp; {{ club.days }}</p><div class="schedule"><span v-for="time in club.times" :key="time">{{ time }}</span></div></div></section>
        <section class="detail-card"><h2>Описание</h2><p>Занятия для детей с разным уровнем подготовки. Ребята осваивают основы направления, развивают навыки и занимаются под руководством тренера.</p></section>
        <section class="detail-card"><h2>Содержание программы</h2><details open><summary>Базовый уровень</summary><p>Знакомство с направлением, общая физическая подготовка и освоение основных навыков. Программа занятий учитывает возраст и подготовку ребёнка.</p></details><details><summary>Углублённый уровень</summary><p>Развитие техники и закрепление навыков на регулярных занятиях.</p></details></section>
        <p class="detail-note">Информация о кружках приведена для примера. Уточняйте расписание и запись у организатора.</p>
      </template>
    </main>
  </div>
</template>

<style scoped>
:global(body){background:#fff;color:#29252a;color-scheme:light;font-family:Arial,sans-serif}.kids-app{max-width:1120px;margin:0 auto;padding:18px 20px 50px;font-size:13px}.topbar{height:74px;background:#681f2d;border-radius:8px;display:flex;align-items:center;justify-content:space-between;padding:0 28px;color:#fff}.brand{display:flex;align-items:center;gap:12px;font-size:20px;font-weight:700}.brand-icon{font-size:32px;color:#f3bdc7}.header-note{font-size:12px;color:#f0cbd1}.workspace{background:#efefef;border-radius:8px;margin-top:18px;padding:28px}.toolbar{display:flex;align-items:center;gap:12px;margin-bottom:18px}.search{background:white;border-radius:4px;display:flex;align-items:center;padding:0 12px;width:220px;color:#782a39;font-size:22px}.search input{width:100%;border:0;outline:0;padding:11px 8px;font-size:13px;color:#333}.tabs{display:flex;gap:4px}.tabs button,.map-button,.back{background:transparent;color:#777;padding:10px 12px;font-size:12px}.tabs button.active,.map-button,.back{background:white;color:#681f2d}.map-button{margin-left:auto}.map-button span{color:#9b3448}.catalog-layout{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:28px}.results h2,.filters h2{font-size:16px;margin:0 0 10px}.results h2:not(:first-child){margin-top:20px}.club-card{background:#fff;border-top:2px solid #9a4b59;border-radius:0 0 5px 5px;display:flex;gap:16px;padding:14px;margin-bottom:10px;min-height:145px}.thumb{width:112px;height:112px;flex:none;border-radius:6px;background:#bdbdbd;display:grid;place-items:center;overflow:hidden;color:white;font-size:56px}.thumb img{width:100%;height:100%;object-fit:cover}.card-info{min-width:0;flex:1}.card-info h3{font-size:14px;margin:0 0 4px}.card-info h3 small{font-size:12px;font-weight:400}.category-label{display:inline-block;color:#bd7783;font-size:11px;margin-bottom:7px}.card-info p,.detail-card p{font-size:12px;margin:5px 0;line-height:1.5}.card-info b,.schedule b{color:#872c3d}.schedule{font-size:11px;margin-top:8px;display:flex;flex-wrap:wrap;align-items:center;gap:5px}.schedule span{background:#f9d8a4;border-radius:3px;padding:4px 7px;color:#6c4c29}.card-actions{display:flex;flex-direction:column;align-items:flex-end;justify-content:space-between;gap:12px}.price{background:#db7485;color:white;border-radius:3px;padding:4px 7px;font-size:10px;white-space:nowrap}.card-actions button,.empty button{background:#681f2d;padding:8px 13px;font-size:11px}.filters{background:#fff;align-self:start;padding:14px;border-radius:4px}.filters h2{border-bottom:1px solid #ddd;padding-bottom:12px}.filters label,.filter-title{display:block;font-size:12px;font-weight:bold;color:#6c2635;margin:14px 0 8px}.filters select{display:block;width:100%;border:0;border-bottom:1px solid #b97884;padding:8px 0;background:white;color:#555}.filter-option{width:100%;display:flex;justify-content:space-between;background:transparent;color:#555;text-align:left;padding:8px 2px;font-size:12px;border-bottom:1px solid #f1eeee}.filter-option.chosen{color:#8a2c40;font-weight:bold}.reset{background:transparent;color:#8a2c40;padding:12px 0 0;font-size:11px}.empty{background:white;padding:30px}.empty p,.detail-note{color:#777}.map-message{padding:12px;background:#fff7e9;color:#74532b;margin-bottom:14px}.detail-toolbar{display:flex}.detail-toolbar .back{margin-bottom:15px}.workspace h1{font-size:19px;margin:0 0 14px}.workspace h1 span{font-size:15px;font-weight:400}.detail-card{background:#fff;border-top:2px solid #9a4b59;padding:18px;margin-bottom:10px}.detail-card h2{font-size:13px;text-transform:uppercase;color:#8a3545;margin:0 0 10px}.detail-intro{display:flex;gap:18px;min-height:160px}.detail-thumb{width:140px;height:120px}.detail-columns{display:grid;grid-template-columns:1fr 1fr;gap:20px}details{border-bottom:1px solid #eee;padding:10px 0}summary{cursor:pointer;color:#812d3e;font-weight:bold}.detail-note{font-size:11px}@media(max-width:700px){.kids-app{padding:10px}.topbar{height:62px;padding:0 16px}.header-note{display:none}.workspace{padding:16px}.toolbar{flex-wrap:wrap}.search{width:100%}.map-button{margin-left:auto}.catalog-layout{display:flex;flex-direction:column-reverse;gap:16px}.filters{width:100%}.filter-option{display:inline-flex;width:auto;gap:8px;margin-right:12px}.club-card{gap:10px;flex-wrap:wrap}.thumb{width:76px;height:76px;font-size:38px}.card-info{min-width:calc(100% - 90px)}.card-actions{width:100%;flex-direction:row;align-items:center}.detail-thumb{width:90px;height:90px}.detail-columns{grid-template-columns:1fr}.detail-intro{flex-wrap:wrap}}
</style>
