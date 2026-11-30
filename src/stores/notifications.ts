import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { onSocketEvent } from '@/socket'
import type { TicketCategory, TicketPriority, TicketStatus } from '@/utils/constants'
import { useAuthStore } from './auth'

export type NotificationType = 'created' | 'classified' | 'status' | 'replied'

export interface AppNotification {
  id: string
  type: NotificationType
  ticketId: string
  ticketTitle?: string
  category?: TicketCategory
  priority?: TicketPriority
  from?: TicketStatus
  to?: TicketStatus
  createdAt: string
  read: boolean
}

type NewNotification = Omit<AppNotification, 'id' | 'createdAt' | 'read'>

/**
 * Inbox of real-time events: the bell counter, the drawer and the toasts.
 * The store itself does not translate: components call useNotificationText().
 */
export const useNotificationsStore = defineStore('notifications', () => {
  const auth = useAuthStore()

  const items = ref<AppNotification[]>([])
  const lastToast = ref<AppNotification | null>(null)
  let bound = false

  const unreadCount = computed(() => items.value.filter((item) => !item.read).length)

  function add(notification: NewNotification) {
    const item: AppNotification = {
      ...notification,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      read: false,
    }
    items.value.unshift(item)
    lastToast.value = item
  }

  function markRead(id: string) {
    const item = items.value.find((entry) => entry.id === id)
    if (item) item.read = true
  }

  function markAllRead() {
    items.value.forEach((item) => {
      item.read = true
    })
  }

  function clear() {
    items.value = []
    lastToast.value = null
  }

  /**
   * Subscribes once. The mock bus and the real socket expose the same events;
   * filtering keeps notifications relevant to the signed-in user.
   */
  function bindSocket() {
    if (bound) return
    bound = true

    onSocketEvent('ticket:created', (event) => {
      // Only operators watch the queue; their own actions are not news
      if (!auth.isOperator || event.authorId === auth.user?.id) return
      add({ type: 'created', ticketId: event.ticketId, ticketTitle: event.title })
    })

    onSocketEvent('ticket:classified', (event) => {
      add({
        type: 'classified',
        ticketId: event.ticketId,
        category: event.category,
        priority: event.priority,
      })
    })

    onSocketEvent('ticket:status_changed', (event) => {
      if (event.actorId && event.actorId === auth.user?.id) return
      add({
        type: 'status',
        ticketId: event.ticketId,
        from: event.from,
        to: event.to,
      })
    })

    onSocketEvent('ticket:replied', (event) => {
      if (event.authorId && event.authorId === auth.user?.id) return
      add({ type: 'replied', ticketId: event.ticketId })
    })
  }

  // A new user must not see the previous user's inbox
  watch(
    () => auth.isAuthenticated,
    (authenticated) => {
      if (!authenticated) clear()
    },
  )

  return {
    items,
    lastToast,
    unreadCount,
    add,
    markRead,
    markAllRead,
    clear,
    bindSocket,
  }
})
