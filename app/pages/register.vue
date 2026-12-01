<script setup lang="ts">
definePageMeta({layout:'public'})
const form=reactive({name:'',company:'',email:'',password:''})
const busy=ref(false),error=ref('')
const {user}=useAuth()
async function register(){
 busy.value=true;error.value=''
 try{user.value=await $fetch('/api/auth/register',{method:'POST',body:form});clearNuxtData();await navigateTo('/requests')}
 catch(e:any){error.value=e.statusCode===409?'Эта почта уже зарегистрирована.':'Проверьте поля. Пароль должен содержать не менее 10 символов.'}
 finally{busy.value=false}
}
</script>
<template>
 <section class="auth-page"><form class="auth-card" @submit.prevent="register">
 <h1>Создать аккаунт</h1><p>Зарегистрируйтесь, чтобы отправлять заявки</p>
 <label>Имя<input v-model="form.name" autocomplete="name" required minlength="2" maxlength="120"></label>
 <label>Компания<input v-model="form.company" autocomplete="organization" required minlength="2" maxlength="160"></label>
 <label>Электронная почта<input v-model="form.email" type="email" autocomplete="email" required></label>
 <label>Пароль<input v-model="form.password" type="password" autocomplete="new-password" required minlength="10" maxlength="256"></label>
 <p v-if="error" class="error" role="alert">{{ error }}</p>
 <button :disabled="busy">{{busy?'Создаём…':'Зарегистрироваться'}}</button>
 <NuxtLink to="/login">Уже есть аккаунт? Войти</NuxtLink>
 </form></section>
</template>
<style scoped>
.auth-page{min-height:70vh;display:grid;place-items:center}
.auth-card{width:min(100%,390px);padding:24px;background:#252149;border:1px solid #39345f;border-radius:4px}
h1{font-size:23px;margin:0}p{color:#aaa5c4;font-size:12px;line-height:1.5}
label{display:grid;gap:7px;font-size:12px;margin-top:18px}
input{width:100%;padding:11px;color:#eeecfa;background:#252149;border:1px solid #443d70;border-radius:3px}
button{margin-top:20px}a{display:block;margin-top:14px;font-size:12px;color:#78d1ee}.error{color:#ff8fab}
@media(max-width:420px){button{width:100%}.auth-card{padding:18px}}
</style>
