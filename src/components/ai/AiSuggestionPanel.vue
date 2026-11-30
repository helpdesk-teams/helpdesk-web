<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import { changeTicketCategory } from '@/api/tickets.api'
import { regenerateDraft } from '@/api/ai.api'
import { addComment } from '@/api/tickets.api'
import { ApiError } from '@/api/errors'
import { useDomainLabels } from '@/composables/useDomainLabels'
import { TICKET_CATEGORY_META, TICKET_PRIORITY_META, type TicketCategory } from '@/utils/constants'
import type { Comment, TicketWithComments } from '@/types'

const MAX_DRAFT_LENGTH = 5000

const props = defineProps<{
  ticket: TicketWithComments
}>()

const emit = defineEmits<{
  'category-changed': [category: TicketCategory]
  'draft-updated': [draft: string]
  replied: [comment: Comment]
}>()

const { t } = useI18n()
const { categoryLabel, priorityLabel, categoryOptions } = useDomainLabels()

const draft = ref(props.ticket.aiDraft ?? '')
const selectedCategory = ref<TicketCategory | null>(props.ticket.category)
const sending = ref(false)
const regenerating = ref(false)
const savingCategory = ref(false)
const success = ref('')
const error = ref('')

const aiReady = computed(() => props.ticket.category !== null && props.ticket.priority !== null)
const confidencePercent = computed(() =>
  props.ticket.aiConfidence === null ? null : Math.round(props.ticket.aiConfidence * 100),
)
const confidenceSeverity = computed(() => {
  const value = confidencePercent.value
  if (value === null) return 'secondary'
  if (value >= 80) return 'success'
  if (value >= 50) return 'warn'
  return 'danger'
})

const categoryMeta = computed(() =>
  props.ticket.category ? TICKET_CATEGORY_META[props.ticket.category] : null,
)
const priorityMeta = computed(() =>
  props.ticket.priority ? TICKET_PRIORITY_META[props.ticket.priority] : null,
)

// The parent may change the ticket after a reload or another action
watch(
  () => props.ticket.aiDraft,
  (value) => {
    if (value !== null) draft.value = value
  },
)
watch(
  () => props.ticket.category,
  (value) => {
    selectedCategory.value = value
  },
)

function clearMessages() {
  success.value = ''
  error.value = ''
}

function failureMessage(failure: unknown, fallbackKey: string) {
  return failure instanceof ApiError ? failure.message : t(fallbackKey)
}

async function onCategoryChange(value: TicketCategory) {
  if (!aiReady.value || value === props.ticket.category) return

  const previous = props.ticket.category
  clearMessages()
  savingCategory.value = true

  try {
    const updated = await changeTicketCategory(props.ticket.id, value)
    if (updated.category) emit('category-changed', updated.category)
    success.value = t('operator.ai.categoryUpdated')
  } catch (failure) {
    selectedCategory.value = previous
    error.value = failureMessage(failure, 'operator.ai.categoryError')
  } finally {
    savingCategory.value = false
  }
}

async function regenerate() {
  clearMessages()
  regenerating.value = true

  try {
    const nextDraft = await regenerateDraft(props.ticket.id)
    draft.value = nextDraft
    emit('draft-updated', nextDraft)
  } catch (failure) {
    error.value = failureMessage(failure, 'operator.ai.draftError')
  } finally {
    regenerating.value = false
  }
}

async function sendReply() {
  const body = draft.value.trim()
  if (!body || sending.value) return

  clearMessages()
  sending.value = true

  try {
    const comment = await addComment(props.ticket.id, { body })
    emit('replied', comment)
    emit('draft-updated', '')
    draft.value = ''
    success.value = t('operator.ai.replySent')
  } catch (failure) {
    error.value = failureMessage(failure, 'operator.ai.replyError')
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section class="ai-panel">
    <header class="ai-panel__header">
      <h2 class="ai-panel__title">
        <i class="pi pi-sparkles" aria-hidden="true" />
        {{ t('operator.ai.title') }}
      </h2>
    </header>

    <Message v-if="!aiReady" severity="info" icon="pi pi-spin pi-spinner" :closable="false">
      {{ t('operator.ai.notReady') }}
    </Message>

    <template v-else>
      <div class="ai-panel__meta">
        <div class="ai-panel__meta-item">
          <span class="ai-panel__meta-label">{{ t('operator.ai.category') }}</span>
          <Tag
            v-if="ticket.category && categoryMeta"
            :value="categoryLabel(ticket.category)"
            :severity="categoryMeta.severity"
            :icon="categoryMeta.icon"
          />
        </div>

        <div class="ai-panel__meta-item">
          <span class="ai-panel__meta-label">{{ t('operator.ai.priority') }}</span>
          <Tag
            v-if="ticket.priority && priorityMeta"
            :value="priorityLabel(ticket.priority)"
            :severity="priorityMeta.severity"
            :icon="priorityMeta.icon"
          />
        </div>

        <div v-if="confidencePercent !== null" class="ai-panel__confidence">
          <div class="ai-panel__confidence-header">
            <span class="ai-panel__meta-label">{{ t('operator.ai.confidence') }}</span>
            <span class="ai-panel__confidence-value">{{ confidencePercent }}%</span>
          </div>
          <ProgressBar
            :value="confidencePercent"
            :show-value="false"
            :class="`ai-panel__progress is-${confidenceSeverity}`"
          />
          <small v-if="confidencePercent < 50" class="ai-panel__low-confidence">
            {{ t('operator.ai.lowConfidence') }}
          </small>
        </div>
      </div>

      <div class="ai-panel__field">
        <label class="ai-panel__label" for="ai-category">
          {{ t('operator.ai.fixCategory') }}
        </label>
        <Select
          id="ai-category"
          v-model="selectedCategory"
          :options="categoryOptions"
          option-label="label"
          option-value="value"
          :disabled="savingCategory"
          :loading="savingCategory"
          @update:model-value="onCategoryChange"
        />
      </div>

      <div class="ai-panel__field">
        <div class="ai-panel__label-row">
          <label class="ai-panel__label" for="ai-draft">
            {{ t('operator.ai.draft') }}
          </label>
          <span class="ai-panel__counter">{{ draft.length }} / {{ MAX_DRAFT_LENGTH }}</span>
        </div>
        <Textarea
          id="ai-draft"
          v-model="draft"
          :placeholder="t('operator.ai.emptyDraft')"
          :maxlength="MAX_DRAFT_LENGTH"
          rows="8"
          auto-resize
          class="ai-panel__textarea"
        />
      </div>

      <div class="ai-panel__actions">
        <Button
          :label="regenerating ? t('operator.ai.regenerating') : t('operator.ai.regenerate')"
          icon="pi pi-refresh"
          severity="secondary"
          outlined
          :loading="regenerating"
          @click="regenerate"
        />
        <Button
          :label="t('operator.ai.sendReply')"
          icon="pi pi-send"
          :loading="sending"
          :disabled="!draft.trim() || ticket.status === 'closed'"
          @click="sendReply"
        />
      </div>
    </template>

    <Message v-if="success" severity="success" :closable="false">{{ success }}</Message>
    <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
  </section>
</template>

<style scoped>
.ai-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  background: linear-gradient(135deg, var(--p-primary-50) 0%, var(--p-content-background) 55%);
  border: 1px solid var(--p-primary-200);
  border-radius: var(--p-border-radius-xl, 12px);
}

.ai-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.ai-panel__title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.ai-panel__title i {
  color: var(--p-primary-color);
}

.ai-panel__meta {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ai-panel__meta-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.ai-panel__meta-label {
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
  font-weight: 500;
}

.ai-panel__confidence {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ai-panel__confidence-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.ai-panel__confidence-value {
  font-size: 0.875rem;
  font-weight: 600;
}

.ai-panel__progress {
  height: 8px;
}

.ai-panel__progress.is-success :deep(.p-progressbar-value) {
  background: var(--p-green-500);
}

.ai-panel__progress.is-warn :deep(.p-progressbar-value) {
  background: var(--p-amber-500);
}

.ai-panel__progress.is-danger :deep(.p-progressbar-value) {
  background: var(--p-red-500);
}

.ai-panel__low-confidence {
  color: var(--p-amber-700);
  font-size: 0.75rem;
}

.ai-panel__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ai-panel__label-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.ai-panel__label {
  font-size: 0.875rem;
  font-weight: 500;
}

.ai-panel__counter {
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.ai-panel__field :deep(.p-select),
.ai-panel__textarea {
  width: 100%;
}

.ai-panel__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

@media (max-width: 640px) {
  .ai-panel {
    padding: 16px;
  }

  .ai-panel__actions {
    flex-direction: column-reverse;
    align-items: stretch;
  }
}
</style>
