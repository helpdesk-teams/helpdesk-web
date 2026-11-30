<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import Button from 'primevue/button'
import Paginator from 'primevue/paginator'
import Skeleton from 'primevue/skeleton'
import PageHeader from '@/components/common/PageHeader.vue'
import TicketCard from '@/components/tickets/TicketCard.vue'
import { getTickets } from '@/api/tickets.api'
import { ApiError } from '@/api/errors'
import { useSocket } from '@/composables/useSocket'
import { ROUTE_NAMES } from '@/router/types'
import type { Ticket } from '@/types'

const PAGE_SIZE = 6

const { t } = useI18n()
const { on } = useSocket()

const tickets = ref<Ticket[]>([])
const total = ref(0)
const page = ref(1)
const loading = ref(true)
const error = ref('')

// Ignore a slower response from a page the user already left
let requestId = 0

async function load() {
  const id = ++requestId
  loading.value = true
  error.value = ''

  try {
    const result = await getTickets({ page: page.value, limit: PAGE_SIZE })
    if (id !== requestId) return
    tickets.value = result.items
    total.value = result.total
  } catch (failure) {
    if (id !== requestId) return
    error.value = failure instanceof ApiError ? failure.message : t('errors.server')
  } finally {
    if (id === requestId) loading.value = false
  }
}

function onPage(event: { page: number }) {
  page.value = event.page + 1
  load()
}

on('ticket:classified', (event) => {
  const item = tickets.value.find((ticket) => ticket.id === event.ticketId)
  if (!item) return
  item.category = event.category
  item.priority = event.priority
  item.aiConfidence = event.confidence
  item.aiDraft = event.draft
  if (event.status) item.status = event.status
})

on('ticket:status_changed', (event) => {
  const item = tickets.value.find((ticket) => ticket.id === event.ticketId)
  if (item) item.status = event.to
})

onMounted(load)
</script>

<template>
  <PageHeader :title="t('pages.clientTickets')">
    <template #actions>
      <RouterLink v-slot="{ navigate }" :to="{ name: ROUTE_NAMES.clientTicketNew }" custom>
        <Button :label="t('tickets.newTicket')" icon="pi pi-plus" @click="navigate" />
      </RouterLink>
    </template>
  </PageHeader>

  <div class="ticket-list" :aria-busy="loading">
    <!-- Loading: card-shaped skeletons, so the layout does not jump -->
    <div v-if="loading" class="ticket-list__grid">
      <div v-for="n in PAGE_SIZE" :key="n" class="ticket-list__skeleton">
        <div class="ticket-list__skeleton-badges">
          <Skeleton width="5rem" height="1.25rem" border-radius="999px" />
          <Skeleton width="4rem" height="1.25rem" border-radius="999px" />
        </div>
        <Skeleton width="85%" height="1.1rem" />
        <Skeleton width="100%" height="0.8rem" />
        <Skeleton width="70%" height="0.8rem" />
        <Skeleton width="30%" height="0.7rem" />
      </div>
    </div>

    <!-- Error: the message is readable and retry is one click away -->
    <div v-else-if="error" class="ticket-list__state" role="alert">
      <i class="pi pi-exclamation-circle ticket-list__state-icon" aria-hidden="true" />
      <h2 class="ticket-list__state-title">{{ t('tickets.errorTitle') }}</h2>
      <p class="ticket-list__state-text">{{ error }}</p>
      <Button :label="t('tickets.retry')" icon="pi pi-refresh" @click="load" />
    </div>

    <!-- Empty: explain what to do next instead of showing a blank page -->
    <div v-else-if="tickets.length === 0" class="ticket-list__state">
      <i class="pi pi-inbox ticket-list__state-icon" aria-hidden="true" />
      <h2 class="ticket-list__state-title">{{ t('tickets.emptyTitle') }}</h2>
      <p class="ticket-list__state-text">{{ t('tickets.emptyHint') }}</p>
      <RouterLink v-slot="{ navigate }" :to="{ name: ROUTE_NAMES.clientTicketNew }" custom>
        <Button :label="t('tickets.newTicket')" icon="pi pi-plus" @click="navigate" />
      </RouterLink>
    </div>

    <!-- Data -->
    <template v-else>
      <div class="ticket-list__grid">
        <TicketCard
          v-for="ticket in tickets"
          :key="ticket.id"
          :ticket="ticket"
          :to="{ name: ROUTE_NAMES.clientTicketDetail, params: { id: ticket.id } }"
        />
      </div>

      <Paginator
        v-if="total > PAGE_SIZE"
        :rows="PAGE_SIZE"
        :total-records="total"
        :first="(page - 1) * PAGE_SIZE"
        class="ticket-list__pagination"
        @page="onPage"
      />
    </template>
  </div>
</template>

<style scoped>
.ticket-list {
  min-height: 240px;
}

.ticket-list__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.ticket-list__skeleton {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  background: var(--p-content-background);
  border: 1px solid var(--p-content-border-color);
  border-radius: var(--p-border-radius-xl, 12px);
}

.ticket-list__skeleton-badges {
  display: flex;
  gap: 6px;
}

.ticket-list__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 56px 24px;
  text-align: center;
  background: var(--p-content-background);
  border: 1px dashed var(--p-content-border-color);
  border-radius: var(--p-border-radius-xl, 12px);
}

.ticket-list__state-icon {
  margin-bottom: 4px;
  color: var(--p-text-muted-color);
  font-size: 2rem;
}

.ticket-list__state-title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
}

.ticket-list__state-text {
  max-width: 420px;
  margin: 0 0 8px;
  color: var(--p-text-muted-color);
  line-height: 1.5;
}

.ticket-list__pagination {
  margin-top: 24px;
  background: transparent;
  border: none;
}

@media (max-width: 640px) {
  .ticket-list__grid {
    grid-template-columns: 1fr;
  }

  .ticket-list__state {
    padding: 40px 16px;
  }
}
</style>
