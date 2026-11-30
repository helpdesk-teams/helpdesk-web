<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Skeleton from 'primevue/skeleton'
import PageHeader from '@/components/common/PageHeader.vue'
import TicketBadges from '@/components/tickets/TicketBadges.vue'
import { assignTicket, getTickets } from '@/api/tickets.api'
import { ApiError } from '@/api/errors'
import { useDomainLabels } from '@/composables/useDomainLabels'
import { useFormattedDate } from '@/composables/useFormattedDate'
import { useSocket } from '@/composables/useSocket'
import { ROUTE_NAMES } from '@/router/types'
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_META,
  TICKET_STATUSES,
  type TicketPriority,
} from '@/utils/constants'
import type { Ticket } from '@/types'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { formatDate, formatRelativeTime } = useFormattedDate()
const { statusOptions, categoryOptions, priorityOptions } = useDomainLabels()
const { on } = useSocket()

const tickets = ref<Ticket[]>([])
const total = ref(0)
const loading = ref(true)
const error = ref('')
const takingId = ref('')

let requestId = 0

function queryString(key: string): string | undefined {
  const value = route.query[key]
  return typeof value === 'string' ? value : undefined
}

function asFilter<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
): T | undefined {
  return value && allowed.includes(value as T) ? (value as T) : undefined
}

const statusFilter = computed(() => asFilter(queryString('status'), TICKET_STATUSES))
const categoryFilter = computed(() => asFilter(queryString('category'), TICKET_CATEGORIES))
const priorityFilter = computed(() => asFilter(queryString('priority'), TICKET_PRIORITIES))
const hasFilters = computed(() =>
  Boolean(statusFilter.value || categoryFilter.value || priorityFilter.value),
)

const priorityWeight = (priority: TicketPriority | null) =>
  priority ? TICKET_PRIORITY_META[priority].weight : 0

async function load() {
  const id = ++requestId
  loading.value = true
  error.value = ''

  try {
    const result = await getTickets({
      status: statusFilter.value,
      category: categoryFilter.value,
      priority: priorityFilter.value,
      page: 1,
      limit: 100,
    })
    if (id !== requestId) return

    // The queue is urgent-first; the API only guarantees a date order
    tickets.value = [...result.items].sort(
      (a, b) =>
        priorityWeight(b.priority) - priorityWeight(a.priority) ||
        b.createdAt.localeCompare(a.createdAt),
    )
    total.value = result.total
  } catch (failure) {
    if (id !== requestId) return
    error.value = failure instanceof ApiError ? failure.message : t('errors.server')
  } finally {
    if (id === requestId) loading.value = false
  }
}

function setFilter(key: 'status' | 'category' | 'priority', value: string | null | undefined) {
  const query = { ...route.query }
  if (value) query[key] = value
  else delete query[key]
  router.replace({ query })
}

function clearFilters() {
  const query = { ...route.query }
  delete query.status
  delete query.category
  delete query.priority
  router.replace({ query })
}

const canTake = (ticket: Ticket) => ticket.status === 'open' && !ticket.assigneeId

async function take(ticket: Ticket) {
  if (takingId.value) return
  takingId.value = ticket.id
  error.value = ''

  try {
    const updated = await assignTicket(ticket.id)
    const index = tickets.value.findIndex((item) => item.id === updated.id)
    if (index !== -1) tickets.value[index] = updated
    await router.push({
      name: ROUTE_NAMES.operatorTicketDetail,
      params: { id: ticket.id },
    })
  } catch (failure) {
    error.value = failure instanceof ApiError ? failure.message : t('operator.queue.takeError')
  } finally {
    takingId.value = ''
  }
}

// A few events can arrive together (classification also changes the status);
// one reload per burst is enough.
let reloadTimer: ReturnType<typeof setTimeout> | null = null

function scheduleReload() {
  if (reloadTimer) clearTimeout(reloadTimer)
  reloadTimer = setTimeout(() => {
    reloadTimer = null
    load()
  }, 250)
}

on('ticket:created', scheduleReload)
on('ticket:classified', scheduleReload)
on('ticket:status_changed', scheduleReload)

onUnmounted(() => {
  if (reloadTimer) clearTimeout(reloadTimer)
})

watch([statusFilter, categoryFilter, priorityFilter], load, { immediate: true })
</script>

<template>
  <PageHeader
    :title="t('pages.operatorQueue')"
    :subtitle="total > 0 ? t('operator.queue.total', { count: total }) : undefined"
  >
    <template #actions>
      <Button
        :label="t('operator.queue.refresh')"
        icon="pi pi-refresh"
        severity="secondary"
        outlined
        :loading="loading"
        @click="load"
      />
    </template>
  </PageHeader>

  <!-- Filters: every change goes into the URL, so a refresh keeps them -->
  <section class="queue__filters" :aria-label="t('operator.queue.filters')">
    <div class="queue__filter">
      <label for="queue-status">{{ t('operator.queue.status') }}</label>
      <Select
        id="queue-status"
        :model-value="statusFilter ?? null"
        :options="statusOptions"
        option-label="label"
        option-value="value"
        :placeholder="t('operator.queue.allStatuses')"
        show-clear
        class="queue__select"
        @update:model-value="setFilter('status', $event)"
      />
    </div>

    <div class="queue__filter">
      <label for="queue-category">{{ t('operator.queue.category') }}</label>
      <Select
        id="queue-category"
        :model-value="categoryFilter ?? null"
        :options="categoryOptions"
        option-label="label"
        option-value="value"
        :placeholder="t('operator.queue.allCategories')"
        show-clear
        class="queue__select"
        @update:model-value="setFilter('category', $event)"
      />
    </div>

    <div class="queue__filter">
      <label for="queue-priority">{{ t('operator.queue.priority') }}</label>
      <Select
        id="queue-priority"
        :model-value="priorityFilter ?? null"
        :options="priorityOptions"
        option-label="label"
        option-value="value"
        :placeholder="t('operator.queue.allPriorities')"
        show-clear
        class="queue__select"
        @update:model-value="setFilter('priority', $event)"
      />
    </div>

    <div v-if="hasFilters" class="queue__filter queue__filter--action">
      <Button
        :label="t('operator.queue.clearFilters')"
        icon="pi pi-filter-slash"
        text
        severity="secondary"
        @click="clearFilters"
      />
    </div>
  </section>

  <Message v-if="error" severity="error" :closable="false" class="queue__error">
    <div class="queue__error-body">
      <span>{{ error }}</span>
      <Button
        :label="t('tickets.retry')"
        icon="pi pi-refresh"
        size="small"
        severity="secondary"
        outlined
        @click="load"
      />
    </div>
  </Message>

  <!-- First load / filter change: keep the page height stable -->
  <div v-if="loading && tickets.length === 0" class="queue__loading" :aria-busy="true">
    <Skeleton v-for="n in 6" :key="n" height="3.25rem" border-radius="8px" />
  </div>

  <div v-else-if="!loading && tickets.length === 0" class="queue__state">
    <i class="pi pi-inbox queue__state-icon" aria-hidden="true" />
    <h2 class="queue__state-title">
      {{ hasFilters ? t('operator.queue.emptyTitle') : t('operator.queue.emptyQueueTitle') }}
    </h2>
    <p class="queue__state-text">
      {{ hasFilters ? t('operator.queue.emptyHint') : t('operator.queue.emptyQueueHint') }}
    </p>
    <Button
      v-if="hasFilters"
      :label="t('operator.queue.clearFilters')"
      icon="pi pi-filter-slash"
      @click="clearFilters"
    />
  </div>

  <DataTable
    v-else
    :value="tickets"
    data-key="id"
    striped-rows
    size="small"
    responsive-layout="scroll"
    class="queue__table"
  >
    <Column :header="t('operator.queue.columns.ticket')" style="min-width: 300px">
      <template #body="{ data }">
        <div class="queue__ticket">
          <RouterLink
            class="queue__ticket-link"
            :to="{ name: ROUTE_NAMES.operatorTicketDetail, params: { id: data.id } }"
          >
            {{ data.title }}
          </RouterLink>
          <small class="queue__ticket-id">#{{ data.id.slice(-8) }}</small>
          <TicketBadges
            :status="data.status"
            :priority="data.priority"
            :category="data.category"
            class="queue__badges"
          />
        </div>
      </template>
    </Column>

    <Column :header="t('operator.queue.columns.created')" style="min-width: 120px">
      <template #body="{ data }">
        <time :datetime="data.createdAt" :title="formatDate(data.createdAt)">
          {{ formatRelativeTime(data.createdAt) }}
        </time>
      </template>
    </Column>

    <Column :header="t('operator.queue.columns.actions')" style="min-width: 160px">
      <template #body="{ data }">
        <div class="queue__actions">
          <Button
            v-if="canTake(data)"
            :label="takingId === data.id ? t('operator.queue.taking') : t('operator.queue.take')"
            icon="pi pi-hand-pointer"
            size="small"
            :loading="takingId === data.id"
            :disabled="Boolean(takingId)"
            @click="take(data)"
          />
          <RouterLink
            v-slot="{ navigate }"
            :to="{ name: ROUTE_NAMES.operatorTicketDetail, params: { id: data.id } }"
            custom
          >
            <Button
              :label="t('operator.queue.open')"
              icon="pi pi-arrow-right"
              size="small"
              text
              severity="secondary"
              @click="navigate"
            />
          </RouterLink>
        </div>
      </template>
    </Column>

    <template #empty>
      <div class="queue__state">
        <i class="pi pi-inbox queue__state-icon" aria-hidden="true" />
        <h2 class="queue__state-title">{{ t('operator.queue.emptyTitle') }}</h2>
        <p class="queue__state-text">{{ t('operator.queue.emptyHint') }}</p>
        <Button
          :label="t('operator.queue.clearFilters')"
          icon="pi pi-filter-slash"
          @click="clearFilters"
        />
      </div>
    </template>
  </DataTable>
</template>

<style scoped>
.queue__filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
  padding: 16px;
  background: var(--p-content-background);
  border: 1px solid var(--p-content-border-color);
  border-radius: var(--p-border-radius-xl, 12px);
}

.queue__filter {
  display: flex;
  flex: 1 1 180px;
  flex-direction: column;
  gap: 6px;
  min-width: 160px;
}

.queue__filter label {
  font-size: 0.8125rem;
  font-weight: 500;
}

.queue__filter--action {
  flex: 0 0 auto;
  justify-content: flex-end;
}

.queue__select {
  width: 100%;
}

.queue__error {
  margin-bottom: 12px;
}

.queue__error-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.queue__loading {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  background: var(--p-content-background);
  border: 1px solid var(--p-content-border-color);
  border-radius: var(--p-border-radius-xl, 12px);
}

.queue__table {
  overflow: hidden;
  border: 1px solid var(--p-content-border-color);
  border-radius: var(--p-border-radius-xl, 12px);
}

.queue__ticket {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.queue__ticket-link {
  overflow: hidden;
  color: var(--p-text-color);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-decoration: none;
}

.queue__ticket-link:hover {
  color: var(--p-primary-color);
}

.queue__ticket-id {
  color: var(--p-text-muted-color);
  font-size: 0.6875rem;
}

.queue__badges {
  margin-top: 4px;
}

.queue__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
}

.queue__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 56px 24px;
  text-align: center;
}

.queue__state-icon {
  color: var(--p-text-muted-color);
  font-size: 2rem;
}

.queue__state-title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
}

.queue__state-text {
  max-width: 420px;
  margin: 0 0 8px;
  color: var(--p-text-muted-color);
  line-height: 1.5;
}

@media (max-width: 640px) {
  .queue__filters {
    padding: 12px;
  }

  .queue__filter {
    flex-basis: 100%;
  }

  .queue__filter--action {
    justify-content: stretch;
  }
}
</style>
