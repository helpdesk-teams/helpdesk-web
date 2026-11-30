/**
 * Russian texts: the main locale and the source of truth for keys.
 * en.ts must have exactly the same keys (TypeScript checks it).
 * Keys are grouped by where they are used; more groups come with each stage.
 */
const ru = {
  app: {
    name: 'Smart Helpdesk',
  },
  locale: {
    switchLabel: 'Язык интерфейса',
    ru: 'Русский',
    en: 'English',
  },

  /** Header, navigation, mobile menu */
  layout: {
    mainNavigation: 'Основная навигация',
    openMenu: 'Открыть меню',
    myTickets: 'Мои обращения',
    queue: 'Очередь',
    notifications: 'Уведомления',
    notificationsUnread: 'Уведомления, непрочитанных: {count}',
    guest: 'Гость',
    logout: 'Выйти',
  },

  common: {
    comingAtStage: 'Страница появится на этапе {stage}.',
  },

  auth: {
    loginTitle: 'Вход',
    loginSubtitle: 'Войдите, чтобы продолжить работу с обращениями',
    registerTitle: 'Регистрация',
    registerSubtitle: 'Создайте аккаунт клиента',
    email: 'Email',
    password: 'Пароль',
    name: 'Имя',
    // `@` is a special character in vue-i18n messages; {'@'} renders it literally
    emailPlaceholder: "you{'@'}example.com",
    passwordPlaceholder: 'Минимум 8 символов',
    namePlaceholder: 'Как к вам обращаться',
    signIn: 'Войти',
    signUp: 'Зарегистрироваться',
    noAccount: 'Нет аккаунта?',
    hasAccount: 'Уже есть аккаунт?',
    goToRegister: 'Зарегистрироваться',
    goToLogin: 'Войти',
    validation: {
      emailRequired: 'Введите email',
      emailInvalid: 'Некорректный email',
      passwordRequired: 'Введите пароль',
      passwordMin: 'Пароль должен быть не короче {min} символов',
      nameRequired: 'Введите имя',
      nameMin: 'Имя должно быть не короче {min} символов',
    },
  },

  notifications: {
    title: 'Уведомления',
    empty: 'Уведомлений пока нет',
    markAllRead: 'Прочитать все',
    created: {
      title: 'Новое обращение',
      message: '«{title}» ждёт оператора',
    },
    classified: {
      title: 'AI обработал обращение',
      message: 'Категория: {category}, приоритет: {priority}',
    },
    status: {
      title: 'Статус изменён',
      message: 'Обращение: {from} → {to}',
    },
    replied: {
      title: 'Новое сообщение',
      message: 'В обращении появился новый ответ',
    },
  },

  tickets: {
    newTicket: 'Новое обращение',
    idLabel: 'ID: {id}',

    loading: 'Загружаем обращения…',
    emptyTitle: 'Обращений пока нет',
    emptyHint: 'Создайте первое обращение, и мы ответим как можно скорее.',
    errorTitle: 'Не удалось загрузить обращения',
    retry: 'Повторить',

    created: 'Создано {date}',
    updated: 'Обновлено {date}',
    createdAtLabel: 'Создано',
    updatedAtLabel: 'Обновлено',
    description: 'Описание',
    conversation: 'Переписка',
    noComments: 'Сообщений пока нет. Напишите первым.',

    replyLabel: 'Ваш ответ',
    replyPlaceholder: 'Напишите сообщение…',
    send: 'Отправить',
    sending: 'Отправляем…',
    reopen: 'Открыть заново',
    closedHint: 'Обращение закрыто. Создайте новое, если проблема осталась.',
    analyzingHint: 'AI уже анализирует обращение, это займёт несколько секунд.',
    backToList: 'К списку обращений',
    backToQueue: 'К очереди',
    reopened: 'Обращение снова открыто',
    internalNote: 'Внутренняя заметка',
    notFoundTitle: 'Обращение не найдено',
    notFoundHint: 'Возможно, ссылка устарела или обращение удалено.',

    replyValidation: {
      required: 'Введите сообщение',
      max: 'Сообщение должно быть не длиннее {max} символов',
    },

    form: {
      title: 'Тема',
      titlePlaceholder: 'Коротко опишите проблему',
      description: 'Описание',
      descriptionPlaceholder: 'Что произошло? Чем подробнее, тем быстрее поможем.',
      submit: 'Создать обращение',
      cancel: 'Отмена',
      titleHint: 'От 5 до 120 символов',
      descriptionHint: 'От 10 до 5000 символов',
      validation: {
        titleRequired: 'Введите тему',
        titleMin: 'Тема должна быть не короче {min} символов',
        titleMax: 'Тема должна быть не длиннее {max} символов',
        descriptionRequired: 'Введите описание',
        descriptionMin: 'Описание должно быть не короче {min} символов',
        descriptionMax: 'Описание должно быть не длиннее {max} символов',
      },
    },
  },

  operator: {
    queue: {
      total: 'Найдено: {count}',
      filters: 'Фильтры',
      allStatuses: 'Все статусы',
      allCategories: 'Все категории',
      allPriorities: 'Все приоритеты',
      clearFilters: 'Сбросить фильтры',
      emptyTitle: 'По этим фильтрам обращений нет',
      emptyHint: 'Измените фильтры или сбросьте их.',
      emptyQueueTitle: 'Очередь пуста',
      emptyQueueHint: 'Когда клиенты создадут обращения, они появятся здесь.',
      loadError: 'Не удалось загрузить очередь',
      take: 'Взять',
      taking: 'Берём…',
      takeError: 'Не удалось взять обращение',
      assigned: 'Назначено',
      unassigned: 'Не назначен',
      mine: 'Вы',
      open: 'Открыть',
      status: 'Статус',
      category: 'Категория',
      priority: 'Приоритет',
      refresh: 'Обновить',
      columns: {
        ticket: 'Обращение',
        badges: 'Статус и приоритет',
        created: 'Создано',
        assignee: 'Исполнитель',
        actions: 'Действия',
      },
    },
    ai: {
      title: 'AI-подсказка',
      category: 'Категория',
      priority: 'Приоритет',
      confidence: 'Уверенность',
      fixCategory: 'Исправить категорию',
      draft: 'Черновик ответа',
      sendReply: 'Отправить ответ',
      regenerate: 'Сгенерировать заново',
      regenerating: 'Генерируем…',
      notReady: 'AI ещё обрабатывает обращение. Подождите несколько секунд.',
      emptyDraft: 'Черновик пока пуст.',
      categoryUpdated: 'Категория обновлена',
      categoryError: 'Не удалось изменить категорию',
      draftError: 'Не удалось сгенерировать черновик',
      replySent: 'Ответ отправлен клиенту',
      replyError: 'Не удалось отправить ответ',
      lowConfidence: 'Низкая уверенность — проверьте категорию',
    },
    status: {
      title: 'Изменить статус',
      choose: 'Выберите новый статус',
      updated: 'Статус обновлён',
      error: 'Не удалось изменить статус',
      take: 'Взять в работу',
      taking: 'Берём…',
      assigned: 'Обращение назначено вам',
      noTransitions: 'Для этого статуса нет доступных действий',
    },
    internal: {
      label: 'Внутренняя заметка',
      hint: 'Клиент не увидит эту заметку',
    },
  },

  notFound: {
    hint: 'Возможно, адрес набран с ошибкой или страница была удалена.',
    goHome: 'На главную',
  },

  /** API errors, shown by `code` in the UI language (see api/errors.ts) */
  errors: {
    code: {
      VALIDATION_ERROR: 'Проверьте поля формы',
      INVALID_CREDENTIALS: 'Неверный email или пароль',
      EMAIL_TAKEN: 'Пользователь с таким email уже зарегистрирован',
      UNAUTHORIZED: 'Нужно войти в систему',
      TOKEN_EXPIRED: 'Сессия истекла, войдите снова',
      INVALID_REFRESH_TOKEN: 'Сессия истекла, войдите снова',
      SESSION_EXPIRED: 'Сессия истекла, войдите снова',
      FORBIDDEN: 'Недостаточно прав для этого действия',
      NOT_FOUND: 'Не найдено',
      INVALID_TRANSITION: 'Нельзя перевести обращение в этот статус',
      TICKET_CLOSED: 'Обращение закрыто, ответить нельзя',
      NETWORK_ERROR: 'Сервер недоступен. Проверьте подключение к интернету',
      TIMEOUT: 'Сервер долго не отвечает, попробуйте ещё раз',
    },
    /** When the server sent no known code: a text by HTTP status */
    status: {
      http400: 'Проверьте введённые данные',
      http401: 'Нужно войти в систему',
      http403: 'Недостаточно прав для этого действия',
      http404: 'Не найдено',
      http409: 'Действие сейчас невозможно, обновите страницу',
      http429: 'Слишком много запросов, попробуйте чуть позже',
    },
    server: 'Ошибка на сервере, попробуйте позже',
  },

  /** Page titles: the browser tab and the page heading */
  pages: {
    login: 'Вход',
    register: 'Регистрация',
    clientTickets: 'Мои обращения',
    clientTicketNew: 'Новое обращение',
    ticket: 'Обращение',
    operatorQueue: 'Очередь обращений',
    notFound: 'Страница не найдена',
  },

  /* ---------- Domain values (keys match the values in utils/constants) ---------- */
  role: {
    client: 'Клиент',
    operator: 'Оператор',
    admin: 'Администратор',
  },
  status: {
    classifying: 'Анализируется…',
    open: 'Открыто',
    in_progress: 'В работе',
    waiting_for_client: 'Ждём клиента',
    resolved: 'Решено',
    closed: 'Закрыто',
  },
  category: {
    billing: 'Оплата',
    technical: 'Техническая проблема',
    account: 'Аккаунт',
    other: 'Другое',
  },
  priority: {
    low: 'Низкий',
    medium: 'Средний',
    high: 'Высокий',
    urgent: 'Срочный',
  },
}

export default ru

/** The shape every locale must follow */
export type MessageSchema = typeof ru
