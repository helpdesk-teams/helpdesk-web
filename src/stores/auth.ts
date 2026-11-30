import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { User } from '@/types'
import {
  fetchMe,
  login as loginRequest,
  register as registerRequest,
  type LoginInput,
  type RegisterInput,
} from '@/api/auth.api'
import { ApiError } from '@/api/errors'
import { tokenStorage } from '@/api/tokenStorage'

/**
 * Who is signed in, and the only place that talks to the auth endpoints.
 *
 * The tokens themselves live in `tokenStorage` (localStorage), not in this store:
 * the axios client needs them on every request and importing the store there
 * would create a circular dependency. The store keeps the user and decides
 * when the session starts or ends.
 */
export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const loading = ref(false)

  // Several guards can ask for the session at the same time; share one request.
  let restorePromise: Promise<User | null> | null = null

  const isAuthenticated = computed(() => user.value !== null)
  const isOperator = computed(() => user.value?.role === 'operator' || user.value?.role === 'admin')
  const isAdmin = computed(() => user.value?.role === 'admin')

  /** The page a signed-in user should land on after login */
  const homeRoute = computed(() => (isOperator.value ? 'operator-queue' : 'client-tickets'))

  function applySession(nextUser: User) {
    user.value = nextUser
  }

  async function login(input: LoginInput) {
    loading.value = true
    try {
      const { user: nextUser, tokens } = await loginRequest(input)
      tokenStorage.setTokens(tokens)
      applySession(nextUser)
      return nextUser
    } finally {
      loading.value = false
    }
  }

  async function register(input: RegisterInput) {
    loading.value = true
    try {
      const { user: nextUser, tokens } = await registerRequest(input)
      tokenStorage.setTokens(tokens)
      applySession(nextUser)
      return nextUser
    } finally {
      loading.value = false
    }
  }

  /** GET /auth/me for the token we already have */
  async function loadUser() {
    const nextUser = await fetchMe()
    applySession(nextUser)
    return nextUser
  }

  /**
   * Called on the first guarded navigation (and after a page reload).
   * Returns the user when the stored tokens still work, otherwise null.
   * A network failure keeps the tokens: the session is not over, we just
   * could not confirm it yet.
   */
  async function restoreSession(): Promise<User | null> {
    if (user.value) return user.value
    if (!tokenStorage.getAccessToken() && !tokenStorage.getRefreshToken()) return null

    restorePromise ??= loadUser()
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          logout()
        }
        return null
      })
      .finally(() => {
        restorePromise = null
      })

    return restorePromise
  }

  function logout() {
    tokenStorage.clear()
    user.value = null
  }

  return {
    user,
    loading,
    isAuthenticated,
    isOperator,
    isAdmin,
    homeRoute,
    login,
    register,
    loadUser,
    restoreSession,
    logout,
  }
})
