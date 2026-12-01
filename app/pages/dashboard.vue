<script setup lang="ts">
const {user}=useAuth()
</script>
<template><section><h1>Обзор</h1><p>Добро пожаловать, {{user?.name}}</p><NuxtLink class="button" to="/requests">Перейти к заявкам</NuxtLink></section></template>
