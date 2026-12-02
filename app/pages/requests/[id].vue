<script setup lang="ts">
import type { ApiRequest, RequestActivity } from '~/types/api'
import { apiErrorMessage } from '~/utils/request-api'
import { priorities } from '~/utils/requests'
import { transitions } from '#shared/utils/workflow'
import { useRequestUiStore } from '~/stores/requestUi'

const ready = ref(false)
onMounted(() => { ready.value = true })
const {user}=useAuth()
const canManage=computed(()=>['Admin','Operator'].includes(user.value?.role||''))
const canWork=computed(()=>user.value?.role!=='Client')
const modal=ref<HTMLDialogElement|null>(null)
const mode=ref<'assign'|'status'|'resolve'>('status')
const selectedAgent=ref('')
const note=ref('')
const reason=ref('')
const resolution=ref('')
const actionError=ref('')
const actionBusy=ref(false)
const route = useRoute()
const id = computed(() => String(route.params.id))
const lookups = useRequestLookups()
const response = await useFetch<ApiRequest>(() => '/api/requests/' + encodeURIComponent(id.value), {
  key: computed(() => 'request:' + id.value), retry: 0,
})
if (response.error.value?.statusCode === 404) {
 throw createError({ statusCode: 404, message: 'Заявка не найдена' })
}
const activity = useFetch<RequestActivity>(() => '/api/requests/' + encodeURIComponent(id.value) + '/activity', {
  key: computed(() => 'activity:' + id.value), retry: 0,
})
const raw = response.data
const request = computed(() => raw.value ? lookups.map(raw.value) : null)
const pending = computed(() => !raw.value && (response.status.value === 'pending' || lookups.pending.value))
const error = computed(() => response.error.value || lookups.error.value)
const retry = () => Promise.all([response.refresh(), lookups.refresh(), activity.refresh()])
const users = lookups.users.data
const ui = useRequestUiStore()
const { change } = useRequestMutations()
const commentSubmission = useCommentSubmission<RequestActivity>(
  'comment:' + user.value?.id + ':' + id.value,
  draft => $fetch('/api/requests/' + encodeURIComponent(id.value) + '/comments', {
    method: 'POST', body: draft, retry: 0,
  }),
)
// Keep SSR and the first client render identical; restore browser-only state after mount.
onMounted(() => { commentSubmission.restore(sessionStorage) })
const { text: comment, busy: sending, error: commentError } = commentSubmission
watch(comment, () => commentSubmission.persist(), { flush: 'sync' })
const statusOpen = ref(false)
const nextStatus = ref('')
definePageMeta({ key: route => route.path })
const comments = computed(() => activity.data.value?.comments ?? [])
const history = computed(() => activity.data.value?.history ?? [])
function time(value: string) { return new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' }) }
async function fieldChange(field: 'priority' | 'assigneeId', event: Event) {
  const select = event.target as HTMLSelectElement
  const value = select.value
  const previous = raw.value?.[field] ?? ''
  const saved = await change(id.value, field, field === 'assigneeId' && !value ? null : value)
  if (!saved) select.value = String(previous)
}
function openAction(value: 'assign'|'status'|'resolve') {
 mode.value=value;actionError.value='';reason.value='';resolution.value='';note.value=''
 selectedAgent.value=raw.value?.assigneeId||''
 nextStatus.value=availableStatuses.value[0]||''
 modal.value?.showModal()
}
const availableStatuses=computed(()=>raw.value?transitions[raw.value.status].filter(s=>s!=='Назначена' && (s!=='Закрыта'||canManage.value)):[])
const inactive=computed(()=>users.value?.find(u=>u.id===selectedAgent.value)?.active===false)
async function saveAction() {
 if(!raw.value||actionBusy.value)return
 actionError.value=''
 if(mode.value==='assign' && inactive.value){actionError.value='Деактивированный сотрудник не может получить новое назначение. Выберите активного исполнителя.';return}
 if(mode.value==='resolve'&&!resolution.value.trim()){actionError.value='Опишите результат решения.';return}
 if(mode.value==='status'&&nextStatus.value==='Ожидает ответа'&&!reason.value.trim()){actionError.value='Укажите причину ожидания.';return}
 if(mode.value==='status'&&nextStatus.value==='Решена'&&!resolution.value.trim()){actionError.value='Опишите результат решения.';return}
 actionBusy.value=true
 try{
 await $fetch('/api/requests/'+encodeURIComponent(id.value),{method:'PATCH',retry:0,body:{
 version:raw.value.version,
 ...(mode.value==='assign'?{assigneeId:selectedAgent.value||null,comment:note.value}:{
 status:mode.value==='resolve'?'Решена':nextStatus.value,resolution:resolution.value,waitingReason:reason.value
 })
 }})
 modal.value?.close();await retry();await refreshNuxtData()
 }catch(e:any){if ((e.statusCode ?? e.status) === 409) await response.refresh();actionError.value=(e.statusCode ?? e.status)===409?'Заявка изменилась или переход недоступен. Обновите данные.':e.statusCode===422?'Проверьте данные. Исполнитель должен быть активным; пояснение обязательно.':'Не удалось сохранить изменение.'}
 finally{actionBusy.value=false}
}
async function addComment() {
  const requestId = id.value
  const saved = await commentSubmission.submit()
  if (!saved) return
  useNuxtData<RequestActivity>('activity:' + requestId).data.value = saved
  ui.notice = { kind: 'success', title: 'Комментарий отправлен' }
}
</script>

<template>
  <section v-if="pending" class="panel" aria-busy="true"><p role="status">Загружаем заявку…</p></section>
  <section v-else-if="error" class="panel">
    <p role="alert">{{ apiErrorMessage(error) }}</p>
    <button type="button" @click="retry">Повторить загрузку</button>
    <NuxtLink class="back" to="/requests">К списку заявок</NuxtLink>
  </section>
  <section v-else-if="request && raw" class="detail">
    <NuxtLink class="back" :to="{ path: '/requests', query: route.query }">← К списку заявок</NuxtLink>
    <h1>{{ request.title }}</h1>
    <RequestNotice />
    <p class="muted">{{ request.id }} · {{ request.client }}</p>
    <div class="tags"><span class="status" :data-status="request.status">● {{ request.status }}</span><span :data-priority="request.priority">{{ request.priority === 'Критический' ? '⚠' : request.priority === 'Высокий' ? '⌃' : request.priority === 'Низкий' ? '⌄' : '=' }} {{ request.priority }}</span></div>
    <div class="columns">
      <div class="content-panels">
        <article class="panel"><h2>Описание проблемы</h2><p>{{ request.description }}</p></article>
        <article class="panel">
          <h2>Комментарии · {{ comments.length }}</h2>
          <p v-if="activity.status.value === 'pending'" role="status">Загружаем комментарии…</p>
          <div v-else-if="activity.error.value" role="alert"><p>Не удалось загрузить комментарии.</p><button type="button" @click="activity.refresh()">Повторить загрузку</button></div>
          <p v-else-if="!comments.length" class="muted">Комментариев пока нет.</p>
          <article v-for="item in comments" :key="item.id" class="comment"><small>{{ item.author }} · {{ time(item.createdAt) }}</small><p>{{ item.text }}</p></article>
          <form @submit.prevent="addComment">
            <label for="comment">Ваш комментарий</label>
            <textarea id="comment" v-model="comment" :disabled="sending || !ready" maxlength="4000" rows="4" placeholder="Напишите сообщение…" :aria-describedby="commentError ? 'comment-error' : undefined" />
            <p v-if="commentError" id="comment-error" class="error-text" role="alert">{{ commentError }}</p>
            <button type="submit" :disabled="sending || !comment.trim()">{{ sending ? 'Отправляем…' : commentError ? 'Повторить отправку' : 'Отправить комментарий' }}</button>
            <p v-if="sending" role="status">Отправляем комментарий…</p>
          </form>
        </article>
        <article class="panel"><h2>История заявки</h2><p v-for="item in history" :key="item.id">{{ time(item.createdAt) }} · {{ item.text }}</p></article>
      </div>
      <aside class="panel parameters">
        <h2>Параметры</h2>
        <small>Клиент</small><p>{{ request.client }}</p>
        <small>Категория</small><p>{{ request.category }}</p>
        <small>Исполнитель</small><p>{{request.assignee}}</p>
        <label for="priority">Приоритет</label>
        <select id="priority" :value="raw.priority" :disabled="ui.busy || !canManage" @change="fieldChange('priority',$event)"><option v-for="value in priorities" :key="value">{{value}}</option></select>
        <button v-if="canManage && !['Решена','Закрыта'].includes(raw.status)" :disabled="!ready" @click="openAction('assign')">Назначить исполнителя</button>
        <button v-if="canWork && availableStatuses.length" :disabled="!ready" @click="openAction('status')">Изменить статус</button>
        <button v-if="canWork && raw.status === 'В работе'" class="secondary" :disabled="!ready" @click="openAction('resolve')">Зафиксировать решение</button>
      </aside>
    </div>
  </section>
  <dialog ref="modal" class="action-dialog" aria-labelledby="action-heading">
   <form @submit.prevent="saveAction">
    <div class="dialog-top"><h2 id="action-heading">{{mode==='assign'?'Назначить исполнителя':mode==='resolve'?'Зафиксировать решение':'Изменить статус'}}</h2><button type="button" class="close" aria-label="Закрыть" @click="modal?.close()">×</button></div>
    <p>{{mode==='assign'?'Выберите активного сотрудника.':mode==='resolve'?'Результат обязателен для статуса «Решена».':'Доступные действия зависят от текущего статуса.'}}</p>
    <template v-if="mode==='assign'">
     <label for="assignment">Исполнитель</label><select id="assignment" v-model="selectedAgent"><option value="">Не назначен</option><option v-for="u in users" :key="u.id" :value="u.id">{{u.name}}{{u.active===false?' · деактивирован':''}}</option></select>
     <label for="assignment-note">Комментарий</label><textarea id="assignment-note" v-model="note" rows="2" maxlength="4000"/>
    </template>
    <template v-if="mode==='status'">
     <label>Текущий статус<input :value="raw?.status" readonly></label>
     <label for="next-status">Новый статус</label><select id="next-status" v-model="nextStatus"><option v-for="s in availableStatuses" :key="s">{{s}}</option></select>
     <template v-if="nextStatus==='Ожидает ответа'"><label for="waiting-reason">Причина ожидания</label><textarea id="waiting-reason" v-model="reason" rows="4" maxlength="4000" :aria-invalid="!!actionError"/></template>
    </template>
    <template v-if="mode==='resolve'||mode==='status'&&nextStatus==='Решена'"><label for="resolution">Результат решения</label><textarea id="resolution" v-model="resolution" rows="4" maxlength="4000" :aria-invalid="!!actionError"/></template>
    <p v-if="inactive && mode==='assign'" class="error-box" role="alert">Деактивированный сотрудник не может получить новое назначение. Выберите активного исполнителя.</p>
    <p v-if="actionError" class="error-text" role="alert">{{actionError}}</p>
    <div class="dialog-actions"><button class="secondary" type="button" @click="modal?.close()">Отмена</button><button :disabled="actionBusy || mode==='assign'&&inactive">{{actionBusy?'Сохраняем…':mode==='assign'?'Назначить':mode==='resolve'?'Отправить решение':'Сохранить'}}</button></div>
   </form>
  </dialog>
  <section v-if="!pending && !error && !request" class="panel"><h1>Заявка не найдена</h1><NuxtLink to="/requests">К списку заявок</NuxtLink></section>
</template>

<style scoped>
.detail { width: min(100%, 1000px); margin: 0 auto; }
.back { display: inline-block; color: #78d1ee; font-size: 12px; margin-bottom: 12px; }
h1 { margin: 14px 0 22px; font-size: 25px; line-height: 1.3; }
h2 { margin: 0 0 16px; font-size: 17px; font-weight: 600; }
.muted, .panel p { color: #b5afcd; font-size: 12px; line-height: 1.65; }
.tags { display: flex; gap: 14px; align-items: center; margin: 20px 0; font-size: 11px; }
.status { padding: 4px 9px; border-radius: 16px; background: #49405c; color: #ffda89; }
[data-status='Новая'] { color: #c5bbff; background: #373165; }
[data-status='Решена'] { color: #7ce0b9; background: #234c49; }
[data-priority='Критический'] { color: #ff8fab; }
[data-priority='Высокий'] { color: #ffda89; }
.columns { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 18px; align-items: start; }
.content-panels { display: grid; gap: 16px; }
.panel { padding: 20px; border: 1px solid #39345f; border-radius: 4px; background: #252149; }
.panel p { margin: 0 0 12px; white-space: pre-wrap; overflow-wrap: anywhere; }
.comment { margin-bottom: 18px; }
small, label { color: #c9c3df; font-size: 11px; }
.comment p { margin: 7px 0 0; }
label { display: block; margin: 16px 0 8px; }
textarea, select { width: 100%; padding: 11px; border: 1px solid #443d70; border-radius: 3px; color: #ddd7ee; background: #252149; font-size: 12px; }
textarea { resize: vertical; min-height: 100px; line-height: 1.6; }
button { margin-top: 12px; font-size: 12px; }
button:disabled { opacity: .45; cursor: not-allowed; }
.parameters > button, .status-form button { width: 100%; }
.parameters small { display: block; margin: 14px 0 8px; }
.secondary { border: 1px solid #514a81; background: transparent; }
.panel .error-text { margin-top: 10px; color: #ff8fab; }
.status-form { margin-top: 18px; padding-top: 2px; border-top: 1px solid #443d70; }
@media (max-width: 700px) { .columns { grid-template-columns: 1fr; } .parameters { grid-row: 1; } h1 { font-size: 22px; } }

.action-dialog{width:min(470px,calc(100% - 32px));padding:22px;background:#252149;color:#eeecfa;border:1px solid #443d70;border-radius:3px;max-height:calc(100dvh - 32px);overflow:auto}
.action-dialog::backdrop{background:rgb(12 9 35 / 76%)}
.dialog-top{display:flex;align-items:center;justify-content:space-between}.dialog-top h2{margin:0}.close{padding:0 5px;background:none;font-size:23px;margin:0}
.action-dialog p{color:#aaa5c4;font-size:12px;line-height:1.5}
.action-dialog input{width:100%;padding:11px;background:#252149;color:#aaa5c4;border:1px solid #443d70}
.dialog-actions{display:flex;gap:10px}.action-dialog .error-text{color:#ff8fab}.error-box{padding:16px;border:1px solid #b64f85;background:#3c2340}
textarea[aria-invalid=true]{border-color:#cc5596}
</style>
