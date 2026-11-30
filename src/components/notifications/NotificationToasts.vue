<script setup lang="ts">
import { watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useNotificationText } from '@/composables/useNotificationText'
import { useNotificationsStore, type AppNotification } from '@/stores/notifications'

// No markup: this component only turns store events into PrimeVue toasts
const toast = useToast()
const notifications = useNotificationsStore()
const { describe } = useNotificationText()

function severityFor(notification: AppNotification): 'success' | 'info' {
  return notification.type === 'classified' ? 'success' : 'info'
}

watch(
  () => notifications.lastToast,
  (notification) => {
    if (!notification) return
    const { title, message } = describe(notification)
    toast.add({
      severity: severityFor(notification),
      summary: title,
      detail: message,
      life: 5000,
    })
  },
)
</script>

<template>
  <span hidden aria-hidden="true" />
</template>
