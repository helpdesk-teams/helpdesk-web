import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import LoginView from '@/views/auth/LoginView.vue'
import RegisterView from '@/views/auth/RegisterView.vue'
import { routes } from '@/router/routes'
import { useAuthStore } from '@/stores/auth'
import { ROUTE_NAMES } from '@/router/types'
import { MOCK_PASSWORD } from '../../mocks/data/users'

async function mountView(component: typeof LoginView | typeof RegisterView, path = '/login') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()

  const wrapper = mount(component, {
    global: { plugins: [pinia, router, PrimeVue] },
    attachTo: document.body,
  })
  await flushPromises()

  return { wrapper, router, auth: useAuthStore() }
}

describe('LoginView', () => {
  it('shows validation messages for empty fields', async () => {
    const { wrapper } = await mountView(LoginView)

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Введите email')
    expect(wrapper.text()).toContain('Введите пароль')

    wrapper.unmount()
  })

  it('signs a client in and opens their tickets', async () => {
    const { wrapper, router, auth } = await mountView(LoginView)

    await wrapper.find('#login-email').setValue('client@example.com')
    await wrapper.find('#login-password input').setValue(MOCK_PASSWORD)
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => expect(auth.user?.email).toBe('client@example.com'))
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.clientTickets))

    wrapper.unmount()
  })

  it('returns to the page from ?redirect after signing in', async () => {
    const { wrapper, router } = await mountView(
      LoginView,
      `/login?redirect=${encodeURIComponent('/tickets/new')}`,
    )

    await wrapper.find('#login-email').setValue('client@example.com')
    await wrapper.find('#login-password input').setValue(MOCK_PASSWORD)
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.clientTicketNew))

    wrapper.unmount()
  })

  it('shows the server message for wrong credentials', async () => {
    const { wrapper } = await mountView(LoginView)

    await wrapper.find('#login-email').setValue('client@example.com')
    await wrapper.find('#login-password input').setValue('wrong-password')
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => expect(wrapper.text()).toContain('Неверный email или пароль'))

    wrapper.unmount()
  })
})

describe('RegisterView', () => {
  it('shows validation messages for empty fields', async () => {
    const { wrapper } = await mountView(RegisterView, '/register')

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Введите имя')
    expect(wrapper.text()).toContain('Введите email')
    expect(wrapper.text()).toContain('Введите пароль')

    wrapper.unmount()
  })

  it('creates a client account and signs in', async () => {
    const { wrapper, router, auth } = await mountView(RegisterView, '/register')

    await wrapper.find('#register-name').setValue('Новый клиент')
    await wrapper.find('#register-email').setValue('new-client@example.com')
    await wrapper.find('#register-password input').setValue(MOCK_PASSWORD)
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => expect(auth.user?.email).toBe('new-client@example.com'))
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.clientTickets))

    wrapper.unmount()
  })

  it('shows a server message when the email is already registered', async () => {
    const { wrapper } = await mountView(RegisterView, '/register')

    await wrapper.find('#register-name').setValue('Анна')
    await wrapper.find('#register-email').setValue('client@example.com')
    await wrapper.find('#register-password input').setValue(MOCK_PASSWORD)
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() =>
      expect(wrapper.text()).toContain('Пользователь с таким email уже зарегистрирован'),
    )

    wrapper.unmount()
  })
})
