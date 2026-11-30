import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import Select from 'primevue/select'
import { login } from '@/api/auth.api'
import { getTicket } from '@/api/tickets.api'
import { tokenStorage } from '@/api/tokenStorage'
import AiSuggestionPanel from '@/components/ai/AiSuggestionPanel.vue'
import { MOCK_PASSWORD } from '../../mocks/data/users'
import { ticketId } from '../../mocks/data/tickets'
import { db } from '../../mocks/db'

async function mountPanel(id = ticketId(3)) {
  const { tokens } = await login({ email: 'operator@example.com', password: MOCK_PASSWORD })
  tokenStorage.setTokens(tokens)

  const ticket = await getTicket(id)
  const wrapper = mount(AiSuggestionPanel, {
    props: { ticket },
    global: { plugins: [PrimeVue] },
  })

  return { wrapper, ticket }
}

describe('AiSuggestionPanel', () => {
  it('shows the AI category, priority, confidence and draft', async () => {
    const { wrapper } = await mountPanel()

    expect(wrapper.text()).toContain('Оплата')
    expect(wrapper.text()).toContain('Срочный')
    expect(wrapper.text()).toContain('94%')

    const draft = wrapper.find<HTMLTextAreaElement>('#ai-draft').element.value
    expect(draft).toContain('Приносим извинения за двойное списание')

    wrapper.unmount()
  })

  it('lets an operator fix the AI category', async () => {
    const { wrapper } = await mountPanel()

    const select = wrapper.findComponent(Select)
    await select.vm.$emit('update:modelValue', 'technical')

    await vi.waitFor(() => expect(wrapper.emitted('category-changed')).toBeTruthy())
    const categoryEvents = wrapper.emitted('category-changed')!
    expect(categoryEvents[categoryEvents.length - 1]).toEqual(['technical'])
    expect(db.tickets.find((t) => t.id === ticketId(3))?.category).toBe('technical')

    wrapper.unmount()
  })

  it('regenerates the draft', async () => {
    const { wrapper } = await mountPanel()
    const before = wrapper.find<HTMLTextAreaElement>('#ai-draft').element.value

    const regenerate = wrapper.findAll('button').find((b) => b.text().includes('Сгенерировать'))
    expect(regenerate).toBeTruthy()
    await regenerate!.trigger('click')

    await vi.waitFor(() => expect(wrapper.emitted('draft-updated')).toBeTruthy())
    const after = wrapper.find<HTMLTextAreaElement>('#ai-draft').element.value
    expect(after).not.toBe(before)
    expect(after.length).toBeGreaterThan(0)

    wrapper.unmount()
  })

  it('sends the edited draft as a public reply', async () => {
    const { wrapper } = await mountPanel()

    await wrapper.find('#ai-draft').setValue('Здравствуйте! Мы вернём деньги в течение 3 дней.')
    const send = wrapper.findAll('button').find((b) => b.text().includes('Отправить ответ'))
    expect(send).toBeTruthy()
    await send!.trigger('click')

    await vi.waitFor(() => expect(wrapper.emitted('replied')).toBeTruthy())
    const replies = wrapper.emitted('replied')!
    const [comment] = replies[replies.length - 1] as [{ body: string; isInternal: boolean }]
    expect(comment).toMatchObject({
      body: 'Здравствуйте! Мы вернём деньги в течение 3 дней.',
      isInternal: false,
    })
    expect(wrapper.find<HTMLTextAreaElement>('#ai-draft').element.value).toBe('')

    wrapper.unmount()
  })

  it('warns about low confidence', async () => {
    const { wrapper } = await mountPanel(ticketId(6))

    expect(wrapper.text()).toContain('42%')
    expect(wrapper.text()).toContain('Низкая уверенность')

    wrapper.unmount()
  })
})
