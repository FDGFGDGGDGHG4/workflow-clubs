<script setup lang="ts">
import { ref } from 'vue'

const dialog = ref<HTMLDialogElement | null>(null)
const titleInput = ref<HTMLInputElement | null>(null)
const title = ref('')
const description = ref('')
const message = ref('')
const busy=ref(false)
const categoryId=ref('')
const priority=ref('Обычный')
const customerId=ref('')
const {user}=useAuth()
const {data:categories}=useFetch<{id:string;name:string}[]>('/api/categories')
const {data:customers}=useFetch<{id:string;name:string}[]>('/api/customers')

function open() {
  attempted.value = false
  title.value = ''
  description.value = ''
  message.value = ''
  dialog.value?.showModal()
  titleInput.value?.focus()
}

function close() {
  dialog.value?.close()
}

const attempted = ref(false)
const titleError = computed(() => attempted.value && title.value.trim().length < 3 ? 'Укажите название заявки (не менее 3 символов).' : '')
const descriptionError = computed(() => attempted.value && description.value.trim().length < 5 ? 'Опишите проблему (не менее 5 символов).' : '')
async function submit() {
 if (busy.value) return
 attempted.value = true
 if (titleError.value || descriptionError.value) return
 busy.value = true
 message.value = ''
 try {
 const saved = await $fetch<{id:string}>('/api/requests', {method:'POST', retry:0, body:{title:title.value,description:description.value,categoryId:categoryId.value,priority:priority.value,...(user.value?.role!=='Client'?{customerId:customerId.value}:{})}})
 close()
 await navigateTo('/requests/'+saved.id)
 } catch (error: any) {
 const status = error.statusCode ?? error.status
 message.value = status === 401 ? 'Сессия истекла. Войдите снова.' : status === 409 ? 'Данные изменились. Обновите список и повторите попытку.' : 'Не удалось сохранить изменения. Данные не потеряны. Повторите попытку.'
 } finally { busy.value = false }
}
</script>

<template>
  <div>
    <button v-if="user?.role !== 'Agent'" type="button" @click="open">
      Создать заявку
    </button>

    <p class="confirmation" role="status">{{ message }}</p>

    <dialog
      ref="dialog"
      aria-labelledby="create-request-heading"
      class="request-dialog"
    >
      <form @submit.prevent="submit">
        <div class="dialog-heading">
          <h2 id="create-request-heading">Новая заявка</h2>

          <button
            class="close-button"
            type="button"
            aria-label="Закрыть окно"
            @click="close"
          >
            ×
          </button>
        </div>

        <p class="dialog-hint">Опишите проблему — оператор назначит исполнителя.</p>
        <label for="request-title">Название заявки</label>
        <input
          id="request-title"
          ref="titleInput"
          v-model="title"
          placeholder="Например: Записать ребёнка на робототехнику"
          maxlength="120"
:aria-invalid="!!titleError" :aria-describedby="titleError ? 'title-error' : undefined"
        >
        <p v-if="titleError" id="title-error" class="field-error" role="alert">{{ titleError }}</p>

        <label for="category">Категория</label>
<select id="category" v-model="categoryId" required><option disabled value="">Выберите категорию</option><option v-for="c in categories" :key="c.id" :value="c.id">{{c.name}}</option></select>
<template v-if="user?.role !== 'Client'"><label for="customer">Клиент</label><select id="customer" v-model="customerId" required><option disabled value="">Выберите клиента</option><option v-for="c in customers" :key="c.id" :value="c.id">{{c.name}}</option></select></template>
<label for="request-description">Описание</label>
        <textarea
          id="request-description"
          v-model="description"
          placeholder="Расскажите подробнее"
          rows="4"
          maxlength="2000"
:aria-invalid="!!descriptionError" :aria-describedby="descriptionError ? 'description-error' : undefined"
        />
        <p v-if="descriptionError" id="description-error" class="field-error" role="alert">{{ descriptionError }}</p>

        <label for="new-priority">Приоритет</label><select id="new-priority" v-model="priority"><option>Критический</option><option>Высокий</option><option>Обычный</option><option>Низкий</option></select><p v-if="message" role="alert">{{message}}</p><div class="actions">
          <button class="secondary" type="button" @click="close">
            Отмена
          </button>

          <button
            type="submit"
            :disabled="busy"
          >
            {{ busy ? 'Создаём…' : message ? 'Повторить' : 'Создать заявку' }}
          </button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<style scoped>
.dialog-hint { color: #b5afcd; font-size: 12px; line-height: 1.5; }
.field-error { color: #ff8fab; font-size: 12px; }
[aria-invalid=true] { border-color: #cc5596; }
[role=alert]:not(.field-error) { padding: 16px; border: 1px solid #b64f85; background: #3c2340; }
.request-dialog {
  width: min(460px, calc(100% - 32px));
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  padding: 24px;
  border: 1px solid #49416d;
  border-radius: 8px;
  background: #211e45;
  color: #f2efff;
}

.request-dialog::backdrop {
  background: rgb(10 8 25 / 75%);
}

.dialog-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

h2 {
  margin: 0;
  font-size: 20px;
}

label {
  display: block;
  margin: 16px 0 8px;
  font-size: 13px;
}

input,
select,
textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 10px;
  border: 1px solid #49416d;
  border-radius: 4px;
  background: #191633;
  color: #f2efff;
  font: inherit;
}

textarea {
  resize: vertical;
}

.actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 20px;
}

button {
  padding: 10px 16px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: linear-gradient(100deg, #7457ff, #c23fae);
  color: white;
  font: inherit;
  cursor: pointer;
}

.secondary,
.close-button {
  border-color: #49416d;
  background: #302b58;
}

.close-button {
  padding: 4px 12px;
  font-size: 22px;
}

button:hover:not(:disabled) {
  filter: brightness(1.15);
}

button:disabled {
  opacity: .45;
  cursor: not-allowed;
}

:focus-visible {
  outline: 2px solid #42d5e9;
  outline-offset: 3px;
}

.confirmation {
  color: #86dce7;
  font-size: 13px;
  line-height: 1.5;
}

.confirmation:empty {
  display: none;
}

@media (max-width: 600px) {
  .request-dialog {
    padding: 16px;
  }

  .actions > button {
    flex: 1;
  }
}
</style>