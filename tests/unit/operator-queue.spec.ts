import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import Select from 'primevue/select'
import { MOCK_PASSWORD, USER_IDS } from '../../mocks/data/users'
import { ticketId } from '../../mocks/data/tickets'
import { db } from '../../mocks/db'
import { routes } from '@/router/routes'
import { ROUTE_NAMES } from '@/router/types'
import OperatorQueueView from '@/views/operator/OperatorQueueView.vue'
import { useAuthStore } from '@/stores/auth'

async function mountQueue(query = '') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const auth = useAuthStore()
  await auth.login({ email: 'operator@example.com', password: MOCK_PASSWORD })

  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(`/operator/queue${query}`)
  await router.isReady()

  const wrapper = mount(OperatorQueueView, {
    global: { plugins: [pinia, router, PrimeVue] },
  })

  return { wrapper, router, auth }
}

describe('OperatorQueueView', () => {
  it('shows the queue urgent first', async () => {
    const { wrapper } = await mountQueue()

    await vi.waitFor(() => expect(wrapper.findAll('.queue__ticket-link')).toHaveLength(18))
    const links = wrapper.findAll('.queue__ticket-link')
    expect(links[0]!.text()).toBe('Списали деньги дважды')
    expect(links[1]!.text()).toBe('Не могу войти в аккаунт')
    expect(wrapper.text()).toContain('Найдено: 18')

    wrapper.unmount()
  })

  it('syncs the status filter with the URL and filters the table', async () => {
    const { wrapper, router } = await mountQueue()
    await vi.waitFor(() => expect(wrapper.findAll('.queue__ticket-link')).toHaveLength(18))

    const statusSelect = wrapper.findAllComponents(Select)[0]
    expect(statusSelect).toBeTruthy()
    await statusSelect!.vm.$emit('update:modelValue', 'in_progress')

    await vi.waitFor(() => expect(router.currentRoute.value.query.status).toBe('in_progress'))
    await vi.waitFor(() => expect(wrapper.findAll('.queue__ticket-link')).toHaveLength(4))
    expect(wrapper.text()).toContain('В работе')

    const clear = wrapper.findAll('button').find((b) => b.text().includes('Сбросить фильтры'))
    expect(clear).toBeTruthy()
    await clear!.trigger('click')

    await vi.waitFor(() => expect(router.currentRoute.value.query.status).toBeUndefined())
    await vi.waitFor(() => expect(wrapper.findAll('.queue__ticket-link')).toHaveLength(18))

    wrapper.unmount()
  })

  it('shows an empty state when nothing matches the filters', async () => {
    const { wrapper } = await mountQueue('?status=closed&priority=urgent')

    await vi.waitFor(() => expect(wrapper.text()).toContain('По этим фильтрам обращений нет'))

    wrapper.unmount()
  })

  it('takes an open ticket and opens its page', async () => {
    const { wrapper, router } = await mountQueue()
    await vi.waitFor(() => expect(wrapper.findAll('.queue__ticket-link')).toHaveLength(18))

    const take = wrapper.findAll('button').find((b) => b.text().includes('Взять'))
    expect(take).toBeTruthy()
    await take!.trigger('click')

    await vi.waitFor(() =>
      expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.operatorTicketDetail),
    )
    expect(router.currentRoute.value.params.id).toBe(ticketId(3))
    expect(db.tickets.find((t) => t.id === ticketId(3))).toMatchObject({
      status: 'in_progress',
      assigneeId: USER_IDS.olga,
    })

    wrapper.unmount()
  })
})
