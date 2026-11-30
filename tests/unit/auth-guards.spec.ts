import { describe, it, expect } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '@/router/routes'
import { installGuards } from '@/router/guards'
import { useAuthStore } from '@/stores/auth'
import { ROUTE_NAMES } from '@/router/types'

function makeRouter() {
  setActivePinia(createPinia())
  const router = createRouter({ history: createMemoryHistory(), routes })
  installGuards(router)
  return { router, auth: useAuthStore() }
}

const users = {
  client: { id: 'u1', email: 'client@example.com', name: 'Клиент', role: 'client' as const },
  operator: {
    id: 'u2',
    email: 'operator@example.com',
    name: 'Оператор',
    role: 'operator' as const,
  },
}

describe('auth guards', () => {
  it('sends an unauthenticated visitor to /login with a return path', async () => {
    const { router } = makeRouter()

    await router.push('/tickets')

    expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.login)
    expect(router.currentRoute.value.query.redirect).toBe('/tickets')
  })

  it('opens public pages without a session', async () => {
    const { router } = makeRouter()

    await router.push('/this/does/not/exist')

    expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.notFound)
  })

  it('keeps a client out of the operator queue', async () => {
    const { router, auth } = makeRouter()
    auth.user = users.client

    await router.push('/operator/queue')

    expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.clientTickets)
  })

  it('sends an operator from a client page to the queue', async () => {
    const { router, auth } = makeRouter()
    auth.user = users.operator

    await router.push('/tickets')

    expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.operatorQueue)
  })

  it('sends a signed-in user away from /login', async () => {
    const { router, auth } = makeRouter()
    auth.user = users.operator

    await router.push('/login')

    expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.operatorQueue)
  })

  it('lets a client open their own pages', async () => {
    const { router, auth } = makeRouter()
    auth.user = users.client

    await router.push('/tickets')

    expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.clientTickets)
  })

  it('lets an admin open operator pages', async () => {
    const { router, auth } = makeRouter()
    auth.user = { id: 'u3', email: 'admin@example.com', name: 'Админ', role: 'admin' }

    await router.push('/operator/queue')

    expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.operatorQueue)
  })

  it('ends the session instead of looping on an unknown role', async () => {
    const { router, auth } = makeRouter()
    // A malformed server response could produce a role outside the known list
    auth.user = {
      id: 'u4',
      email: 'ghost@example.com',
      name: 'Ghost',
      role: 'ghost',
    } as unknown as typeof users.client

    await router.push('/tickets')

    expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.login)
    expect(auth.user).toBeNull()
  })
})
