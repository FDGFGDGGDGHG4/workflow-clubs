<script setup lang="ts">
import { roleLabels } from '#shared/utils/workflow'
const {user,logout}=useAuth()
</script>
<template><section v-if="user"><h1>Профиль</h1><p>{{user.name}}</p><p>{{user.email}}</p><p>{{roleLabels[user.role]}}</p><button @click="logout">Выйти</button></section></template>
