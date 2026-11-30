<script setup lang="ts">
import { computed } from 'vue'
import Tag from 'primevue/tag'
import { useDomainLabels } from '@/composables/useDomainLabels'
import {
  TICKET_CATEGORY_META,
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from '@/utils/constants'

const props = defineProps<{
  status: TicketStatus
  priority?: TicketPriority | null
  category?: TicketCategory | null
}>()

const { statusLabel, priorityLabel, categoryLabel } = useDomainLabels()

const statusMeta = computed(() => TICKET_STATUS_META[props.status])
const priorityMeta = computed(() => (props.priority ? TICKET_PRIORITY_META[props.priority] : null))
const categoryMeta = computed(() => (props.category ? TICKET_CATEGORY_META[props.category] : null))
</script>

<template>
  <div class="ticket-badges">
    <Tag
      :value="statusLabel(status)"
      :severity="statusMeta.severity"
      :icon="statusMeta.icon"
      class="ticket-badges__tag"
    />
    <Tag
      v-if="priority && priorityMeta"
      :value="priorityLabel(priority)"
      :severity="priorityMeta.severity"
      :icon="priorityMeta.icon"
      class="ticket-badges__tag"
    />
    <Tag
      v-if="category && categoryMeta"
      :value="categoryLabel(category)"
      :severity="categoryMeta.severity"
      :icon="categoryMeta.icon"
      class="ticket-badges__tag"
    />
  </div>
</template>

<style scoped>
.ticket-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.ticket-badges__tag {
  font-size: 0.75rem;
}
</style>
