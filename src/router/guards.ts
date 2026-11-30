import type { Router } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ROUTE_NAMES } from './types'

/**
 * Route guards for the whole app.
 *
 * Rules:
 * - a page with `meta.requiresAuth` (or `meta.roles`) needs a signed-in user;
 *   the session is restored from the stored tokens on the first navigation
 * - a signed-in user who opens /login or /register goes to their home page
 * - a user can only open pages whose `meta.roles` include their role
 */
export function installGuards(router: Router) {
  router.beforeEach(async (to) => {
    const auth = useAuthStore()

    // Public auth pages: no need to show them to someone already signed in
    if (to.name === ROUTE_NAMES.login || to.name === ROUTE_NAMES.register) {
      const user = auth.user ?? (await auth.restoreSession())
      if (user) return { name: auth.homeRoute }
      return true
    }

    const needsAuth = Boolean(to.meta.requiresAuth || to.meta.roles?.length)
    if (!needsAuth) return true

    const user = auth.user ?? (await auth.restoreSession())
    if (!user) {
      return { name: ROUTE_NAMES.login, query: { redirect: to.fullPath } }
    }

    if (to.meta.roles?.length && !to.meta.roles.includes(user.role)) {
      return { name: auth.homeRoute }
    }

    return true
  })
}
