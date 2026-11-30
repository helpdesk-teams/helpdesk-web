<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import AppHeader from './AppHeader.vue'
import type { NavItem } from './types'
import { ROUTE_NAMES } from '@/router/types'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const auth = useAuthStore()
const router = useRouter()

// The links depend on the role: clients see their tickets, operators see the queue.
// Notifications arrive at stage 6.
const navItems = computed<NavItem[]>(() => {
  if (!auth.user) return []
  if (auth.isOperator) {
    return [
      { label: t('layout.queue'), icon: 'pi pi-list', to: { name: ROUTE_NAMES.operatorQueue } },
    ]
  }
  return [
    { label: t('layout.myTickets'), icon: 'pi pi-inbox', to: { name: ROUTE_NAMES.clientTickets } },
  ]
})

const userName = computed(() => auth.user?.name ?? t('layout.guest'))
const unreadCount = 0

function handleLogout() {
  auth.logout()
  router.push({ name: ROUTE_NAMES.login })
}

function handleOpenNotifications() {
  // Will open the notifications panel at stage 6
}
</script>

<template>
  <div class="default-layout">
    <AppHeader
      :nav-items="navItems"
      :user-name="userName"
      :unread-count="unreadCount"
      @logout="handleLogout"
      @open-notifications="handleOpenNotifications"
    />
    <main class="default-layout__main">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.default-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.default-layout__main {
  flex: 1;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 16px;
}
</style>
