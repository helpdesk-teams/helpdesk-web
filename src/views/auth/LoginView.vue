<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Password from 'primevue/password'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/api/errors'
import { ROUTE_NAMES } from '@/router/types'

const { t } = useI18n()
const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ email: '', password: '' })
const fieldErrors = reactive({ email: '', password: '' })
const serverError = ref('')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate() {
  fieldErrors.email = !form.email
    ? t('auth.validation.emailRequired')
    : !EMAIL_RE.test(form.email)
      ? t('auth.validation.emailInvalid')
      : ''
  fieldErrors.password = !form.password ? t('auth.validation.passwordRequired') : ''
  return !fieldErrors.email && !fieldErrors.password
}

/** Only internal paths are accepted, so ?redirect= cannot send the user to another site */
function redirectTarget(): string | null {
  const value = route.query.redirect
  if (typeof value !== 'string') return null
  return value.startsWith('/') && !value.startsWith('//') ? value : null
}

async function submit() {
  serverError.value = ''
  if (!validate()) return

  try {
    await auth.login({ email: form.email.trim(), password: form.password })
    await router.push(redirectTarget() ?? { name: auth.homeRoute })
  } catch (error) {
    if (error instanceof ApiError) {
      serverError.value = error.message
      if (error.fieldErrors.email) fieldErrors.email = error.fieldErrors.email
      if (error.fieldErrors.password) fieldErrors.password = error.fieldErrors.password
    } else {
      serverError.value = t('errors.server')
    }
  }
}
</script>

<template>
  <div class="auth-form">
    <header class="auth-form__header">
      <h1 class="auth-form__title">{{ t('auth.loginTitle') }}</h1>
      <p class="auth-form__subtitle">{{ t('auth.loginSubtitle') }}</p>
    </header>

    <Message v-if="serverError" severity="error" :closable="false" class="auth-form__error">
      {{ serverError }}
    </Message>

    <form class="auth-form__body" novalidate @submit.prevent="submit">
      <div class="auth-form__field">
        <label for="login-email">{{ t('auth.email') }}</label>
        <InputText
          id="login-email"
          v-model="form.email"
          type="email"
          autocomplete="email"
          :placeholder="t('auth.emailPlaceholder')"
          :invalid="Boolean(fieldErrors.email)"
          :aria-describedby="fieldErrors.email ? 'login-email-error' : undefined"
        />
        <small v-if="fieldErrors.email" id="login-email-error" class="auth-form__field-error">
          {{ fieldErrors.email }}
        </small>
      </div>

      <div class="auth-form__field">
        <label for="login-password">{{ t('auth.password') }}</label>
        <Password
          id="login-password"
          v-model="form.password"
          :feedback="false"
          toggle-mask
          autocomplete="current-password"
          :placeholder="t('auth.passwordPlaceholder')"
          :invalid="Boolean(fieldErrors.password)"
          :input-props="{
            'aria-describedby': fieldErrors.password ? 'login-password-error' : undefined,
          }"
        />
        <small v-if="fieldErrors.password" id="login-password-error" class="auth-form__field-error">
          {{ fieldErrors.password }}
        </small>
      </div>

      <Button
        type="submit"
        :label="t('auth.signIn')"
        icon="pi pi-sign-in"
        class="auth-form__submit"
        :loading="auth.loading"
      />
    </form>

    <p class="auth-form__switch">
      {{ t('auth.noAccount') }}
      <RouterLink :to="{ name: ROUTE_NAMES.register }">{{ t('auth.goToRegister') }}</RouterLink>
    </p>
  </div>
</template>

<style scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.auth-form__header {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.auth-form__title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
}

.auth-form__subtitle {
  margin: 0;
  color: var(--p-text-muted-color);
  font-size: 0.875rem;
  line-height: 1.4;
}

.auth-form__body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.auth-form__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.auth-form__field label {
  font-size: 0.875rem;
  font-weight: 500;
}

.auth-form__field :deep(.p-password),
.auth-form__field :deep(.p-inputtext) {
  width: 100%;
}

.auth-form__field-error {
  color: var(--p-form-field-invalid-border-color, #d32f2f);
  font-size: 0.8125rem;
}

.auth-form__submit {
  width: 100%;
  margin-top: 4px;
}

.auth-form__switch {
  margin: 0;
  text-align: center;
  font-size: 0.875rem;
  color: var(--p-text-muted-color);
}

.auth-form__switch a {
  color: var(--p-primary-color);
  font-weight: 500;
  text-decoration: none;
}

.auth-form__switch a:hover {
  text-decoration: underline;
}
</style>
