import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { tokenStorage } from '@/api/tokenStorage'
import { MOCK_PASSWORD } from '../../mocks/data/users'

const clientCredentials = { email: 'client@example.com', password: MOCK_PASSWORD }
const operatorCredentials = { email: 'operator@example.com', password: MOCK_PASSWORD }

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    tokenStorage.clear()
  })

  it('signs a client in and stores both tokens', async () => {
    const auth = useAuthStore()

    const user = await auth.login(clientCredentials)

    expect(user).toMatchObject({ email: 'client@example.com', role: 'client' })
    expect(auth.user).toMatchObject({ email: 'client@example.com', role: 'client' })
    expect(auth.isAuthenticated).toBe(true)
    expect(auth.isOperator).toBe(false)
    expect(tokenStorage.getAccessToken()).toBeTruthy()
    expect(tokenStorage.getRefreshToken()).toBeTruthy()
  })

  it('recognises an operator and sends them to the queue', async () => {
    const auth = useAuthStore()

    await auth.login(operatorCredentials)

    expect(auth.isOperator).toBe(true)
    expect(auth.homeRoute).toBe('operator-queue')
  })

  it('registers a new client and signs them in', async () => {
    const auth = useAuthStore()

    const user = await auth.register({
      name: 'Новый клиент',
      email: 'new-client@example.com',
      password: MOCK_PASSWORD,
    })

    expect(user).toMatchObject({ email: 'new-client@example.com', role: 'client' })
    expect(auth.user?.name).toBe('Новый клиент')
    expect(tokenStorage.getAccessToken()).toBeTruthy()
  })

  it('logs out: clears the user and both tokens', async () => {
    const auth = useAuthStore()
    await auth.login(clientCredentials)

    auth.logout()

    expect(auth.user).toBeNull()
    expect(auth.isAuthenticated).toBe(false)
    expect(tokenStorage.getAccessToken()).toBeNull()
    expect(tokenStorage.getRefreshToken()).toBeNull()
  })

  it('restores the session from the stored tokens after a reload', async () => {
    const first = useAuthStore()
    await first.login(clientCredentials)

    // A page reload creates a new Pinia instance: the store is empty again
    setActivePinia(createPinia())
    const second = useAuthStore()
    expect(second.user).toBeNull()

    const user = await second.restoreSession()

    expect(user?.email).toBe('client@example.com')
    expect(second.user?.email).toBe('client@example.com')
  })

  it('returns null when there are no stored tokens', async () => {
    const auth = useAuthStore()
    expect(await auth.restoreSession()).toBeNull()
    expect(auth.user).toBeNull()
  })

  it('clears an invalid session instead of keeping it', async () => {
    tokenStorage.setTokens({ accessToken: 'garbage', refreshToken: 'garbage' })
    const auth = useAuthStore()

    expect(await auth.restoreSession()).toBeNull()
    expect(auth.user).toBeNull()
    expect(tokenStorage.getAccessToken()).toBeNull()
  })
})
