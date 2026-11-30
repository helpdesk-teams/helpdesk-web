import { useI18n } from 'vue-i18n'
import type { AppNotification } from '@/stores/notifications'
import { useDomainLabels } from './useDomainLabels'

/** The translated title and message of a notification, in the current language */
export function useNotificationText() {
  const { t } = useI18n()
  const { statusLabel, categoryLabel, priorityLabel } = useDomainLabels()

  function describe(notification: AppNotification) {
    switch (notification.type) {
      case 'created':
        return {
          title: t('notifications.created.title'),
          message: t('notifications.created.message', {
            title: notification.ticketTitle ?? '',
          }),
        }
      case 'classified':
        return {
          title: t('notifications.classified.title'),
          message: t('notifications.classified.message', {
            category: notification.category ? categoryLabel(notification.category) : '—',
            priority: notification.priority ? priorityLabel(notification.priority) : '—',
          }),
        }
      case 'status':
        return {
          title: t('notifications.status.title'),
          message: t('notifications.status.message', {
            from: notification.from ? statusLabel(notification.from) : '—',
            to: notification.to ? statusLabel(notification.to) : '—',
          }),
        }
      case 'replied':
        return {
          title: t('notifications.replied.title'),
          message: t('notifications.replied.message'),
        }
    }
  }

  return { describe }
}
