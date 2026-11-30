import { onUnmounted } from 'vue'
import { onSocketEvent } from '@/socket'
import type { SocketEventMap, SocketEventName } from '@/socket/types'

/**
 * Subscribe to server events from a component. Every subscription is removed
 * when the component unmounts, so a closed ticket page stops listening.
 */
export function useSocket() {
  const unsubscribers: (() => void)[] = []

  function on<K extends SocketEventName>(event: K, handler: (payload: SocketEventMap[K]) => void) {
    unsubscribers.push(onSocketEvent(event, handler))
  }

  onUnmounted(() => {
    unsubscribers.forEach((unsubscribe) => unsubscribe())
  })

  return { on }
}
