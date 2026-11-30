<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import Tag from 'primevue/tag'
import { useFormattedDate } from '@/composables/useFormattedDate'
import type { Comment } from '@/types'

defineProps<{
  comments: Comment[]
}>()

const { t } = useI18n()
const { formatDate, formatRelativeTime } = useFormattedDate()

const initial = (name: string) => name.trim().charAt(0).toUpperCase() || '?'
</script>

<template>
  <ol class="comment-thread">
    <li
      v-for="comment in comments"
      :key="comment.id"
      class="comment-thread__item"
      :class="{ 'comment-thread__item--internal': comment.isInternal }"
    >
      <span class="comment-thread__avatar" aria-hidden="true">{{
        initial(comment.authorName)
      }}</span>

      <div class="comment-thread__body">
        <header class="comment-thread__meta">
          <span class="comment-thread__author">{{ comment.authorName }}</span>
          <Tag
            v-if="comment.isInternal"
            :value="t('tickets.internalNote')"
            severity="secondary"
            icon="pi pi-lock"
            class="comment-thread__internal"
          />
          <time
            class="comment-thread__time"
            :datetime="comment.createdAt"
            :title="formatDate(comment.createdAt)"
          >
            {{ formatRelativeTime(comment.createdAt) }}
          </time>
        </header>

        <p class="comment-thread__text">{{ comment.body }}</p>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.comment-thread {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.comment-thread__item {
  display: flex;
  gap: 12px;
}

.comment-thread__avatar {
  display: inline-flex;
  flex: 0 0 32px;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--p-primary-100);
  color: var(--p-primary-700);
  font-size: 0.8125rem;
  font-weight: 600;
}

.comment-thread__body {
  flex: 1;
  min-width: 0;
  padding: 12px 14px;
  background: var(--p-surface-50);
  border: 1px solid var(--p-content-border-color);
  border-radius: 12px;
}

.comment-thread__item--internal .comment-thread__body {
  background: var(--p-surface-100);
  border-style: dashed;
}

.comment-thread__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.comment-thread__author {
  font-size: 0.875rem;
  font-weight: 600;
}

.comment-thread__internal {
  font-size: 0.6875rem;
}

.comment-thread__time {
  margin-left: auto;
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
}

.comment-thread__text {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

@media (max-width: 480px) {
  .comment-thread__item {
    gap: 8px;
  }

  .comment-thread__avatar {
    flex-basis: 28px;
    width: 28px;
    height: 28px;
    font-size: 0.75rem;
  }

  .comment-thread__time {
    flex-basis: 100%;
    margin-left: 0;
  }
}
</style>
