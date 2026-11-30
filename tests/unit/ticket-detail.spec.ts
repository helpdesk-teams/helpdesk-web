import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import { MOCK_PASSWORD } from '../../mocks/data/users'
import { ticketId } from '../../mocks/data/tickets'
import { routes } from '@/router/routes'
import TicketDetailView from '@/views/TicketDetailView.vue'
import { useAuthStore } from '@/stores/auth'

async function mountDetail(id: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const auth = useAuthStore()
  await auth.login({ email: 'client@example.com', password: MOCK_PASSWORD })

  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(`/tickets/${id}`)
  await router.isReady()

  const wrapper = mount(TicketDetailView, {
    props: { id },
    global: { plugins: [pinia, router, PrimeVue] },
  })

  return { wrapper, router }
}

describe('TicketDetailView', () => {
  it('loads the ticket and hides internal comments from the client', async () => {
    const { wrapper } = await mountDetail(ticketId(11))

    await vi.waitFor(() => expect(wrapper.text()).toContain('Не проходит оплата картой'))
    expect(wrapper.text()).toContain('Ждём клиента')
    expect(wrapper.text()).toContain('Уточните, пожалуйста, первые 6 цифр карты')
    // The internal operator note must not reach the client
    expect(wrapper.text()).not.toContain('Банк-эквайер')
    // The AI panel is an operator tool
    expect(wrapper.text()).not.toContain('AI-подсказка')

    wrapper.unmount()
  })

  it('sends a reply and moves a waiting ticket into work', async () => {
    const { wrapper } = await mountDetail(ticketId(11))

    await vi.waitFor(() => expect(wrapper.find('#comment-body').exists()).toBe(true))
    await wrapper.find('#comment-body').setValue('Первые 6 цифр: 4276 12, время 12:30')
    await wrapper.find('.comment-form').trigger('submit')

    await vi.waitFor(() => expect(wrapper.text()).toContain('Первые 6 цифр: 4276 12, время 12:30'))
    expect(wrapper.text()).toContain('В работе')

    wrapper.unmount()
  })

  it('reopens a resolved ticket', async () => {
    const { wrapper } = await mountDetail(ticketId(15))

    await vi.waitFor(() => expect(wrapper.text()).toContain('Изменить реквизиты в счёте'))
    const reopen = wrapper.findAll('button').find((b) => b.text().includes('Открыть заново'))
    expect(reopen).toBeTruthy()

    await reopen!.trigger('click')

    await vi.waitFor(() => expect(wrapper.text()).toContain('Обращение снова открыто'))
    expect(wrapper.text()).toContain('Открыто')

    wrapper.unmount()
  })

  it('does not offer a reply form for a closed ticket', async () => {
    const { wrapper } = await mountDetail(ticketId(17))

    await vi.waitFor(() => expect(wrapper.text()).toContain('Удалить старый аккаунт'))
    expect(wrapper.text()).toContain('Обращение закрыто')
    expect(wrapper.find('#comment-body').exists()).toBe(false)

    wrapper.unmount()
  })

  it('shows a not-found state for an unknown ticket', async () => {
    const { wrapper } = await mountDetail('missing-ticket')

    await vi.waitFor(() => expect(wrapper.text()).toContain('Обращение не найдено'))
    expect(wrapper.text()).toContain('Возможно, ссылка устарела')

    wrapper.unmount()
  })
})
