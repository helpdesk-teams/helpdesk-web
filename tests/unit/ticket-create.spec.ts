import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import { MOCK_PASSWORD } from '../../mocks/data/users'
import { routes } from '@/router/routes'
import { ROUTE_NAMES } from '@/router/types'
import TicketCreateView from '@/views/client/TicketCreateView.vue'
import { useAuthStore } from '@/stores/auth'

async function mountCreate() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const auth = useAuthStore()
  await auth.login({ email: 'client@example.com', password: MOCK_PASSWORD })

  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push('/tickets/new')
  await router.isReady()

  const wrapper = mount(TicketCreateView, {
    global: { plugins: [pinia, router, PrimeVue] },
  })

  return { wrapper, router }
}

describe('TicketCreateView', () => {
  it('shows validation messages for empty and too short values', async () => {
    const { wrapper } = await mountCreate()

    await wrapper.find('form').trigger('submit')
    expect(wrapper.text()).toContain('Введите тему')
    expect(wrapper.text()).toContain('Введите описание')

    await wrapper.find('#ticket-title').setValue('abc')
    await wrapper.find('#ticket-description').setValue('short')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.text()).toContain('Тема должна быть не короче 5 символов')
    expect(wrapper.text()).toContain('Описание должно быть не короче 10 символов')

    wrapper.unmount()
  })

  it('creates a ticket and opens its page', async () => {
    const { wrapper, router } = await mountCreate()

    await wrapper.find('#ticket-title').setValue('Не работает экспорт в CSV')
    await wrapper
      .find('#ticket-description')
      .setValue('При нажатии на кнопку экспорта ничего не происходит.')
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() =>
      expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.clientTicketDetail),
    )
    expect(router.currentRoute.value.params.id).toBeTruthy()

    wrapper.unmount()
  })
})
