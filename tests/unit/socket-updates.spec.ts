import { describe, it, expect, vi } from 'vitest'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import { emitMockEvent } from '@/socket/mockBus'
import { changeTicketStatus } from '@/api/tickets.api'
import { MOCK_PASSWORD } from '../../mocks/data/users'
import { ticketId } from '../../mocks/data/tickets'
import { routes } from '@/router/routes'
import TicketDetailView from '@/views/TicketDetailView.vue'
import TicketListView from '@/views/client/TicketListView.vue'
import OperatorQueueView from '@/views/operator/OperatorQueueView.vue'
import { useAuthStore } from '@/stores/auth'

async function mountView(
  component: typeof TicketDetailView | typeof TicketListView | typeof OperatorQueueView,
  path: string,
  role: 'client' | 'operator',
  props?: Record<string, unknown>,
) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const auth = useAuthStore()
  await auth.login({
    email: role === 'operator' ? 'operator@example.com' : 'client@example.com',
    password: MOCK_PASSWORD,
  })

  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()

  const wrapper = mount(component, {
    props,
    global: { plugins: [pinia, router, PrimeVue] },
  })

  return { wrapper, router, auth }
}

describe('real-time socket updates', () => {
  it('updates an open operator ticket and the AI panel on ticket:classified', async () => {
    const id = ticketId(3)
    const { wrapper } = await mountView(TicketDetailView, `/operator/tickets/${id}`, 'operator', {
      id,
    })

    await vi.waitFor(() => expect(wrapper.text()).toContain('Списали деньги дважды'))
    expect(wrapper.text()).toContain('94%')

    emitMockEvent('ticket:classified', {
      ticketId: id,
      category: 'technical',
      priority: 'high',
      confidence: 0.42,
      draft: 'Новый черновик после классификации',
      status: 'open',
      authorId: 'someone-else',
    })
    await nextTick()

    expect(wrapper.text()).toContain('42%')
    expect(wrapper.text()).toContain('Низкая уверенность')
    expect(wrapper.text()).toContain('Техническая проблема')
    expect(wrapper.text()).toContain('Высокий')
    expect(wrapper.find<HTMLTextAreaElement>('#ai-draft').element.value).toBe(
      'Новый черновик после классификации',
    )

    wrapper.unmount()
  })

  it('updates a client ticket status on ticket:status_changed', async () => {
    const id = ticketId(11)
    const { wrapper } = await mountView(TicketDetailView, `/tickets/${id}`, 'client', { id })

    await vi.waitFor(() => expect(wrapper.text()).toContain('Не проходит оплата картой'))
    expect(wrapper.text()).toContain('Ждём клиента')

    emitMockEvent('ticket:status_changed', {
      ticketId: id,
      from: 'waiting_for_client',
      to: 'resolved',
      actorId: 'operator',
    })
    await nextTick()

    expect(wrapper.text()).toContain('Решено')

    wrapper.unmount()
  })

  it('updates a ticket card on the client list on ticket:classified', async () => {
    const { wrapper } = await mountView(TicketListView, '/tickets', 'client')

    await vi.waitFor(() => expect(wrapper.findAll('.ticket-card')).toHaveLength(6))
    const card = wrapper.findAll('.ticket-card')[0]!
    expect(card.text()).toContain('Анализируется')

    emitMockEvent('ticket:classified', {
      ticketId: ticketId(1),
      category: 'technical',
      priority: 'high',
      confidence: 0.88,
      draft: 'Draft',
      status: 'open',
    })
    await nextTick()

    expect(card.text()).toContain('Открыто')
    expect(card.text()).toContain('Высокий')
    expect(card.text()).toContain('Техническая проблема')

    wrapper.unmount()
  })

  it('reloads the operator queue after a status event', async () => {
    const id = ticketId(3)
    const { wrapper } = await mountView(OperatorQueueView, '/operator/queue', 'operator')

    await vi.waitFor(() => expect(wrapper.findAll('.queue__ticket-link')).toHaveLength(18))
    const row = () =>
      wrapper.findAll('tr').find((tr) => tr.text().includes('Списали деньги дважды'))
    expect(row()?.text()).toContain('Открыто')

    // This also emits ticket:status_changed through the mock bus
    await changeTicketStatus(id, 'in_progress')

    await vi.waitFor(() => expect(row()?.text()).toContain('В работе'), { timeout: 3000 })

    wrapper.unmount()
  })
})
