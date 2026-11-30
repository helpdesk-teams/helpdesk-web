<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Button from 'primevue/button'
import Textarea from 'primevue/textarea'

const MAX_LENGTH = 5000

const props = defineProps<{
  modelValue: string
  submitting?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  submit: []
}>()

const { t } = useI18n()
const error = ref('')

const currentLength = computed(() => props.modelValue.length)

function onInput(value: string) {
  error.value = ''
  emit('update:modelValue', value)
}

function submit() {
  const text = props.modelValue.trim()
  if (!text) {
    error.value = t('tickets.replyValidation.required')
    return
  }
  if (text.length > MAX_LENGTH) {
    error.value = t('tickets.replyValidation.max', { max: MAX_LENGTH })
    return
  }
  error.value = ''
  emit('submit')
}
</script>

<template>
  <form class="comment-form" novalidate @submit.prevent="submit">
    <label class="comment-form__label" for="comment-body">{{ t('tickets.replyLabel') }}</label>

    <Textarea
      id="comment-body"
      :model-value="modelValue"
      :placeholder="t('tickets.replyPlaceholder')"
      :invalid="Boolean(error)"
      :maxlength="MAX_LENGTH"
      rows="3"
      auto-resize
      class="comment-form__input"
      :aria-describedby="error ? 'comment-body-error' : undefined"
      @update:model-value="onInput"
    />

    <div class="comment-form__footer">
      <small v-if="error" id="comment-body-error" class="comment-form__error">{{ error }}</small>
      <small v-else class="comment-form__counter"> {{ currentLength }} / {{ MAX_LENGTH }} </small>

      <Button
        type="submit"
        :label="submitting ? t('tickets.sending') : t('tickets.send')"
        icon="pi pi-send"
        :loading="submitting"
      />
    </div>
  </form>
</template>

<style scoped>
.comment-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.comment-form__label {
  font-size: 0.875rem;
  font-weight: 600;
}

.comment-form__input {
  width: 100%;
  resize: vertical;
}

.comment-form__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.comment-form__counter {
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
}

.comment-form__error {
  color: var(--p-form-field-invalid-border-color, #d32f2f);
  font-size: 0.8125rem;
}
</style>
