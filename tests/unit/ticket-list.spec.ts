import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import { http, HttpResponse } from 'msw'
import { server } from '../../mocks/node'
import { apiPath } from '../../mocks/utils'
import { MOCK_PASSWORD } from '../../mocks/data/users'
import { routes } from '@/router/routes'
import TicketListView from '@/views/client/TicketListView.vue'
import { useAuthStore } from '@/stores/auth'

async function mountList() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const auth = useAuthStore()
  await auth.login({ email: 'client@example.com', password: MOCK_PASSWORD })

  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push('/tickets')
  await router.isReady()

  const wrapper = mount(TicketListView, {
    global: { plugins: [pinia, router, PrimeVue] },
  })

  return { wrapper, router }
}

describe('TicketListView', () => {
  it('loads the first page and paginates the rest', async () => {
    const { wrapper } = await mountList()

    await vi.waitFor(() => expect(wrapper.findAll('.ticket-card')).toHaveLength(6))
    expect(wrapper.text()).toContain('Мои обращения')

    // Anna has 9 tickets; the second page holds the remaining 3
    const pageTwo = wrapper.findAll('.p-paginator-page').find((b) => b.text() === '2')
    expect(pageTwo).toBeTruthy()
    await pageTwo!.trigger('click')

    await vi.waitFor(() => expect(wrapper.findAll('.ticket-card')).toHaveLength(3))

    wrapper.unmount()
  })

  it('shows an empty state when the client has no tickets', async () => {
    server.use(http.get(apiPath('/tickets'), () => HttpResponse.json({ items: [], total: 0 })))

    const { wrapper } = await mountList()

    await vi.waitFor(() => expect(wrapper.text()).toContain('Обращений пока нет'))
    expect(wrapper.text()).toContain('Создайте первое обращение')

    wrapper.unmount()
  })

  it('shows an error state and retries the request', async () => {
    server.use(
      http.get(apiPath('/tickets'), () =>
        HttpResponse.json(
          { error: { code: 'SERVER_ERROR', message: 'Сервер недоступен' } },
          { status: 500 },
        ),
      ),
    )

    const { wrapper } = await mountList()

    await vi.waitFor(() => expect(wrapper.text()).toContain('Не удалось загрузить обращения'))
    expect(wrapper.text()).toContain('Сервер недоступен')

    // The backend is back: resetHandlers removes the failing override
    server.resetHandlers()
    const retry = wrapper.findAll('button').find((b) => b.text().includes('Повторить'))
    expect(retry).toBeTruthy()
    await retry!.trigger('click')

    await vi.waitFor(() => expect(wrapper.findAll('.ticket-card')).toHaveLength(6))

    wrapper.unmount()
  })
})
