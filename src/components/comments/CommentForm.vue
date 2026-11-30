<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Textarea from 'primevue/textarea'

const MAX_LENGTH = 5000

const props = defineProps<{
  modelValue: string
  submitting?: boolean
  /** Operators can post a note that the client never sees */
  allowInternal?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  submit: [payload: { body: string; isInternal: boolean }]
}>()

const { t } = useI18n()
const error = ref('')
const isInternal = ref(false)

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
  emit('submit', { body: text, isInternal: props.allowInternal === true && isInternal.value })
}

/** The parent calls this after the comment is saved */
function reset() {
  isInternal.value = false
  error.value = ''
}

defineExpose({ reset })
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

    <div v-if="allowInternal" class="comment-form__internal">
      <Checkbox v-model="isInternal" binary input-id="comment-internal" />
      <div>
        <label class="comment-form__internal-label" for="comment-internal">
          {{ t('operator.internal.label') }}
        </label>
        <p class="comment-form__internal-hint">{{ t('operator.internal.hint') }}</p>
      </div>
    </div>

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

.comment-form__internal {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  background: var(--p-surface-50);
  border: 1px dashed var(--p-content-border-color);
  border-radius: 8px;
}

.comment-form__internal-label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
}

.comment-form__internal-hint {
  margin: 2px 0 0;
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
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
