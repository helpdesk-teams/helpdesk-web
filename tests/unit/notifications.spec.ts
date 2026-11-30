import { describe, it, expect } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { emitMockEvent } from '@/socket/mockBus'
import { useAuthStore } from '@/stores/auth'
import { useNotificationsStore } from '@/stores/notifications'
import { USER_IDS } from '../../mocks/data/users'

type Role = 'client' | 'operator'

function setup(role: Role = 'operator') {
  setActivePinia(createPinia())
  const auth = useAuthStore()
  auth.user =
    role === 'operator'
      ? {
          id: USER_IDS.olga,
          email: 'operator@example.com',
          name: 'Ольга Кузнецова',
          role: 'operator',
        }
      : {
          id: USER_IDS.anna,
          email: 'client@example.com',
          name: 'Анна Смирнова',
          role: 'client',
        }

  const notifications = useNotificationsStore()
  notifications.bindSocket()

  return { auth, notifications }
}

describe('notifications store', () => {
  it('adds a new-ticket notification for an operator', () => {
    const { notifications } = setup('operator')

    emitMockEvent('ticket:created', {
      ticketId: 't1',
      title: 'Новая проблема',
      authorId: USER_IDS.anna,
    })

    expect(notifications.items).toHaveLength(1)
    expect(notifications.items[0]).toMatchObject({
      type: 'created',
      ticketId: 't1',
      ticketTitle: 'Новая проблема',
      read: false,
    })
    expect(notifications.unreadCount).toBe(1)
    expect(notifications.lastToast?.type).toBe('created')
  })

  it('does not notify an operator about their own actions or clients about new tickets', () => {
    const { notifications } = setup('operator')
    emitMockEvent('ticket:created', {
      ticketId: 't1',
      title: 'Своё',
      authorId: USER_IDS.olga,
    })
    expect(notifications.items).toHaveLength(0)

    setActivePinia(createPinia())
    const clientAuth = useAuthStore()
    clientAuth.user = {
      id: USER_IDS.anna,
      email: 'client@example.com',
      name: 'Анна',
      role: 'client',
    }
    const clientNotifications = useNotificationsStore()
    clientNotifications.bindSocket()
    emitMockEvent('ticket:created', {
      ticketId: 't2',
      title: 'Клиентское',
      authorId: USER_IDS.anna,
    })
    expect(clientNotifications.items).toHaveLength(0)
  })

  it('adds classified, status and reply notifications', () => {
    const { notifications } = setup('operator')

    emitMockEvent('ticket:classified', {
      ticketId: 't1',
      category: 'billing',
      priority: 'urgent',
      confidence: 0.9,
      draft: 'Черновик',
      authorId: USER_IDS.anna,
    })
    emitMockEvent('ticket:status_changed', {
      ticketId: 't1',
      from: 'open',
      to: 'in_progress',
      actorId: USER_IDS.anna,
    })
    emitMockEvent('ticket:replied', {
      ticketId: 't1',
      commentId: 'c1',
      authorId: USER_IDS.anna,
    })

    expect(notifications.items.map((item) => item.type)).toEqual([
      'replied',
      'status',
      'classified',
    ])
    expect(notifications.unreadCount).toBe(3)
  })

  it('ignores status changes and replies made by the current user', () => {
    const { notifications } = setup('operator')

    emitMockEvent('ticket:status_changed', {
      ticketId: 't1',
      from: 'open',
      to: 'in_progress',
      actorId: USER_IDS.olga,
    })
    emitMockEvent('ticket:replied', {
      ticketId: 't1',
      commentId: 'c1',
      authorId: USER_IDS.olga,
    })

    expect(notifications.items).toHaveLength(0)
  })

  it('marks one, marks all and clears', () => {
    const { notifications } = setup('operator')
    emitMockEvent('ticket:classified', {
      ticketId: 't1',
      category: 'other',
      priority: 'low',
      confidence: 0.4,
      draft: 'x',
    })
    emitMockEvent('ticket:classified', {
      ticketId: 't2',
      category: 'other',
      priority: 'low',
      confidence: 0.4,
      draft: 'y',
    })

    notifications.markRead(notifications.items[0]!.id)
    expect(notifications.unreadCount).toBe(1)

    notifications.markAllRead()
    expect(notifications.unreadCount).toBe(0)

    notifications.clear()
    expect(notifications.items).toHaveLength(0)
    expect(notifications.lastToast).toBeNull()
  })
})
