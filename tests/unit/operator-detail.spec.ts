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
import TicketDetailView from '@/views/TicketDetailView.vue'
import { useAuthStore } from '@/stores/auth'

async function mountOperatorDetail(id = ticketId(3)) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const auth = useAuthStore()
  await auth.login({ email: 'operator@example.com', password: MOCK_PASSWORD })

  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(`/operator/tickets/${id}`)
  await router.isReady()

  const wrapper = mount(TicketDetailView, {
    props: { id },
    global: { plugins: [pinia, router, PrimeVue] },
  })

  return { wrapper, router, auth }
}

describe('TicketDetailView for operators', () => {
  it('shows the AI panel, internal notes and status controls', async () => {
    const { wrapper } = await mountOperatorDetail()

    await vi.waitFor(() => expect(wrapper.text()).toContain('Списали деньги дважды'))
    expect(wrapper.text()).toContain('AI-подсказка')
    expect(wrapper.text()).toContain('94%')
    expect(wrapper.find('#comment-internal').exists()).toBe(true)
    expect(wrapper.text()).toContain('Взять в работу')
    expect(wrapper.findAllComponents(Select).length).toBeGreaterThanOrEqual(2)

    wrapper.unmount()
  })

  it('takes the ticket and moves it along an allowed transition', async () => {
    const { wrapper } = await mountOperatorDetail()

    await vi.waitFor(() => expect(wrapper.text()).toContain('Списали деньги дважды'))
    const take = wrapper.findAll('button').find((b) => b.text().includes('Взять в работу'))
    expect(take).toBeTruthy()
    await take!.trigger('click')

    await vi.waitFor(() => expect(wrapper.text()).toContain('Обращение назначено вам'))
    expect(wrapper.text()).toContain('В работе')
    expect(wrapper.text()).toContain('Вы')

    const selects = wrapper.findAllComponents(Select)
    const statusSelect = selects[selects.length - 1]
    expect(statusSelect).toBeTruthy()
    await statusSelect!.vm.$emit('update:modelValue', 'waiting_for_client')

    await vi.waitFor(() => expect(wrapper.text()).toContain('Статус обновлён'))
    expect(wrapper.text()).toContain('Ждём клиента')
    expect(db.tickets.find((t) => t.id === ticketId(3))).toMatchObject({
      status: 'waiting_for_client',
      assigneeId: USER_IDS.olga,
    })

    wrapper.unmount()
  })

  it('sends an internal note that is marked as internal', async () => {
    const { wrapper } = await mountOperatorDetail()

    await vi.waitFor(() => expect(wrapper.text()).toContain('Списали деньги дважды'))
    await wrapper.find('#comment-body').setValue('Проверить платёж в биллинге')
    await wrapper.find('#comment-internal').setValue(true)
    await wrapper.find('.comment-form').trigger('submit')

    await vi.waitFor(() => expect(wrapper.text()).toContain('Проверить платёж в биллинге'))
    expect(wrapper.text()).toContain('Внутренняя заметка')

    const comments = db.comments.filter((c) => c.ticketId === ticketId(3))
    const saved = comments[comments.length - 1]
    expect(saved).toMatchObject({
      body: 'Проверить платёж в биллинге',
      isInternal: true,
      authorId: USER_IDS.olga,
    })

    wrapper.unmount()
  })
})
