import { io, type Socket } from 'socket.io-client'
import { tokenStorage } from '@/api/tokenStorage'
import { USE_MOCKS, WS_URL } from '@/config'
import { onMockEvent } from './mockBus'
import type { SocketEventMap, SocketEventName } from './types'

type AnyHandler = (payload: unknown) => void
type Handler<K extends SocketEventName> = (payload: SocketEventMap[K]) => void

/**
 * Handlers registered before the socket exists. `connectSocket` attaches them
 * when the user signs in; they stay registered across reconnects.
 */
const handlers = new Map<string, Set<AnyHandler>>()

let socket: Socket | null = null

function addHandler(event: string, handler: AnyHandler) {
  let set = handlers.get(event)
  if (!set) {
    set = new Set()
    handlers.set(event, set)
  }
  set.add(handler)
}

function removeHandler(event: string, handler: AnyHandler) {
  const set = handlers.get(event)
  if (!set) return
  set.delete(handler)
  if (set.size === 0) handlers.delete(event)
}

function attachHandlers(nextSocket: Socket) {
  handlers.forEach((set, event) => {
    set.forEach((handler) => nextSocket.on(event, handler))
  })
}

/**
 * Subscribe to one server event. Works in both modes:
 * - mocks: the local bus (see mockBus.ts)
 * - real backend: socket.io on /ws
 *
 * Returns an unsubscribe function.
 */
export function onSocketEvent<K extends SocketEventName>(
  event: K,
  handler: Handler<K>,
): () => void {
  if (USE_MOCKS) {
    return onMockEvent(event, handler as AnyHandler)
  }

  addHandler(event, handler as AnyHandler)
  return () => removeHandler(event, handler as AnyHandler)
}

/** Called when the user signs in (and after a session restore) */
export function connectSocket() {
  if (USE_MOCKS) return // the mock bus is always available

  const token = tokenStorage.getAccessToken()
  if (!token) return

  if (socket) {
    // The token may have been refreshed while the socket was disconnected
    socket.auth = { token }
    if (!socket.connected) socket.connect()
    return
  }

  socket = io(WS_URL || window.location.origin, {
    path: '/ws',
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  })

  attachHandlers(socket)

  socket.on('reconnect_attempt', () => {
    // The access token has a short life; use the latest one on every attempt
    if (socket) socket.auth = { token: tokenStorage.getAccessToken() }
  })
}

/** Called on logout and when the session cannot be restored */
export function disconnectSocket() {
  if (USE_MOCKS) return
  socket?.disconnect()
  socket = null
}

export function isSocketConnected() {
  return USE_MOCKS || Boolean(socket?.connected)
}
