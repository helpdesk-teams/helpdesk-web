<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute } from 'vue-router'
import Button from 'primevue/button'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import AiSuggestionPanel from '@/components/ai/AiSuggestionPanel.vue'
import CommentForm from '@/components/comments/CommentForm.vue'
import CommentThread from '@/components/comments/CommentThread.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import TicketBadges from '@/components/tickets/TicketBadges.vue'
import { addComment, assignTicket, changeTicketStatus, getTicket } from '@/api/tickets.api'
import { ApiError } from '@/api/errors'
import { useDomainLabels } from '@/composables/useDomainLabels'
import { useFormattedDate } from '@/composables/useFormattedDate'
import { useSocket } from '@/composables/useSocket'
import { ROUTE_NAMES } from '@/router/types'
import { useAuthStore } from '@/stores/auth'
import {
  TICKET_STATUS_TRANSITIONS,
  type TicketCategory,
  type TicketStatus,
} from '@/utils/constants'
import type { Comment, TicketWithComments } from '@/types'

// Shared by the client (/tickets/:id) and the operator (/operator/tickets/:id).
// The operator version will additionally show the AI panel (stage 5).
// `id` comes from the route thanks to `props: true` in routes.ts.
const props = defineProps<{
  id: string
}>()

const { t } = useI18n()
const route = useRoute()
const auth = useAuthStore()
const { formatDate } = useFormattedDate()
const { statusOptions } = useDomainLabels()
const { on } = useSocket()

const ticket = ref<TicketWithComments | null>(null)
const loading = ref(true)
const error = ref('')
const errorStatus = ref(0)
const actionError = ref('')
const actionSuccess = ref('')
const replyBody = ref('')
const sendingReply = ref(false)
const reopening = ref(false)
const changingStatus = ref(false)
const takingTicket = ref(false)
const commentForm = ref<InstanceType<typeof CommentForm> | null>(null)

let requestId = 0

const isOperatorView = computed(() => route.name === ROUTE_NAMES.operatorTicketDetail)
const backTarget = computed(() =>
  isOperatorView.value
    ? { name: ROUTE_NAMES.operatorQueue, label: t('tickets.backToQueue') }
    : { name: ROUTE_NAMES.clientTickets, label: t('tickets.backToList') },
)
const notFound = computed(() => errorStatus.value === 404)
const stateIcon = computed(() => (notFound.value ? 'pi pi-search' : 'pi pi-exclamation-circle'))
const canReopen = computed(
  () => ticket.value?.status === 'resolved' && auth.user?.role === 'client',
)

// Operators move a ticket only along the contract transitions. The AI owns
// `classifying → open`, so the UI never offers it.
const statusTransitions = computed(() => {
  if (!ticket.value || ticket.value.status === 'classifying') return []
  return TICKET_STATUS_TRANSITIONS[ticket.value.status]
})
const statusChoices = computed(() =>
  statusOptions.value.filter((option) => statusTransitions.value.includes(option.value)),
)
const canTake = computed(
  () => auth.isOperator && ticket.value?.status === 'open' && !ticket.value.assigneeId,
)

async function load() {
  const id = ++requestId
  loading.value = true
  error.value = ''
  errorStatus.value = 0

  try {
    const result = await getTicket(props.id)
    if (id !== requestId) return
    ticket.value = result
  } catch (failure) {
    if (id !== requestId) return
    ticket.value = null
    if (failure instanceof ApiError) {
      errorStatus.value = failure.status
      error.value = failure.status === 404 ? '' : failure.message
    } else {
      error.value = t('errors.server')
    }
  } finally {
    if (id === requestId) loading.value = false
  }
}

async function sendReply(payload: { body: string; isInternal: boolean }) {
  if (!ticket.value || sendingReply.value) return

  sendingReply.value = true
  actionError.value = ''
  actionSuccess.value = ''

  try {
    const comment = await addComment(ticket.value.id, {
      body: payload.body,
      isInternal: payload.isInternal,
    })
    ticket.value.comments.push(comment)
    // The contract: a client reply moves "waiting for client" back into work
    if (!auth.isOperator && !payload.isInternal && ticket.value.status === 'waiting_for_client') {
      ticket.value.status = 'in_progress'
    }
    ticket.value.updatedAt = new Date().toISOString()
    replyBody.value = ''
    commentForm.value?.reset()
  } catch (failure) {
    actionError.value = failure instanceof ApiError ? failure.message : t('errors.server')
  } finally {
    sendingReply.value = false
  }
}

async function reopen() {
  if (!ticket.value || reopening.value) return

  reopening.value = true
  actionError.value = ''
  actionSuccess.value = ''

  try {
    const updated = await changeTicketStatus(ticket.value.id, 'open')
    ticket.value.status = updated.status
    ticket.value.updatedAt = updated.updatedAt
    actionSuccess.value = t('tickets.reopened')
  } catch (failure) {
    actionError.value = failure instanceof ApiError ? failure.message : t('errors.server')
  } finally {
    reopening.value = false
  }
}

async function take() {
  if (!ticket.value || takingTicket.value) return

  takingTicket.value = true
  actionError.value = ''
  actionSuccess.value = ''

  try {
    const updated = await assignTicket(ticket.value.id)
    ticket.value.assigneeId = updated.assigneeId
    ticket.value.status = updated.status
    ticket.value.updatedAt = updated.updatedAt
    actionSuccess.value = t('operator.status.assigned')
  } catch (failure) {
    actionError.value = failure instanceof ApiError ? failure.message : t('errors.server')
  } finally {
    takingTicket.value = false
  }
}

async function changeStatus(next: TicketStatus | null) {
  if (!next || !ticket.value || changingStatus.value) return

  changingStatus.value = true
  actionError.value = ''
  actionSuccess.value = ''

  try {
    const updated = await changeTicketStatus(ticket.value.id, next)
    ticket.value.status = updated.status
    ticket.value.updatedAt = updated.updatedAt
    actionSuccess.value = t('operator.status.updated')
  } catch (failure) {
    actionError.value = failure instanceof ApiError ? failure.message : t('operator.status.error')
  } finally {
    changingStatus.value = false
  }
}

function onCategoryChanged(category: TicketCategory) {
  if (ticket.value) ticket.value.category = category
}

function onDraftUpdated(draft: string) {
  if (ticket.value) ticket.value.aiDraft = draft
}

function onReplied(comment: Comment) {
  if (!ticket.value) return
  ticket.value.comments.push(comment)
  ticket.value.updatedAt = new Date().toISOString()
}

// Keep an open page in sync with the server
on('ticket:classified', (event) => {
  if (!ticket.value || event.ticketId !== ticket.value.id) return
  ticket.value.category = event.category
  ticket.value.priority = event.priority
  ticket.value.aiConfidence = event.confidence
  ticket.value.aiDraft = event.draft
  if (event.status) ticket.value.status = event.status
  ticket.value.updatedAt = new Date().toISOString()
})

on('ticket:status_changed', (event) => {
  if (!ticket.value || event.ticketId !== ticket.value.id) return
  ticket.value.status = event.to
  ticket.value.updatedAt = new Date().toISOString()
})

on('ticket:replied', async (event) => {
  if (!ticket.value || event.ticketId !== ticket.value.id) return
  // Our own reply is already in the local thread
  if (event.authorId && event.authorId === auth.user?.id) return
  try {
    ticket.value = await getTicket(ticket.value.id)
  } catch {
    // A transient failure: the next load will catch up
  }
})

watch(() => props.id, load, { immediate: true })
</script>

<template>
  <div class="ticket-detail">
    <RouterLink class="ticket-detail__back" :to="{ name: backTarget.name }">
      <i class="pi pi-arrow-left" aria-hidden="true" />
      {{ backTarget.label }}
    </RouterLink>

    <!-- Loading -->
    <div v-if="loading" class="ticket-detail__loading">
      <Skeleton width="60%" height="2rem" />
      <Skeleton width="35%" height="1rem" />
      <div class="ticket-detail__loading-grid">
        <Skeleton height="10rem" border-radius="12px" />
        <Skeleton height="10rem" border-radius="12px" />
      </div>
    </div>

    <!-- Not found or request failed -->
    <div v-else-if="!ticket" class="ticket-detail__state" role="alert">
      <i class="ticket-detail__state-icon" :class="stateIcon" aria-hidden="true" />
      <h1 class="ticket-detail__state-title">
        {{ notFound ? t('tickets.notFoundTitle') : t('tickets.errorTitle') }}
      </h1>
      <p class="ticket-detail__state-text">
        {{ notFound ? t('tickets.notFoundHint') : error }}
      </p>
      <div class="ticket-detail__state-actions">
        <Button v-if="!notFound" :label="t('tickets.retry')" icon="pi pi-refresh" @click="load" />
        <RouterLink v-slot="{ navigate }" :to="{ name: backTarget.name }" custom>
          <Button
            :label="backTarget.label"
            icon="pi pi-arrow-left"
            severity="secondary"
            text
            @click="navigate"
          />
        </RouterLink>
      </div>
    </div>

    <!-- Data -->
    <template v-else>
      <PageHeader :title="ticket.title" :subtitle="t('tickets.idLabel', { id: ticket.id })" />

      <div class="ticket-detail__layout">
        <div class="ticket-detail__main">
          <Message v-if="actionSuccess" severity="success" :closable="false">
            {{ actionSuccess }}
          </Message>
          <Message v-if="actionError" severity="error" :closable="false">
            {{ actionError }}
          </Message>
          <Message
            v-if="ticket.status === 'classifying' && !isOperatorView"
            severity="info"
            icon="pi pi-spin pi-spinner"
            :closable="false"
          >
            {{ t('tickets.analyzingHint') }}
          </Message>

          <AiSuggestionPanel
            v-if="isOperatorView && auth.isOperator"
            :ticket="ticket"
            @category-changed="onCategoryChanged"
            @draft-updated="onDraftUpdated"
            @replied="onReplied"
          />

          <section class="ticket-detail__card">
            <h2 class="ticket-detail__card-title">{{ t('tickets.description') }}</h2>
            <p class="ticket-detail__description">{{ ticket.description }}</p>
          </section>

          <section class="ticket-detail__card">
            <h2 class="ticket-detail__card-title">{{ t('tickets.conversation') }}</h2>
            <CommentThread v-if="ticket.comments.length" :comments="ticket.comments" />
            <p v-else class="ticket-detail__empty">{{ t('tickets.noComments') }}</p>
          </section>

          <section class="ticket-detail__card">
            <template v-if="ticket.status === 'closed'">
              <Message severity="secondary" icon="pi pi-lock" :closable="false">
                {{ t('tickets.closedHint') }}
              </Message>
            </template>
            <CommentForm
              v-else
              ref="commentForm"
              v-model="replyBody"
              :allow-internal="isOperatorView && auth.isOperator"
              :submitting="sendingReply"
              @submit="sendReply"
            />
          </section>
        </div>

        <aside class="ticket-detail__aside">
          <section class="ticket-detail__card">
            <TicketBadges
              :status="ticket.status"
              :priority="ticket.priority"
              :category="ticket.category"
            />

            <div v-if="isOperatorView && auth.isOperator" class="ticket-detail__assignee">
              <span class="ticket-detail__meta-label">
                {{ t('operator.queue.columns.assignee') }}
              </span>
              <Tag
                v-if="ticket.assigneeId === auth.user?.id"
                :value="t('operator.queue.mine')"
                severity="success"
              />
              <Tag
                v-else-if="ticket.assigneeId"
                :value="t('operator.queue.assigned')"
                severity="secondary"
              />
              <span v-else class="ticket-detail__hint">
                {{ t('operator.queue.unassigned') }}
              </span>
            </div>

            <div v-if="isOperatorView && auth.isOperator" class="ticket-detail__operator">
              <Button
                v-if="canTake"
                :label="takingTicket ? t('operator.status.taking') : t('operator.status.take')"
                icon="pi pi-hand-pointer"
                class="ticket-detail__reopen"
                :loading="takingTicket"
                @click="take"
              />

              <div v-if="statusChoices.length" class="ticket-detail__status">
                <label class="ticket-detail__meta-label" for="ticket-status">
                  {{ t('operator.status.title') }}
                </label>
                <Select
                  id="ticket-status"
                  :model-value="null"
                  :options="statusChoices"
                  option-label="label"
                  option-value="value"
                  :placeholder="t('operator.status.choose')"
                  :loading="changingStatus"
                  :disabled="changingStatus"
                  class="ticket-detail__status-select"
                  @update:model-value="changeStatus"
                />
              </div>
              <p v-else class="ticket-detail__hint">
                {{ t('operator.status.noTransitions') }}
              </p>
            </div>

            <dl class="ticket-detail__dates">
              <div>
                <dt>{{ t('tickets.createdAtLabel') }}</dt>
                <dd>{{ formatDate(ticket.createdAt) }}</dd>
              </div>
              <div>
                <dt>{{ t('tickets.updatedAtLabel') }}</dt>
                <dd>{{ formatDate(ticket.updatedAt) }}</dd>
              </div>
            </dl>

            <Button
              v-if="canReopen"
              :label="t('tickets.reopen')"
              icon="pi pi-refresh"
              severity="secondary"
              outlined
              class="ticket-detail__reopen"
              :loading="reopening"
              @click="reopen"
            />
          </section>
        </aside>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ticket-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.ticket-detail__back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  align-self: flex-start;
  color: var(--p-text-muted-color);
  font-size: 0.875rem;
  text-decoration: none;
}

.ticket-detail__back:hover {
  color: var(--p-primary-color);
}

.ticket-detail__loading {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ticket-detail__loading-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 16px;
  margin-top: 12px;
}

.ticket-detail__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 20px;
  align-items: start;
}

.ticket-detail__main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.ticket-detail__aside {
  position: sticky;
  top: 16px;
}

.ticket-detail__card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
  background: var(--p-content-background);
  border: 1px solid var(--p-content-border-color);
  border-radius: var(--p-border-radius-xl, 12px);
}

.ticket-detail__card-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.ticket-detail__description {
  margin: 0;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.ticket-detail__empty {
  margin: 0;
  color: var(--p-text-muted-color);
  font-size: 0.875rem;
}

.ticket-detail__assignee {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--p-content-border-color);
}

.ticket-detail__meta-label {
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
  font-weight: 500;
}

.ticket-detail__operator {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--p-content-border-color);
}

.ticket-detail__status {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ticket-detail__status-select {
  width: 100%;
}

.ticket-detail__hint {
  margin: 0;
  color: var(--p-text-muted-color);
  font-size: 0.8125rem;
  line-height: 1.4;
}

.ticket-detail__dates {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding-top: 12px;
  border-top: 1px solid var(--p-content-border-color);
}

.ticket-detail__dates div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ticket-detail__dates dt {
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
}

.ticket-detail__dates dd {
  margin: 0;
  font-size: 0.875rem;
}

.ticket-detail__reopen {
  width: 100%;
}

.ticket-detail__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 72px 24px;
  text-align: center;
  background: var(--p-content-background);
  border: 1px dashed var(--p-content-border-color);
  border-radius: var(--p-border-radius-xl, 12px);
}

.ticket-detail__state-icon {
  color: var(--p-text-muted-color);
  font-size: 2rem;
}

.ticket-detail__state-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
}

.ticket-detail__state-text {
  max-width: 420px;
  margin: 0 0 8px;
  color: var(--p-text-muted-color);
  line-height: 1.5;
}

.ticket-detail__state-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

@media (max-width: 900px) {
  .ticket-detail__layout {
    grid-template-columns: 1fr;
  }

  .ticket-detail__aside {
    position: static;
    order: -1;
  }

  .ticket-detail__loading-grid {
    grid-template-columns: 1fr;
  }
}
</style>
