<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRouter } from 'vue-router'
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

const MIN_NAME_LENGTH = 2
const MIN_PASSWORD_LENGTH = 8
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const form = reactive({ name: '', email: '', password: '' })
const fieldErrors = reactive({ name: '', email: '', password: '' })
const serverError = ref('')

function validate() {
  fieldErrors.name = !form.name.trim()
    ? t('auth.validation.nameRequired')
    : form.name.trim().length < MIN_NAME_LENGTH
      ? t('auth.validation.nameMin', { min: MIN_NAME_LENGTH })
      : ''
  fieldErrors.email = !form.email
    ? t('auth.validation.emailRequired')
    : !EMAIL_RE.test(form.email)
      ? t('auth.validation.emailInvalid')
      : ''
  fieldErrors.password = !form.password
    ? t('auth.validation.passwordRequired')
    : form.password.length < MIN_PASSWORD_LENGTH
      ? t('auth.validation.passwordMin', { min: MIN_PASSWORD_LENGTH })
      : ''
  return !fieldErrors.name && !fieldErrors.email && !fieldErrors.password
}

async function submit() {
  serverError.value = ''
  if (!validate()) return

  try {
    await auth.register({
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
    })
    await router.push({ name: auth.homeRoute })
  } catch (error) {
    if (error instanceof ApiError) {
      serverError.value = error.message
      if (error.fieldErrors.name) fieldErrors.name = error.fieldErrors.name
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
      <h1 class="auth-form__title">{{ t('auth.registerTitle') }}</h1>
      <p class="auth-form__subtitle">{{ t('auth.registerSubtitle') }}</p>
    </header>

    <Message v-if="serverError" severity="error" :closable="false" class="auth-form__error">
      {{ serverError }}
    </Message>

    <form class="auth-form__body" novalidate @submit.prevent="submit">
      <div class="auth-form__field">
        <label for="register-name">{{ t('auth.name') }}</label>
        <InputText
          id="register-name"
          v-model="form.name"
          autocomplete="name"
          :placeholder="t('auth.namePlaceholder')"
          :invalid="Boolean(fieldErrors.name)"
          :aria-describedby="fieldErrors.name ? 'register-name-error' : undefined"
        />
        <small v-if="fieldErrors.name" id="register-name-error" class="auth-form__field-error">
          {{ fieldErrors.name }}
        </small>
      </div>

      <div class="auth-form__field">
        <label for="register-email">{{ t('auth.email') }}</label>
        <InputText
          id="register-email"
          v-model="form.email"
          type="email"
          autocomplete="email"
          :placeholder="t('auth.emailPlaceholder')"
          :invalid="Boolean(fieldErrors.email)"
          :aria-describedby="fieldErrors.email ? 'register-email-error' : undefined"
        />
        <small v-if="fieldErrors.email" id="register-email-error" class="auth-form__field-error">
          {{ fieldErrors.email }}
        </small>
      </div>

      <div class="auth-form__field">
        <label for="register-password">{{ t('auth.password') }}</label>
        <Password
          id="register-password"
          v-model="form.password"
          :feedback="false"
          toggle-mask
          autocomplete="new-password"
          :placeholder="t('auth.passwordPlaceholder')"
          :invalid="Boolean(fieldErrors.password)"
          :input-props="{
            'aria-describedby': fieldErrors.password ? 'register-password-error' : undefined,
          }"
        />
        <small
          v-if="fieldErrors.password"
          id="register-password-error"
          class="auth-form__field-error"
        >
          {{ fieldErrors.password }}
        </small>
      </div>

      <Button
        type="submit"
        :label="t('auth.signUp')"
        icon="pi pi-user-plus"
        class="auth-form__submit"
        :loading="auth.loading"
      />
    </form>

    <p class="auth-form__switch">
      {{ t('auth.hasAccount') }}
      <RouterLink :to="{ name: ROUTE_NAMES.login }">{{ t('auth.goToLogin') }}</RouterLink>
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
