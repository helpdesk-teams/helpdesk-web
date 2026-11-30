/**
 * A tiny event bus that stands in for the socket.io server while MSW is on.
 * The mock handlers emit here; views and the notifications store subscribe
 * through the same `onSocketEvent` API they use for the real socket.
 */

type MockHandler = (payload: unknown) => void

const handlers = new Map<string, Set<MockHandler>>()

export function onMockEvent(event: string, handler: MockHandler): () => void {
  let set = handlers.get(event)
  if (!set) {
    set = new Set()
    handlers.set(event, set)
  }
  set.add(handler)

  return () => {
    set.delete(handler)
    if (set.size === 0) handlers.delete(event)
  }
}

export function emitMockEvent(event: string, payload: unknown) {
  handlers.get(event)?.forEach((handler) => {
    try {
      handler(payload)
    } catch (error) {
      // A broken listener must not stop the others
      console.error(`Mock socket handler failed for "${event}"`, error)
    }
  })
}

/** Test helper: drop every subscription between test files */
export function resetMockBus() {
  handlers.clear()
}
