<script setup lang="ts">
const {data:users,refresh}=await useFetch<{id:string;name:string;email:string;role:string;active:boolean}[]>('/api/users')
const message=ref('')
async function toggle(id:string,active:boolean){
 try{await $fetch('/api/users/'+id,{method:'PATCH',body:{active:!active}});await refresh()}
 catch{message.value='Не удалось изменить доступ. Свой доступ изменять нельзя.'}
}
</script>
<template><section><h1>Пользователи</h1><p v-if="message" role="alert">{{message}}</p><div class="users"><article v-for="u in users" :key="u.id"><div><strong>{{u.name}}</strong><p>{{u.email}} · {{u.role}}</p></div><button @click="toggle(u.id,u.active)">{{u.active?'Деактивировать':'Активировать'}}</button></article></div></section></template>
<style scoped>.users{border:1px solid #443d70;background:#252149}article{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:18px;border-bottom:1px solid #39345f}p{color:#aaa5c4;font-size:12px}@media(max-width:600px){article{align-items:start;flex-direction:column}}</style>
