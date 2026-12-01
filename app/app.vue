<script setup lang="ts">
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
<style>
:root{font-family:'Segoe UI',Arial,sans-serif;color:#eeecfa;background:#211d38;font-synthesis:none;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;min-width:320px}a{color:inherit;text-decoration:none}
button,input,select,textarea{font:inherit}
button,.button{border:0;border-radius:3px;padding:10px 16px;color:white;background:linear-gradient(100deg,#7054ff,#bf42ad);cursor:pointer}
button:disabled{opacity:.45;cursor:not-allowed}
a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #73d6ee;outline-offset:3px}
</style>
