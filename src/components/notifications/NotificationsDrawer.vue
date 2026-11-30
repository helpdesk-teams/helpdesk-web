<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import Tag from 'primevue/tag'
import { useFormattedDate } from '@/composables/useFormattedDate'
import { useNotificationText } from '@/composables/useNotificationText'
import { ROUTE_NAMES } from '@/router/types'
import { useAuthStore } from '@/stores/auth'
import { useNotificationsStore, type AppNotification } from '@/stores/notifications'

const visible = defineModel<boolean>('visible', { required: true })

const { t } = useI18n()
const router = useRouter()
const auth = useAuthStore()
const notifications = useNotificationsStore()
const { describe } = useNotificationText()
const { formatRelativeTime } = useFormattedDate()

function open(notification: AppNotification) {
  notifications.markRead(notification.id)
  visible.value = false
  router.push({
    name: auth.isOperator ? ROUTE_NAMES.operatorTicketDetail : ROUTE_NAMES.clientTicketDetail,
    params: { id: notification.ticketId },
  })
}
</script>

<template>
  <Drawer
    v-model:visible="visible"
    position="right"
    class="notifications"
    :style="{ width: '380px', maxWidth: '100vw' }"
  >
    <template #header>
      <div class="notifications__header">
        <span class="notifications__title">{{ t('notifications.title') }}</span>
        <Tag
          v-if="notifications.unreadCount > 0"
          :value="String(notifications.unreadCount)"
          severity="danger"
        />
        <Button
          v-if="notifications.unreadCount > 0"
          :label="t('notifications.markAllRead')"
          text
          size="small"
          @click="notifications.markAllRead()"
        />
      </div>
    </template>

    <div v-if="notifications.items.length === 0" class="notifications__empty">
      <i class="pi pi-bell-slash" aria-hidden="true" />
      <p>{{ t('notifications.empty') }}</p>
    </div>

    <ul v-else class="notifications__list">
      <li v-for="item in notifications.items" :key="item.id">
        <button
          type="button"
          class="notifications__item"
          :class="{ 'is-unread': !item.read }"
          @click="open(item)"
        >
          <span
            class="notifications__dot"
            :class="{ 'is-unread': !item.read }"
            aria-hidden="true"
          />
          <span class="notifications__body">
            <span class="notifications__item-title">{{ describe(item).title }}</span>
            <span class="notifications__message">{{ describe(item).message }}</span>
            <time class="notifications__time" :datetime="item.createdAt">
              {{ formatRelativeTime(item.createdAt) }}
            </time>
          </span>
        </button>
      </li>
    </ul>
  </Drawer>
</template>

<style scoped>
.notifications__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.notifications__title {
  margin-right: auto;
  font-size: 1.125rem;
  font-weight: 600;
}

.notifications__list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.notifications__item {
  display: flex;
  gap: 10px;
  width: 100%;
  padding: 12px;
  color: inherit;
  font: inherit;
  text-align: left;
  background: transparent;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.notifications__item:hover {
  background: var(--p-surface-100);
}

.notifications__item.is-unread {
  background: var(--p-primary-50);
}

.notifications__dot {
  flex: 0 0 8px;
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: transparent;
}

.notifications__dot.is-unread {
  background: var(--p-primary-color);
}

.notifications__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.notifications__item-title {
  font-size: 0.875rem;
  font-weight: 600;
}

.notifications__message {
  color: var(--p-text-muted-color);
  font-size: 0.8125rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.notifications__time {
  color: var(--p-text-muted-color);
  font-size: 0.6875rem;
}

.notifications__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 48px 16px;
  color: var(--p-text-muted-color);
  text-align: center;
}

.notifications__empty i {
  font-size: 2rem;
}

.notifications__empty p {
  margin: 0;
}
</style>
