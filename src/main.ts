import { createApp, watch } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import Aura from '@primeuix/themes/aura'

import 'primeicons/primeicons.css'
import './assets/main.css'

import App from './App.vue'
import router from './router'
import { detectLocale, i18n, setLocale } from './i18n'
import { initPrimeVueLocale } from './i18n/primevue'
import { ROUTE_NAMES } from './router/types'
import { USE_MOCKS } from './config'
import { setSessionExpiredHandler } from './api/client'
import { connectSocket, disconnectSocket } from './socket'
import { useAuthStore } from './stores/auth'
import { useNotificationsStore } from './stores/notifications'

/**
 * Start MSW before the app sends its first request.
 * The dynamic import() keeps the mock code in a separate chunk,
 * which is downloaded only when mocks are on.
 */
async function enableMocking() {
  // `import.meta.env.DEV` is checked right here (not only inside USE_MOCKS):
  // Vite replaces it with `false` in `vite build`, so the bundler sees dead code
  // and drops the import below. Hidden in another module, it can't tell.
  if (!import.meta.env.DEV || !USE_MOCKS) return
  const { worker } = await import('../mocks/browser')
  // 'bypass': requests without a handler (Vite files, fonts…) go to the network as usual
  await worker.start({ onUnhandledFrame: 'bypass' })
}

async function bootstrap() {
  // The very first guarded navigation may call GET /auth/me to restore the
  // session. Mocks must be intercepting already, so start them before the
  // router is installed (a full page reload otherwise hits the Vite fallback).
  await enableMocking()

  const app = createApp(App)

  app.use(createPinia())

  // When the tokens can't be refreshed: clear the user and send them to /login,
  // remembering the page they were on so they can return after signing in.
  setSessionExpiredHandler(() => {
    useAuthStore().logout()
    const { name, fullPath } = router.currentRoute.value
    if (name === ROUTE_NAMES.login) return
    router.push({ name: ROUTE_NAMES.login, query: { redirect: fullPath } })
  })

  const auth = useAuthStore()
  const notifications = useNotificationsStore()
  notifications.bindSocket()

  // The socket lives exactly as long as the session
  watch(
    () => auth.isAuthenticated,
    (authenticated) => {
      if (authenticated) {
        connectSocket()
      } else {
        disconnectSocket()
        notifications.clear()
      }
    },
    { immediate: true },
  )

  app.use(i18n)
  app.use(router)
  app.use(PrimeVue, {
    theme: {
      preset: Aura,
      options: {
        // Dark mode is toggled by adding this class to <html> (stage 9),
        // instead of following the OS setting automatically.
        darkModeSelector: '.app-dark',
      },
    },
  })

  app.use(ToastService)

  // Keep PrimeVue's built-in texts in sync with the UI language.
  // `initPrimeVueLocale` grabs the live config object created by `app.use(PrimeVue)`.
  initPrimeVueLocale(app.config.globalProperties.$primevue.config)
  setLocale(detectLocale())

  app.mount('#app')
}

bootstrap()
