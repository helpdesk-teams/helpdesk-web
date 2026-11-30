<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Textarea from 'primevue/textarea'
import PageHeader from '@/components/common/PageHeader.vue'
import { createTicket } from '@/api/tickets.api'
import { ApiError } from '@/api/errors'
import { ROUTE_NAMES } from '@/router/types'

const MIN_TITLE = 5
const MAX_TITLE = 120
const MIN_DESCRIPTION = 10
const MAX_DESCRIPTION = 5000

const { t } = useI18n()
const router = useRouter()

const form = reactive({ title: '', description: '' })
const fieldErrors = reactive({ title: '', description: '' })
const serverError = ref('')
const submitting = ref(false)

function validateTitle(value: string) {
  if (!value) return t('tickets.form.validation.titleRequired')
  if (value.length < MIN_TITLE) return t('tickets.form.validation.titleMin', { min: MIN_TITLE })
  if (value.length > MAX_TITLE) return t('tickets.form.validation.titleMax', { max: MAX_TITLE })
  return ''
}

function validateDescription(value: string) {
  if (!value) return t('tickets.form.validation.descriptionRequired')
  if (value.length < MIN_DESCRIPTION) {
    return t('tickets.form.validation.descriptionMin', { min: MIN_DESCRIPTION })
  }
  if (value.length > MAX_DESCRIPTION) {
    return t('tickets.form.validation.descriptionMax', { max: MAX_DESCRIPTION })
  }
  return ''
}

function validate() {
  fieldErrors.title = validateTitle(form.title.trim())
  fieldErrors.description = validateDescription(form.description.trim())
  return !fieldErrors.title && !fieldErrors.description
}

async function submit() {
  serverError.value = ''
  if (!validate()) return

  submitting.value = true
  try {
    const ticket = await createTicket({
      title: form.title.trim(),
      description: form.description.trim(),
    })
    await router.push({ name: ROUTE_NAMES.clientTicketDetail, params: { id: ticket.id } })
  } catch (error) {
    if (error instanceof ApiError) {
      serverError.value = error.message
      if (error.fieldErrors.title) fieldErrors.title = error.fieldErrors.title
      if (error.fieldErrors.description) fieldErrors.description = error.fieldErrors.description
    } else {
      serverError.value = t('errors.server')
    }
  } finally {
    submitting.value = false
  }
}

function cancel() {
  router.push({ name: ROUTE_NAMES.clientTickets })
}
</script>

<template>
  <PageHeader :title="t('pages.clientTicketNew')" />

  <section class="ticket-create">
    <Message v-if="serverError" severity="error" :closable="false">
      {{ serverError }}
    </Message>

    <form class="ticket-create__form" novalidate @submit.prevent="submit">
      <div class="ticket-create__field">
        <div class="ticket-create__label-row">
          <label for="ticket-title">{{ t('tickets.form.title') }}</label>
          <span class="ticket-create__counter">{{ form.title.length }} / {{ MAX_TITLE }}</span>
        </div>
        <InputText
          id="ticket-title"
          v-model="form.title"
          :placeholder="t('tickets.form.titlePlaceholder')"
          :invalid="Boolean(fieldErrors.title)"
          :maxlength="MAX_TITLE"
          :aria-describedby="fieldErrors.title ? 'ticket-title-error' : 'ticket-title-hint'"
        />
        <small v-if="fieldErrors.title" id="ticket-title-error" class="ticket-create__error">
          {{ fieldErrors.title }}
        </small>
        <small v-else id="ticket-title-hint" class="ticket-create__hint">
          {{ t('tickets.form.titleHint') }}
        </small>
      </div>

      <div class="ticket-create__field">
        <div class="ticket-create__label-row">
          <label for="ticket-description">{{ t('tickets.form.description') }}</label>
          <span class="ticket-create__counter">
            {{ form.description.length }} / {{ MAX_DESCRIPTION }}
          </span>
        </div>
        <Textarea
          id="ticket-description"
          v-model="form.description"
          :placeholder="t('tickets.form.descriptionPlaceholder')"
          :invalid="Boolean(fieldErrors.description)"
          :maxlength="MAX_DESCRIPTION"
          rows="8"
          auto-resize
          :aria-describedby="
            fieldErrors.description ? 'ticket-description-error' : 'ticket-description-hint'
          "
        />
        <small
          v-if="fieldErrors.description"
          id="ticket-description-error"
          class="ticket-create__error"
        >
          {{ fieldErrors.description }}
        </small>
        <small v-else id="ticket-description-hint" class="ticket-create__hint">
          {{ t('tickets.form.descriptionHint') }}
        </small>
      </div>

      <div class="ticket-create__actions">
        <Button
          type="button"
          :label="t('tickets.form.cancel')"
          icon="pi pi-arrow-left"
          severity="secondary"
          text
          @click="cancel"
        />
        <Button
          type="submit"
          :label="t('tickets.form.submit')"
          icon="pi pi-send"
          :loading="submitting"
        />
      </div>
    </form>
  </section>
</template>

<style scoped>
.ticket-create {
  max-width: 760px;
}

.ticket-create__form {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px;
  background: var(--p-content-background);
  border: 1px solid var(--p-content-border-color);
  border-radius: var(--p-border-radius-xl, 12px);
}

.ticket-create__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ticket-create__label-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.ticket-create__label-row label {
  font-size: 0.875rem;
  font-weight: 600;
}

.ticket-create__counter {
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.ticket-create__field :deep(.p-inputtext),
.ticket-create__field :deep(.p-textarea) {
  width: 100%;
}

.ticket-create__hint {
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
}

.ticket-create__error {
  color: var(--p-form-field-invalid-border-color, #d32f2f);
  font-size: 0.8125rem;
}

.ticket-create__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 4px;
}

@media (max-width: 640px) {
  .ticket-create__form {
    padding: 16px;
  }

  .ticket-create__actions {
    flex-direction: column-reverse;
    align-items: stretch;
  }
}
</style>
