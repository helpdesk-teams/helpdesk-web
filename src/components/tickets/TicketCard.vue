<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import TicketBadges from './TicketBadges.vue'
import { useFormattedDate } from '@/composables/useFormattedDate'
import type { Ticket } from '@/types'

const props = defineProps<{
  ticket: Ticket
  to: RouteLocationRaw
}>()

const { formatDate, formatRelativeTime } = useFormattedDate()

const created = computed(() => formatDate(props.ticket.createdAt))
const createdRelative = computed(() => formatRelativeTime(props.ticket.createdAt))
</script>

<template>
  <article class="ticket-card">
    <TicketBadges :status="ticket.status" :priority="ticket.priority" :category="ticket.category" />

    <h2 class="ticket-card__title">
      <RouterLink :to="to">{{ ticket.title }}</RouterLink>
    </h2>

    <p class="ticket-card__description">{{ ticket.description }}</p>

    <footer class="ticket-card__footer">
      <span class="ticket-card__id" :title="ticket.id">#{{ ticket.id.slice(-8) }}</span>
      <time :datetime="ticket.createdAt" :title="created">{{ createdRelative }}</time>
    </footer>
  </article>
</template>

<style scoped>
.ticket-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  padding: 20px;
  background: var(--p-content-background);
  border: 1px solid var(--p-content-border-color);
  border-radius: var(--p-border-radius-xl, 12px);
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;
}

.ticket-card:hover {
  border-color: var(--p-primary-color);
  box-shadow: 0 4px 16px rgb(0 0 0 / 6%);
}

.ticket-card__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.35;
}

.ticket-card__title a {
  color: var(--p-text-color);
  text-decoration: none;
}

.ticket-card__title a:hover {
  color: var(--p-primary-color);
}

/* Two lines maximum, so cards in one row keep a similar height */
.ticket-card__description {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: var(--p-text-muted-color);
  font-size: 0.875rem;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.ticket-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
  padding-top: 4px;
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
}

.ticket-card__id {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}
</style>
