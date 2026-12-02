<template>
 <div class="public-shell">
  <header class="public-header">
   <NuxtLink class="public-brand" to="/">WorkFlow</NuxtLink>
   <nav class="desktop-nav" aria-label="Публичная навигация">
    <NuxtLink to="/">Главная</NuxtLink><NuxtLink to="/articles">Статьи</NuxtLink><NuxtLink to="/help">Помощь</NuxtLink><NuxtLink to="/faq">FAQ</NuxtLink>
   </nav>
   <NuxtLink class="public-login" to="/login">Войти</NuxtLink>
   <details class="mobile-nav"><summary aria-label="Открыть меню">☰</summary><nav aria-label="Мобильная навигация"><NuxtLink to="/">Главная</NuxtLink><NuxtLink to="/articles">Статьи</NuxtLink><NuxtLink to="/help">Помощь</NuxtLink><NuxtLink to="/faq">FAQ</NuxtLink></nav></details>
  </header>
  <main class="public-content"><slot /></main>
 </div>
</template>

<style>
.public-shell{display:flex;flex-direction:column;min-height:100vh;width:min(100%,1120px);margin:auto;background:#171433}
.public-header{display:flex;align-items:center;gap:24px;min-height:80px;padding:20px 56px;background:#252149}
.public-brand{font-size:16px;font-weight:700;margin-right:auto}
.desktop-nav{display:flex;gap:24px;font-size:12px;color:#aaa5c4}
.public-login{border:1px solid #443d70;padding:9px 15px;border-radius:3px;font-size:12px}
.public-header a:hover{color:white}.public-header a[aria-current=page]{color:#eeecfa}
.public-content{flex:1;padding:56px}.public-content h1{font-size:26px;line-height:1.3;margin:0 0 20px}
.public-content h2{font-size:19px;line-height:1.4}.public-content h3{font-size:16px;line-height:1.4}
.public-description,.knowledge-meta{color:#aaa5c4;font-size:13px;line-height:1.7}
.knowledge-search{display:block;margin:24px 0}.knowledge-search span{display:block;font-size:12px;margin-bottom:9px}
.knowledge-search input{width:100%;padding:13px;border:1px solid #443d70;border-radius:3px;background:#252149;color:#eeecfa}
.knowledge-categories{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin:24px 0}
.knowledge-card{display:block;padding:22px;border:1px solid #39345f;border-radius:3px;background:#252149}
.knowledge-card h2,.knowledge-card h3{margin:0 0 12px}.knowledge-card p{color:#aaa5c4;font-size:13px;line-height:1.7;margin:0}
.knowledge-card .open{display:inline-block;margin-top:18px;color:#78d1ee;font-size:13px}
.knowledge-list{display:grid;gap:20px;margin:20px 0}.knowledge-list .knowledge-card{padding:22px}
.knowledge-list h3{font-size:14px;margin:0 0 10px}.knowledge-list p{font-size:12px}
.mobile-nav{display:none;position:relative}.mobile-nav summary{cursor:pointer;list-style:none;color:#aaa5c4}
.mobile-nav nav{position:absolute;right:0;top:28px;z-index:5;display:grid;gap:18px;min-width:160px;padding:20px;background:#252149;border:1px solid #443d70}
@media(max-width:900px){.public-header{padding:20px 30px}.public-content{padding:48px 30px}.knowledge-categories{grid-template-columns:repeat(2,minmax(0,1fr))}.desktop-nav{gap:16px}}
@media(max-width:600px){.public-header{padding:20px 16px;min-height:76px;gap:20px}.public-brand{font-size:15px}.desktop-nav{display:none}.mobile-nav{display:block}.public-content{padding:44px 16px}.public-content h1{font-size:23px}.knowledge-categories{grid-template-columns:1fr;gap:20px}.knowledge-card{padding:22px}.public-description{font-size:12px}}
</style>
